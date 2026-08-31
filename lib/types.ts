export type MetricName =
  | "adp"
  | "adp_change"
  | "average_salary"
  | "average_salary_change"
  | "percent_rostered"
  | "percent_rostered_change"
  | "fantasy_rank";

export type MatchStatus = "confirmed" | "automatic" | "pending_review" | "rejected";

export type FantasyPoint = { capturedAt: string; adp: number; salary: number; rostered: number; rank: number };
export type MarketPoint = {
  capturedAt: string;
  provider: string;
  market: string;
  side: "over" | "under" | "yes" | "no" | "cover" | "moneyline";
  line: number | null;
  american: number;
  decimal: number;
  implied: number;
};

export type Player = {
  id: string;
  fullName: string;
  position: string;
  team: string;
  teamAbbr: string;
  espnId: string;
  metabetId: string;
  matchStatus: MatchStatus;
  matchConfidence: number;
  tracked: boolean;
  fantasy: {
    adp: number;
    adpChange: number;
    salary: number;
    salaryChange: number;
    rostered: number;
    rosteredChange: number;
    rank: number;
    rankChange: number;
    history: FantasyPoint[];
  };
  markets: MarketPoint[];
};

export type DashboardData = {
  mode: "demo" | "live";
  updatedAt: string;
  players: Player[];
  sync: { espn: SyncStatus; metabet: SyncStatus; worker: SyncStatus };
  recentChanges: Array<{ player: string; kind: string; detail: string; time: string; tone: "positive" | "negative" | "neutral" }>;
};

export type SyncStatus = { status: "healthy" | "warning" | "error"; label: string; lastRun: string; records: number; message?: string };
