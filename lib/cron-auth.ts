import type { NextRequest } from "next/server";

export function isCronAuthorized(request: NextRequest) {
  const expected = process.env.CRON_SECRET?.trim();
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const header = request.headers.get("x-cron-secret")?.trim();
  return Boolean(expected && (header === expected || bearer === expected));
}
