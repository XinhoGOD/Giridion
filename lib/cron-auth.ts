import type { NextRequest } from "next/server";

export function isCronAuthorized(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return Boolean(expected && (request.headers.get("x-cron-secret") === expected || bearer === expected));
}
