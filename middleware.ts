import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const protectedPage = (pathname: string) => pathname === "/dashboard" || pathname.startsWith("/players") || pathname.startsWith("/admin");
const protectedApi = (pathname: string) => pathname === "/api/dashboard" || pathname.startsWith("/api/metabet/") || pathname.startsWith("/api/tracked/");

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.redirect(new URL("/login?error=supabase", request.url));

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options)),
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;

  if ((protectedPage(pathname) || protectedApi(pathname)) && !user) {
    if (protectedApi(pathname)) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }
  return response;
}

export const config = { matcher: ["/dashboard/:path*", "/players/:path*", "/admin/:path*", "/api/dashboard", "/api/metabet/:path*", "/api/tracked", "/api/tracked/:path*"] };
