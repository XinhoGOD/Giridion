import { loadEnvConfig } from "@next/env";
import { getSupabaseAdmin } from "../lib/supabase-admin";
import { fetchEspn } from "../lib/espn";
import { fetchMetabetCatalog, fetchPlayerOdds } from "../lib/metabet";
import { bootstrapData } from "../lib/bootstrap";
import { fetchAllRows } from "../lib/supabase-pagination";

loadEnvConfig(process.cwd());

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function withBackoff<T>(fn: () => Promise<T>, label: string, attempts = 4): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try { return await fn(); } catch (error) { lastError = error; if (attempt === attempts - 1) break; const delay = Math.min(60_000, 1_000 * 2 ** attempt) + Math.floor(Math.random() * 750); console.warn(`${label} retry ${attempt + 1}/${attempts} in ${delay}ms`); await sleep(delay); }
  }
  throw lastError;
}

async function pollEspn() {
  const supabase = getSupabaseAdmin(); if (!supabase) throw new Error("Supabase is not configured");
  const startedAt = new Date().toISOString();
  try {
    const result = await withBackoff(fetchEspn, "ESPN");
    const season = Number(process.env.ESPN_SEASON ?? 2026);
    const snapshotPayload = { season, captured_at: startedAt, http_status: result.status, response_hash: result.hash, raw_payload: { source: "espn", season, players: result.players } };
    const { error: insertError } = await supabase.from("espn_snapshots").insert(snapshotPayload);
    if (insertError && !insertError.message.toLowerCase().includes("duplicate")) throw insertError;
    const { data: snapshot, error } = await supabase.from("espn_snapshots").select("id").eq("season", season).eq("response_hash", result.hash).maybeSingle();
    if (error || !snapshot) throw error ?? new Error("Snapshot insert failed");
    const links = await fetchAllRows<any>(supabase, "player_source_ids", "canonical_player_id,source_player_id", (query) => query.eq("source", "espn"));
    const linkMap = new Map(links.map((link: any) => [link.source_player_id, link.canonical_player_id]));
    const rows = result.players.flatMap((player: any) => Object.entries({ adp: player.adp, adp_change: player.adpChange, average_salary: player.averageSalary, average_salary_change: player.averageSalaryChange, percent_rostered: player.percentRostered, percent_rostered_change: player.percentRosteredChange, fantasy_rank: player.fantasyRank }).filter(([, value]) => value !== null && value !== undefined).map(([metric_name, metric_value]) => ({ snapshot_id: snapshot.id, canonical_player_id: linkMap.get(player.espnPlayerId) ?? null, espn_player_id: player.espnPlayerId, metric_name, metric_value, captured_at: startedAt })));
    for (let index = 0; index < rows.length; index += 100) { const { error: observationError } = await supabase.from("espn_observations").upsert(rows.slice(index, index + 100), { onConflict: "snapshot_id,espn_player_id,metric_name" }); if (observationError) throw observationError; }
    await supabase.from("poll_runs").insert({ source: "espn", job_name: "espn-fantasy", started_at: startedAt, finished_at: new Date().toISOString(), status: "success", records_seen: result.players.length, records_inserted: rows.length });
    return rows.length;
  } catch (error) { await supabase.from("poll_runs").insert({ source: "espn", job_name: "espn-fantasy", started_at: startedAt, finished_at: new Date().toISOString(), status: "error", error_message: error instanceof Error ? error.message.slice(0, 500) : "unknown" }); throw error; }
}

async function pollMetabetCatalog() {
  const supabase = getSupabaseAdmin(); if (!supabase) throw new Error("Supabase is not configured");
  const startedAt = new Date().toISOString(); const result = await withBackoff(fetchMetabetCatalog, "MetaBet catalog");
  await supabase.from("poll_runs").insert({ source: "metabet", job_name: "metabet-catalog", started_at: startedAt, finished_at: new Date().toISOString(), status: "success", records_seen: result.players.length + result.teams.length, records_inserted: result.players.length });
  return result.players.length;
}

async function pollOddsForTrackedPlayers() {
  const supabase = getSupabaseAdmin(); if (!supabase) throw new Error("Supabase is not configured");
  const links = await fetchAllRows<any>(supabase, "player_source_ids", "canonical_player_id,source_player_id", (query) => query.eq("source", "metabet"));
  const ids = links.slice(0, 100); let inserted = 0;
  for (const link of ids) { const result = await withBackoff(() => fetchPlayerOdds(link.source_player_id), "MetaBet odds"); if (!result.observations.length) continue; const { data: snapshot } = await supabase.from("metabet_snapshots").insert({ endpoint: "/sideodds.json", captured_at: new Date().toISOString(), request_hash: link.source_player_id, response_hash: result.hash, http_status: result.status, raw_payload: result.raw }).select("id").single(); if (!snapshot) continue; const rows = result.observations.map((item: any) => ({ snapshot_id: snapshot.id, canonical_player_id: link.canonical_player_id, metabet_player_id: item.playerId, game_id: item.gameId, market_type: item.marketType, market_title: item.marketTitle, provider: item.provider, side: item.side, line_value: item.line, price_american: item.americanPrice, price_decimal: item.decimalPrice, implied_probability: item.impliedProbability, cutoff_at: item.cutoffAt, captured_at: item.capturedAt })); await supabase.from("metabet_market_observations").upsert(rows, { onConflict: "snapshot_id,metabet_player_id,game_id,market_type,provider,side" }); inserted += rows.length; await sleep(325); }
  return inserted;
}

const job = process.argv[2] ?? "espn";
const run = job === "bootstrap" ? bootstrapData : job === "metabet-catalog" ? pollMetabetCatalog : job === "metabet-odds" ? pollOddsForTrackedPlayers : pollEspn;
run().then((count) => { console.log(`${job} completed: ${count} records`); }).catch((error) => { const detail = error instanceof Error ? error.message : JSON.stringify(error); console.error(`${job} failed: ${detail.slice(0, 500)}`); process.exitCode = 1; });
