export function normalizeName(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").trim();
}

export function parseAutocompleteFlat(payload: string) {
  return payload.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => line.split("|")).filter(([type, , , sport]) => type === "p" && sport === "nfl").map(([type, playerId, name, sport]) => ({ type, playerId, name, sport, normalizedName: normalizeName(name) }));
}

export function normalizeEspnPlayers(payload: any) {
  return (payload?.players ?? []).filter((entry: any) => entry?.player?.id && entry?.player?.fullName).map((entry: any) => {
    const player = entry.player;
    const ownership = player.ownership ?? {};
    const draftRank = player.draftRanksByRankType?.STANDARD?.rank;
    return {
      espnPlayerId: String(player.id),
      fullName: player.fullName,
      positionId: player.defaultPositionId ?? null,
      teamId: player.proTeamId ? String(player.proTeamId) : null,
      teamName: player.proTeamAbbr ?? null,
      adp: ownership.averageDraftPosition ?? null,
      adpChange: ownership.averageDraftPositionPercentChange ?? null,
      averageSalary: ownership.auctionValueAverage ?? null,
      averageSalaryChange: ownership.auctionValueAverageChange ?? null,
      percentRostered: ownership.percentOwned ?? null,
      percentRosteredChange: ownership.percentChange ?? null,
      fantasyRank: draftRank ?? null,
    };
  });
}

export function normalizeSideOdds(payload: any, capturedAt = new Date().toISOString()) {
  const players = new Map<string, any>((payload?.players ?? []).map((player: any) => [String(player.playerID), player]));
  return (payload?.results ?? []).flatMap((market: any) => (market?.sideOdds ?? []).flatMap((odds: any) => {
    if (!odds?.playerID) return [];
    const player = players.get(String(odds.playerID));
    const pair = odds.price2 === undefined ? [{ side: "yes", decimal: odds.price1 ?? odds.price ?? null }] : [{ side: "over", decimal: odds.price1 ?? null }, { side: "under", decimal: odds.price2 ?? null }];
    return pair.map(({ side, decimal }) => { const price = decimal === null ? null : decimal >= 2 ? Math.round((decimal - 1) * 100) : Math.round(-100 / (decimal - 1)); return { playerId: String(odds.playerID), gameId: String(odds.gameID ?? market.gameID ?? ""), marketType: market.type ?? "UNKNOWN", marketTitle: market.title ?? "Unknown market", provider: odds.provider ?? "UNKNOWN", side, line: odds.value ?? null, americanPrice: price, decimalPrice: decimal, impliedProbability: decimal ? 1 / decimal : null, cutoffAt: odds.cutoffDate ? new Date(odds.cutoffDate).toISOString() : null, capturedAt, playerName: player ? `${player.firstName} ${player.lastName}` : undefined }; });
  }));
}
