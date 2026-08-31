import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function getServerUserId() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* middleware refreshes read-only server cookies */ }
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}
