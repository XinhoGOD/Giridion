import { demoData } from "./demo-data";
import { getSupabaseAdmin } from "./supabase-admin";
import { getServerUserId } from "./supabase-server";
import { fetchAllRows } from "./supabase-pagination";
import type { DashboardData, FantasyPoint, MarketPoint, Player } from "./types";

const numberOr = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const metric = (values: Map<string, number>, name: string, fallback = 0) => numberOr(values.get(name), fallback);
const dashboardCache = new Map<string, { expiresAt: number; data: DashboardData }>();
const CACHE_MS = 15_000;

/** Load real player, fantasy, and sportsbook history without PostgREST truncation. */
export async function getDashboardData(limit = 100): Promise<DashboardData> {
  if (process.env.DATA_MODE !== "live") return demoData;
  const supabase = getSupabaseAdmin();
  if (!supabase) return demoData;
  const userId = await getServerUserId();
  if (!userId) return demoData;
  const cacheKey = `${userId}:${limit}`;
  const cached = dashboardCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  try {
    const [players, links, tracked, fantasyRows, marketRows, runs] = await Promise.all([
      fetchAllRows<any>(supabase, "canonical_players", "id,full_name,position,team_name", (query) => query.eq("active", true)),
      fetchAllRows<any>(supabase, "player_source_ids", "canonical_player_id,source,source_player_id,match_status,match_confidence"),
      fetchAllRows<any>(supabase, "tracked_players", "canonical_player_id,active", (query) => query.eq("user_id", userId)),
      fetchAllRows<any>(supabase, "espn_observations", "canonical_player_id,espn_player_id,metric_name,metric_value,captured_at", (query) => query.order("captured_at", { ascending: true })),
      fetchAllRows<any>(supabase, "metabet_market_observations", "canonical_player_id,metabet_player_id,provider,market_title,side,line_value,price_american,price_decimal,implied_probability,captured_at", (query) => query.order("captured_at", { ascending: true })),
      fetchAllRows<any>(supabase, "poll_runs", "source,status,finished_at,records_seen,started_at", (query) => query.order("started_at", { ascending: false }).limit(20)),
    ]);

    if (!players.length) return demoData;
    const linksByCanonical = new Map<string, any[]>();
    for (const link of links) linksByCanonical.set(link.canonical_player_id, [...(linksByCanonical.get(link.canonical_player_id) ?? []), link]);
    const trackedByCanonical = new Map(tracked.map((row: any) => [row.canonical_player_id, Boolean(row.active)]));
    const fantasyByCanonical = new Map<string, Map<string, Map<string, number>>>();
    for (const row of fantasyRows) {
      const key = row.canonical_player_id ?? `espn:${row.espn_player_id}`;
      const snapshots = fantasyByCanonical.get(key) ?? new Map<string, Map<string, number>>();
      const values = snapshots.get(row.captured_at) ?? new Map<string, number>();
      values.set(row.metric_name, numberOr(row.metric_value)); snapshots.set(row.captured_at, values); fantasyByCanonical.set(key, snapshots);
    }
    const marketsByCanonical = new Map<string, MarketPoint[]>();
    for (const row of marketRows) {
      const market: MarketPoint = { capturedAt: row.captured_at, provider: row.provider ?? "Unknown", market: row.market_title ?? "Market", side: row.side, line: row.line_value === null ? null : numberOr(row.line_value), american: numberOr(row.price_american), decimal: numberOr(row.price_decimal), implied: numberOr(row.implied_probability) * 100 };
      marketsByCanonical.set(row.canonical_player_id, [...(marketsByCanonical.get(row.canonical_player_id) ?? []), market]);
    }

    const mapped: Player[] = players.map((row: any) => {
      const sourceLinks = linksByCanonical.get(row.id) ?? [];
      const espn = sourceLinks.find((source: any) => source.source === "espn");
      const metabet = sourceLinks.find((source: any) => source.source === "metabet");
      const snapshots = fantasyByCanonical.get(row.id) ?? (espn ? fantasyByCanonical.get(`espn:${espn.source_player_id}`) : undefined) ?? new Map();
      const history: FantasyPoint[] = Array.from(snapshots.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([capturedAt, values]) => ({ capturedAt, adp: metric(values, "adp"), salary: metric(values, "average_salary"), rostered: metric(values, "percent_rostered"), rank: metric(values, "fantasy_rank") }));
      const current = history.at(-1) ?? { capturedAt: new Date(0).toISOString(), adp: 0, salary: 0, rostered: 0, rank: 0 };
      const previous = history.at(-2);
      const deltas = (name: string, currentValue: number, previousValue: number | undefined) => metric(snapshots.get(current.capturedAt) ?? new Map(), name, previousValue === undefined ? 0 : currentValue - previousValue);
      return {
        id: row.id, fullName: row.full_name, position: row.position ?? "—", team: row.team_name ?? "—", teamAbbr: row.team_name ?? "NFL", espnId: espn?.source_player_id ?? "", metabetId: metabet?.source_player_id ?? "", matchStatus: metabet?.match_status ?? "pending_review", matchConfidence: metabet?.match_confidence ?? 0, tracked: trackedByCanonical.get(row.id) ?? false,
        fantasy: { adp: current.adp, adpChange: deltas("adp_change", current.adp, previous?.adp), salary: current.salary, salaryChange: deltas("average_salary_change", current.salary, previous?.salary), rostered: current.rostered, rosteredChange: deltas("percent_rostered_change", current.rostered, previous?.rostered), rank: current.rank, rankChange: deltas("fantasy_rank_change", current.rank, previous?.rank), history },
        markets: marketsByCanonical.get(row.id) ?? [],
      };
    });
    const status = (source: string) => { const run = runs.find((item: any) => item.source === source) ?? runs.find((item: any) => item.source === "bootstrap" && source === "espn"); return { status: run?.status === "success" ? "healthy" : "warning", label: run?.status === "success" ? "Healthy" : "No data", lastRun: run?.finished_at ?? new Date(0).toISOString(), records: run?.records_seen ?? 0 } as const; };
    const result = { mode: "live" as const, updatedAt: new Date().toISOString(), players: mapped.slice(0, limit), sync: { espn: status("espn"), metabet: status("metabet"), worker: { status: "healthy" as const, label: "Live", lastRun: new Date().toISOString(), records: 0 } }, recentChanges: [] };
    dashboardCache.set(cacheKey, { expiresAt: Date.now() + CACHE_MS, data: result });
    return result;
  } catch {
    return demoData;
  }
}
