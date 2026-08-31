import type { DashboardData, MarketPoint, Player } from "./types";

const now = Date.now();
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

const fantasyHistory = (base: { adp: number; salary: number; rostered: number; rank: number }, drift: number) =>
  Array.from({ length: 28 }, (_, index) => {
    const age = 27 - index;
    const wave = Math.sin(index / 2.8) * drift;
    return {
      capturedAt: ago(age * 360),
      adp: Number((base.adp + (index - 14) * drift * 0.13 + wave).toFixed(2)),
      salary: Math.round(base.salary + (index - 14) * drift * 0.6 + wave * 3),
      rostered: Number(Math.min(99.9, Math.max(35, base.rostered + (index - 14) * drift * 0.22 + wave / 2)).toFixed(1)),
      rank: Math.max(1, Math.round(base.rank + (index - 14) * drift * 0.22 - wave)),
    };
  });

const marketHistory = (base: { line: number; american: number; decimal: number }, provider: string, market: string): MarketPoint[] =>
  Array.from({ length: 10 }, (_, index) => {
    const line = Number((base.line + (index > 5 ? 0.5 : 0) + Math.sin(index) * 0.5).toFixed(1));
    const american = Math.round(base.american + (index - 5) * 4);
    const decimal = Number((1 + Math.abs(american) / 100).toFixed(2));
    return { capturedAt: ago((9 - index) * 84), provider, market, side: index % 2 ? "over" : "under", line, american, decimal, implied: Number((1 / decimal * 100).toFixed(1)) };
  });

const makePlayer = (input: Omit<Player, "fantasy" | "markets"> & { fantasy: { adp: number; adpChange: number; salary: number; salaryChange: number; rostered: number; rosteredChange: number; rank: number; rankChange: number }; marketLine: { line: number; american: number; decimal: number }; provider: string; marketTitle: string; drift: number }): Player => ({
  ...input,
  fantasy: { ...input.fantasy, history: fantasyHistory(input.fantasy, input.drift) },
  markets: marketHistory(input.marketLine, input.provider, input.marketTitle),
});

export const demoPlayers: Player[] = [
  makePlayer({ id: "gibbs", fullName: "Jahmyr Gibbs", position: "RB", team: "Detroit Lions", teamAbbr: "DET", espnId: "4429795", metabetId: "187843", matchStatus: "confirmed", matchConfidence: 1, tracked: true, fantasy: { adp: 1.36, adpChange: -0.18, salary: 62, salaryChange: 3, rostered: 98.4, rosteredChange: 1.9, rank: 2, rankChange: -1 }, marketLine: { line: 83.5, american: -110, decimal: 1.91 }, provider: "DRAFTKings", marketTitle: "Rushing Yards", drift: 1.25 }),
  makePlayer({ id: "chase", fullName: "Ja'Marr Chase", position: "WR", team: "Cincinnati Bengals", teamAbbr: "CIN", espnId: "4362628", metabetId: "180002", matchStatus: "automatic", matchConfidence: 0.98, tracked: true, fantasy: { adp: 5.3, adpChange: 0.42, salary: 58, salaryChange: -2, rostered: 96.7, rosteredChange: -0.6, rank: 6, rankChange: 2 }, marketLine: { line: 79.5, american: -115, decimal: 1.87 }, provider: "FANATICS", marketTitle: "Receiving Yards", drift: 1.8 }),
  makePlayer({ id: "lamar", fullName: "Lamar Jackson", position: "QB", team: "Baltimore Ravens", teamAbbr: "BAL", espnId: "3916387", metabetId: "175902", matchStatus: "automatic", matchConfidence: 0.96, tracked: true, fantasy: { adp: 18.2, adpChange: -0.74, salary: 35, salaryChange: 4, rostered: 91.2, rosteredChange: 2.7, rank: 18, rankChange: -3 }, marketLine: { line: 42.5, american: -105, decimal: 1.95 }, provider: "BETMGM", marketTitle: "Passing Yards", drift: 2.2 }),
  makePlayer({ id: "pending-1", fullName: "Rico Dowdle", position: "RB", team: "Carolina Panthers", teamAbbr: "CAR", espnId: "4429525", metabetId: "", matchStatus: "pending_review", matchConfidence: 0.71, tracked: false, fantasy: { adp: 74.6, adpChange: 2.18, salary: 11, salaryChange: -1, rostered: 52.4, rosteredChange: -3.2, rank: 82, rankChange: 8 }, marketLine: { line: 38.5, american: 100, decimal: 2 }, provider: "DRAFTKINGS", marketTitle: "Rushing Yards", drift: 2.7 }),
];

export const demoData: DashboardData = {
  mode: "demo",
  updatedAt: new Date(now).toISOString(),
  players: demoPlayers,
  sync: {
    espn: { status: "healthy", label: "Healthy", lastRun: ago(3), records: 1030 },
    metabet: { status: "healthy", label: "Healthy", lastRun: ago(8), records: 7587 },
    worker: { status: "warning", label: "Demo mode", lastRun: ago(8), records: 0, message: "Configura Supabase y DATA_MODE=live para activar persistencia." },
  },
  recentChanges: [
    { player: "Jahmyr Gibbs", kind: "ADP", detail: "1.54 → 1.36  ·  -0.18", time: "hace 3 min", tone: "positive" },
    { player: "Lamar Jackson", kind: "MetaBet", detail: "Línea 41.5 → 42.5  ·  BETMGM", time: "hace 8 min", tone: "positive" },
    { player: "Ja'Marr Chase", kind: "Roster", detail: "97.3% → 96.7%  ·  -0.6 pp", time: "hace 12 min", tone: "negative" },
    { player: "Rico Dowdle", kind: "Vinculación", detail: "Pendiente de revisión · 71%", time: "hace 31 min", tone: "neutral" },
  ],
};
