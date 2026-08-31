import { NextRequest, NextResponse } from "next/server";
import { fetchMetabetCatalog } from "@/lib/metabet";
import { isCronAuthorized } from "@/lib/cron-auth";

async function run(request: NextRequest) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { const result = await fetchMetabetCatalog(); return NextResponse.json({ ok: true, teams: result.teams.length, activePlayers: result.players.length }); } catch { return NextResponse.json({ error: "MetaBet sync failed" }, { status: 502 }); }
}
export async function POST(request: NextRequest) { return run(request); }
export async function GET(request: NextRequest) { return run(request); }
