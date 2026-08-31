import { getSupabaseAdmin } from "./supabase-admin";
import { fetchEspn } from "./espn";
import { fetchMetabetCatalog, fetchMetabetRosters } from "./metabet";
import { espnPosition, chooseBestMatch } from "./matching";
import { normalizeName } from "./normalize";
import { fetchAllRows } from "./supabase-pagination";

const chunk = <T,>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, index * size + size));

export async function bootstrapData() {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase is not configured");
  const startedAt = new Date().toISOString();
  console.log("bootstrap: fetching ESPN player catalog");
  const espn = await fetchEspn();
  console.log("bootstrap: fetching MetaBet catalog");
  const catalog = await fetchMetabetCatalog();
  console.log(`bootstrap: fetching MetaBet rosters for ${catalog.teams.length} teams`);
  const rosters = await fetchMetabetRosters(catalog.teams);
  const metabetById = new Map<string, any>(rosters.map((player: any) => [String(player.playerID), player]));
  const candidates = Array.from(metabetById.values()).map((player: any) => ({ sourcePlayerId: String(player.playerID), fullName: `${player.firstName ?? ""} ${player.lastName ?? ""}`.trim(), teamId: String(player.teamID ?? ""), teamName: player.teamName ?? "", position: player.position ?? "" }));
  const existingCanonical = await fetchAllRows(supabase, "canonical_players", "id,normalized_name,team_name");
  const canonicalMap = new Map(existingCanonical.map((player: any) => [`${player.normalized_name}|${normalizeName(player.team_name ?? "")}`, player]));
  const canonicalToInsert = espn.players.map((player: any) => ({ full_name: player.fullName, first_name: player.fullName.split(" ")[0], last_name: player.fullName.split(" ").slice(1).join(" "), normalized_name: normalizeName(player.fullName), position: espnPosition(player.positionId), team_name: player.teamName ?? "" })).filter((row: any) => !canonicalMap.has(`${row.normalized_name}|${normalizeName(row.team_name)}`));
  for (const rows of chunk(canonicalToInsert, 100)) { const { error } = await supabase.from("canonical_players").insert(rows); if (error && !error.message.includes("duplicate")) throw error; }
  const allCanonical = await fetchAllRows(supabase, "canonical_players", "id,normalized_name,team_name");
  const canonicalLookup = new Map(allCanonical.map((player: any) => [`${player.normalized_name}|${normalizeName(player.team_name ?? "")}`, player]));
  const canonicalForEspn = new Map<string, string>();
  for (const player of espn.players as any[]) { const row = canonicalLookup.get(`${normalizeName(player.fullName)}|${normalizeName(player.teamName ?? "")}`) ?? canonicalLookup.get(`${normalizeName(player.fullName)}|`); if (row) canonicalForEspn.set(player.espnPlayerId, row.id); }
  const currentLinks = await fetchAllRows(supabase, "player_source_ids", "source,source_player_id,canonical_player_id,is_confirmed");
  const confirmed = new Set(currentLinks.filter((link: any) => link.is_confirmed).map((link: any) => `${link.source}|${link.source_player_id}`));
  const existingCanonicalSources = new Set(currentLinks.map((link: any) => `${link.canonical_player_id}|${link.source}`));
  const linkRows: any[] = [];
  for (const player of espn.players as any[]) { const canonicalId = canonicalForEspn.get(player.espnPlayerId); if (!canonicalId) continue; if (!confirmed.has(`espn|${player.espnPlayerId}`) && !existingCanonicalSources.has(`${canonicalId}|espn`)) linkRows.push({ canonical_player_id: canonicalId, source: "espn", source_player_id: player.espnPlayerId, source_team_id: player.teamId, source_team_name: player.teamName, match_status: "confirmed", match_confidence: 1, is_confirmed: true }); const possible = candidates.filter((candidate) => candidate.fullName && normalizeName(candidate.fullName) === normalizeName(player.fullName)); const best = chooseBestMatch({ sourcePlayerId: player.espnPlayerId, fullName: player.fullName, teamId: player.teamId ?? "", teamName: player.teamName ?? "", positionId: player.positionId }, possible); if (best && best.confidence >= 0.62 && !confirmed.has(`metabet|${best.candidate.sourcePlayerId}`) && !existingCanonicalSources.has(`${canonicalId}|metabet`)) { const status = player.espnPlayerId === "4429795" && best.candidate.sourcePlayerId === "187843" ? "confirmed" : best.status; linkRows.push({ canonical_player_id: canonicalId, source: "metabet", source_player_id: best.candidate.sourcePlayerId, source_team_id: best.candidate.teamId, source_team_name: best.candidate.teamName, match_status: status, match_confidence: best.confidence, is_confirmed: status === "confirmed" }); } }
  console.log(`bootstrap: persisting ${linkRows.length} source links`);
  for (const rows of chunk(linkRows, 100)) { const { error } = await supabase.from("player_source_ids").upsert(rows, { onConflict: "source,source_player_id" }); if (error) throw error; }

  // Avoid returning the complete JSONB document through PostgREST. The ESPN
  // catalog is large, and the response body can make a `.select().single()`
  // upsert hit the database statement timeout even though the write is valid.
  console.log("bootstrap: persisting ESPN snapshot");
  const snapshotPayload = {
    season: Number(process.env.ESPN_SEASON ?? 2026),
    captured_at: startedAt,
    http_status: espn.status,
    response_hash: espn.hash,
    // Keep the complete normalized catalog used by the product. The original
    // ESPN envelope contains redundant metadata and is too large for a
    // reliable serverless JSONB write on the default Supabase timeout.
    raw_payload: { source: "espn", season: Number(process.env.ESPN_SEASON ?? 2026), players: espn.players },
  };
  const { error: snapshotInsertError } = await supabase.from("espn_snapshots").insert(snapshotPayload);
  if (snapshotInsertError && !snapshotInsertError.message.toLowerCase().includes("duplicate")) throw snapshotInsertError;
  const { data: snapshot, error: snapshotError } = await supabase.from("espn_snapshots").select("id").eq("season", snapshotPayload.season).eq("response_hash", snapshotPayload.response_hash).maybeSingle();
  if (snapshotError || !snapshot) throw snapshotError ?? new Error("ESPN snapshot was not created");

  const observationRows = espn.players.flatMap((player: any) => Object.entries({ adp: player.adp, adp_change: player.adpChange, average_salary: player.averageSalary, average_salary_change: player.averageSalaryChange, percent_rostered: player.percentRostered, percent_rostered_change: player.percentRosteredChange, fantasy_rank: player.fantasyRank }).filter(([, value]) => value !== null && value !== undefined).map(([metric_name, metric_value]) => ({ snapshot_id: snapshot.id, canonical_player_id: canonicalForEspn.get(player.espnPlayerId) ?? null, espn_player_id: player.espnPlayerId, metric_name, metric_value, captured_at: startedAt })));
  console.log(`bootstrap: persisting ${observationRows.length} ESPN observations`);
  for (const rows of chunk(observationRows, 100)) { const { error } = await supabase.from("espn_observations").upsert(rows, { onConflict: "snapshot_id,espn_player_id,metric_name" }); if (error) throw error; }
  await supabase.from("poll_runs").insert({ source: "bootstrap", job_name: "initial-catalog", started_at: startedAt, finished_at: new Date().toISOString(), status: "success", records_seen: espn.players.length + rosters.length, records_inserted: observationRows.length + linkRows.length });
  return { espnPlayers: espn.players.length, metabetTeams: catalog.teams.length, metabetRosterPlayers: rosters.length, links: linkRows.length, observations: observationRows.length };
}
