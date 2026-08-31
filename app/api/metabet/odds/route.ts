import { NextRequest, NextResponse } from "next/server";
import { fetchPlayerOdds } from "@/lib/metabet";

export async function GET(request: NextRequest) {
  const playerId = request.nextUrl.searchParams.get("playerId");
  if (!playerId || !/^\d+$/.test(playerId)) return NextResponse.json({ error: "A valid MetaBet playerId is required" }, { status: 400 });
  if (!process.env.METABET_API_KEY) return NextResponse.json({ error: "MetaBet is not configured" }, { status: 503 });
  try {
    const result = await fetchPlayerOdds(playerId);
    return NextResponse.json({ ok: result.status >= 200 && result.status < 300, status: result.status, cached: result.cached, observations: result.observations.map((item: any) => ({ playerId: item.playerId, gameId: item.gameId, marketType: item.marketType, marketTitle: item.marketTitle, provider: item.provider, side: item.side, line: item.line, americanPrice: item.americanPrice, decimalPrice: item.decimalPrice, impliedProbability: item.impliedProbability, cutoffAt: item.cutoffAt, capturedAt: item.capturedAt })) });
  } catch { return NextResponse.json({ error: "MetaBet request failed" }, { status: 502 }); }
}
