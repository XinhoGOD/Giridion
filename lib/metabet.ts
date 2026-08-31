import { createHash } from "node:crypto";
import { normalizeSideOdds, parseAutocompleteFlat } from "./normalize";

const base = () => process.env.METABET_BASE_URL ?? "https://metabet.static.api.areyouwatchingthis.com/api";
const key = () => process.env.METABET_API_KEY;
const cache = new Map<string, { at: number; value: any }>();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function metabetFetch(path: string, params: Record<string, string | number> = {}, minCacheMs = 15_000) {
  if (!key()) throw new Error("MetaBet is not configured");
  const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), apiKey: key()!, language: "" });
  const url = `${base()}${path}?${query.toString()}`;
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < minCacheMs) return { ...hit.value, cached: true };
  const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(30_000) });
  const text = await response.text();
  let raw: any; try { raw = text ? JSON.parse(text) : null; } catch { raw = text; }
  const value = { status: response.status, raw, hash: createHash("sha256").update(text).digest("hex"), cached: false };
  if (response.ok) cache.set(url, { at: Date.now(), value });
  if (!response.ok) throw new Error(`MetaBet ${response.status}`);
  return value;
}

export async function fetchMetabetCatalog() {
  const [teamsResponse, autocompleteResponse] = await Promise.all([
    metabetFetch("/teams.json", { leagueCode: process.env.METABET_LEAGUE_CODE ?? "FBP" }, 86_400_000),
    metabetFetch("/autocomplete.flat", { activeSideOdds: "" }, 86_400_000),
  ]);
  const teams = teamsResponse.raw?.results ?? [];
  const players = typeof autocompleteResponse.raw === "string" ? parseAutocompleteFlat(autocompleteResponse.raw) : [];
  return { teams, players, responses: { teams: teamsResponse, autocomplete: autocompleteResponse } };
}

export async function fetchMetabetRosters(teams: any[]) {
  const all: any[] = [];
  for (const team of teams) {
    try {
      const response = await metabetFetch("/players.json", { teamID: team.teamID }, 86_400_000);
      const players = response.raw?.results ?? response.raw?.players ?? [];
      all.push(...players.map((player: any) => ({ ...player, teamID: player.teamID ?? team.teamID, teamName: `${team.city} ${team.name}` })));
    } catch (error) { console.warn(`MetaBet roster skipped for team ${team.teamID}: ${error instanceof Error ? error.message : "unknown"}`); }
    await sleep(225 + Math.floor(Math.random() * 250));
  }
  return all;
}

export async function fetchMetabetGames(startDate: Date, endDate: Date) {
  const response = await metabetFetch("/games.json", { leagueCode: process.env.METABET_LEAGUE_CODE ?? "FBP", startDate: startDate.getTime(), endDate: endDate.getTime() }, 5 * 60_000);
  return { ...response, games: response.raw?.results ?? [] };
}

export async function fetchGameOdds(gameId: string | number) {
  const response = await metabetFetch("/sideodds.json", { location: process.env.METABET_LOCATION ?? "MD", gameID: gameId }, 15_000);
  return { ...response, observations: normalizeSideOdds(response.raw) };
}

export async function fetchPlayerOdds(playerId: string) {
  const response = await metabetFetch("/sideodds.json", { location: process.env.METABET_LOCATION ?? "MD", playerID: playerId }, 15_000);
  return { ...response, observations: normalizeSideOdds(response.raw) };
}
