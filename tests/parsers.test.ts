import { describe, expect, it } from "vitest";
import { normalizeEspnPlayers, normalizeSideOdds, parseAutocompleteFlat } from "@/lib/normalize";

describe("source parsers", () => {
  it("only keeps NFL players from flat autocomplete", () => { expect(parseAutocompleteFlat("p|187843|Jahmyr Gibbs|nfl\np|99|Other|golf\nt|13317|Lions|nfl")).toEqual([{type:"p",playerId:"187843",name:"Jahmyr Gibbs",sport:"nfl",normalizedName:"jahmyrgibbs"}]); });
  it("normalizes ESPN ownership fields", () => { const [player] = normalizeEspnPlayers({players:[{player:{id:4429795,fullName:"Jahmyr Gibbs",defaultPositionId:2,ownership:{averageDraftPosition:1.36,averageDraftPositionPercentChange:-.18,auctionValueAverage:62,auctionValueAverageChange:3,percentOwned:98.4,percentChange:1.9},draftRanksByRankType:{STANDARD:{rank:2}}}}]}); expect(player).toMatchObject({espnPlayerId:"4429795",adp:1.36,averageSalary:62,fantasyRank:2}); });
  it("expands the two prices from a side-odds record into over and under", () => { const rows = normalizeSideOdds({players:[{playerID:187843,firstName:"Jahmyr",lastName:"Gibbs"}],results:[{gameID:1,type:"NFL_GAME_PLAYER_RUSHING_YARDS",title:"Rushing Yards",sideOdds:[{playerID:187843,gameID:1,provider:"DRAFTKINGS",value:83.5,price1:1.9,price2:1.9}]}]}); expect(rows).toHaveLength(2); expect(rows.map((row)=>row.side)).toEqual(["over","under"]); });
  it("ignores team-level side odds when normalizing player markets", () => { const rows = normalizeSideOdds({players:[{playerID:187843,firstName:"Jahmyr",lastName:"Gibbs"}],results:[{gameID:1,type:"NFL_GAME_TEAM_POINTS",title:"Team Total Points",sideOdds:[{teamID:13317,provider:"DRAFTKINGS",value:28.5,price1:1.9,price2:1.9}]}]}); expect(rows).toHaveLength(0); });
});
