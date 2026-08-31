import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { fetchAllRows } from "@/lib/supabase-pagination";

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization"); const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; const admin = getSupabaseAdmin();
  if (!token || !url || !publishable || !admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const authClient = createClient(url, publishable, { auth: { persistSession: false, autoRefreshToken: false } }); const { data: userData, error: authError } = await authClient.auth.getUser(token); if (authError || !userData.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let players: any[]; try { players = await fetchAllRows(admin, "canonical_players", "id", (query) => query.eq("active", true)); } catch { return NextResponse.json({ error: "Could not load players" }, { status: 500 }); }
  const rows = players.map((player: any) => ({ user_id: userData.user.id, canonical_player_id: player.id, active: true }));
  for (let index = 0; index < rows.length; index += 200) { const { error } = await admin.from("tracked_players").upsert(rows.slice(index, index + 200), { onConflict: "user_id,canonical_player_id" }); if (error) return NextResponse.json({ error: "Could not track players" }, { status: 500 }); }
  return NextResponse.json({ ok: true, tracked: rows.length });
}
