import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

async function authenticatedUser(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return null;
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  return error || !data.user ? null : data.user;
}

function playerId(request: NextRequest) {
  const value = request.nextUrl.searchParams.get("playerId");
  return value && /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}

export async function POST(request: NextRequest) {
  const user = await authenticatedUser(request);
  const canonicalPlayerId = playerId(request);
  const admin = getSupabaseAdmin();
  if (!user || !canonicalPlayerId || !admin) return NextResponse.json({ error: "Unauthorized or invalid player" }, { status: 401 });
  const { error } = await admin.from("tracked_players").upsert({ user_id: user.id, canonical_player_id: canonicalPlayerId, active: true }, { onConflict: "user_id,canonical_player_id" });
  return error ? NextResponse.json({ error: "Could not track player" }, { status: 500 }) : NextResponse.json({ ok: true, tracked: true });
}

export async function DELETE(request: NextRequest) {
  const user = await authenticatedUser(request);
  const canonicalPlayerId = playerId(request);
  const admin = getSupabaseAdmin();
  if (!user || !canonicalPlayerId || !admin) return NextResponse.json({ error: "Unauthorized or invalid player" }, { status: 401 });
  const { error } = await admin.from("tracked_players").update({ active: false }).eq("user_id", user.id).eq("canonical_player_id", canonicalPlayerId);
  return error ? NextResponse.json({ error: "Could not untrack player" }, { status: 500 }) : NextResponse.json({ ok: true, tracked: false });
}
