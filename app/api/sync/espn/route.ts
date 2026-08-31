import { NextRequest, NextResponse } from "next/server";
import { fetchEspn } from "@/lib/espn";
import { isCronAuthorized } from "@/lib/cron-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { fetchAllRows } from "@/lib/supabase-pagination";

export const maxDuration = 60;

async function run(request: NextRequest) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = getSupabaseAdmin(); if (!supabase) return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  const startedAt = new Date().toISOString();
  try {
    const result = await fetchEspn();
    const season = Number(process.env.ESPN_SEASON ?? 2026);
    const snapshotPayload = { season, captured_at: startedAt, http_status: result.status, response_hash: result.hash, raw_payload: { source: "espn", season, players: result.players } };
    const { error: insertError } = await supabase.from("espn_snapshots").insert(snapshotPayload);
    if (insertError && !insertError.message.toLowerCase().includes("duplicate")) throw insertError;
    const { data: snapshot, error: snapshotError } = await supabase.from("espn_snapshots").select("id").eq("season", season).eq("response_hash", result.hash).maybeSingle();
    if (snapshotError || !snapshot) throw snapshotError ?? new Error("Snapshot insert failed");
    const links = await fetchAllRows<any>(supabase, "player_source_ids", "canonical_player_id,source_player_id", (query) => query.eq("source", "espn"));
    const linkMap = new Map(links.map((link: any) => [link.source_player_id, link.canonical_player_id]));
    const rows = result.players.flatMap((player: any) => Object.entries({ adp: player.adp, adp_change: player.adpChange, average_salary: player.averageSalary, average_salary_change: player.averageSalaryChange, percent_rostered: player.percentRostered, percent_rostered_change: player.percentRosteredChange, fantasy_rank: player.fantasyRank }).filter(([, value]) => value !== null && value !== undefined).map(([metric_name, metric_value]) => ({ snapshot_id: snapshot.id, canonical_player_id: linkMap.get(player.espnPlayerId) ?? null, espn_player_id: player.espnPlayerId, metric_name, metric_value, captured_at: startedAt })));
    for (let index = 0; index < rows.length; index += 100) { const { error } = await supabase.from("espn_observations").upsert(rows.slice(index, index + 100), { onConflict: "snapshot_id,espn_player_id,metric_name" }); if (error) throw error; }
    await supabase.from("poll_runs").insert({ source: "espn", job_name: "espn-fantasy", started_at: startedAt, finished_at: new Date().toISOString(), status: "success", records_seen: result.players.length, records_inserted: rows.length });
    return NextResponse.json({ ok: true, status: result.status, records: result.players.length, observations: rows.length, responseHash: result.hash });
  } catch (error) {
    await supabase.from("poll_runs").insert({ source: "espn", job_name: "espn-fantasy", started_at: startedAt, finished_at: new Date().toISOString(), status: "error", error_message: error instanceof Error ? error.message.slice(0, 500) : "unknown" });
    return NextResponse.json({ error: "ESPN sync failed" }, { status: 502 });
  }
}
export async function POST(request: NextRequest) { return run(request); }
export async function GET(request: NextRequest) { return run(request); }
