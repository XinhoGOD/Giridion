import { normalizeName } from "./normalize";

const positionByEspnId: Record<number, string> = { 1: "QB", 2: "RB", 3: "WR", 4: "TE", 5: "K", 16: "D/ST" };
export type LinkCandidate = { sourcePlayerId: string; fullName: string; teamId?: string; teamName?: string; position?: string };
export type EspnCandidate = LinkCandidate & { sourcePlayerId: string; positionId?: number; }

export function espnPosition(positionId?: number) { return positionId ? positionByEspnId[positionId] ?? "" : ""; }

export function scorePlayerMatch(espn: EspnCandidate, metabet: LinkCandidate) {
  const nameScore = normalizeName(espn.fullName) === normalizeName(metabet.fullName) ? 0.68 : normalizeName(espn.fullName).includes(normalizeName(metabet.fullName)) || normalizeName(metabet.fullName).includes(normalizeName(espn.fullName)) ? 0.45 : 0;
  const teamScore = espn.teamName && metabet.teamName && normalizeName(espn.teamName) === normalizeName(metabet.teamName) ? 0.2 : espn.teamId && metabet.teamId && espn.teamId === metabet.teamId ? 0.2 : 0;
  const positionScore = espnPosition(espn.positionId) && espnPosition(espn.positionId) === metabet.position ? 0.12 : 0;
  const sportScore = 0.0;
  const confidence = Math.min(1, nameScore + teamScore + positionScore + sportScore);
  const status = confidence >= 0.9 ? "automatic" : confidence >= 0.62 ? "pending_review" : "rejected";
  return { confidence, status } as const;
}

export function chooseBestMatch(espn: EspnCandidate, candidates: LinkCandidate[]) {
  return candidates.map((candidate) => ({ candidate, ...scorePlayerMatch(espn, candidate) })).sort((a, b) => b.confidence - a.confidence)[0] ?? null;
}
