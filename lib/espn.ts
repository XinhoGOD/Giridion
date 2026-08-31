import { createHash } from "node:crypto";
import { normalizeEspnPlayers } from "./normalize";

const endpoint = () => `https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/${process.env.ESPN_SEASON ?? "2026"}/segments/0/leaguedefaults/1?view=kona_player_info`;
const filter = JSON.stringify({ players: { sortAdp: { sortPriority: 2, sortAsc: true }, sortDraftRanks: { sortPriority: 100, sortAsc: true, value: "STANDARD" } } });

export async function fetchEspn() {
  const response = await fetch(endpoint(), { headers: { Accept: "application/json", "X-Fantasy-Source": "kona", "X-Fantasy-Filter": filter }, cache: "no-store", signal: AbortSignal.timeout(30_000) });
  const raw = await response.json();
  return { status: response.status, raw, hash: createHash("sha256").update(JSON.stringify(raw)).digest("hex"), players: normalizeEspnPlayers(raw) };
}
