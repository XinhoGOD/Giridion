import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/data";

export async function GET() { return NextResponse.json(await getDashboardData(), { headers: { "Cache-Control": "private, max-age=15" } }); }
