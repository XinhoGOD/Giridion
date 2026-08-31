import { NextRequest, NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { fetchGameOdds, fetchMetabetGames } from "@/lib/metabet";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { fetchAllRows } from "@/lib/supabase-pagination";

export const maxDuration = 60;

async function run(request: NextRequest) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const supabase = getSupabaseAdmin(); if (!supabase) return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });
  try {
    const lookaheadDays = Math.min(21, Math.max(3, Number(process.env.METABET_ODDS_LOOKAHEAD_DAYS ?? 14)));
    const gamesResponse = await fetchMetabetGames(new Date(), new Date(Date.now() + lookaheadDays * 24 * 60 * 60 * 1000));
    const links = await fetchAllRows<any>(supabase, "player_source_ids", "canonical_player_id,source_player_id", (query) => query.eq("source", "metabet"));
    const linkMap = new Map(links.map((link: any) => [String(link.source_player_id), link.canonical_player_id])); let observations = 0; let games = 0;
    for (const game of (gamesResponse.games ?? []).slice(0, 8)) {
      const odds = await fetchGameOdds(game.gameID); const { data: snapshot } = await supabase.from("metabet_snapshots").insert({ endpoint: "/sideodds.json", captured_at: new Date().toISOString(), request_hash: `game:${game.gameID}`, response_hash: odds.hash, http_status: odds.status, raw_payload: odds.raw }).select("id").single(); if (!snapshot) continue;
      const rows = odds.observations.filter((item: any) => linkMap.has(item.playerId)).map((item: any) => ({ snapshot_id: snapshot.id, canonical_player_id: linkMap.get(item.playerId), metabet_player_id: item.playerId, game_id: item.gameId, market_type: item.marketType, market_title: item.marketTitle, provider: item.provider, side: item.side, line_value: item.line, price_american: item.americanPrice, price_decimal: item.decimalPrice, implied_probability: item.impliedProbability, cutoff_at: item.cutoffAt, captured_at: item.capturedAt }));
      if (rows.length) { await supabase.from("metabet_market_observations").upsert(rows, { onConflict: "snapshot_id,metabet_player_id,game_id,market_type,provider,side" }); observations += rows.length; } games += 1;
    }
    await supabase.from("poll_runs").insert({ source: "metabet", job_name: "metabet-odds", started_at: new Date().toISOString(), finished_at: new Date().toISOString(), status: "success", records_seen: observations, records_inserted: observations }); return NextResponse.json({ ok: true, games, observations });
  } catch { return NextResponse.json({ error: "MetaBet odds sync failed" }, { status: 502 }); }
}
export async function GET(request: NextRequest) { return run(request); }
export async function POST(request: NextRequest) { return run(request); }
