import { NextRequest, NextResponse } from "next/server";
import { bootstrapData } from "@/lib/bootstrap";
import { isCronAuthorized } from "@/lib/cron-auth";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { return NextResponse.json({ ok: true, ...(await bootstrapData()) }); } catch { return NextResponse.json({ error: "Bootstrap failed; inspect poll_runs" }, { status: 502 }); }
}
