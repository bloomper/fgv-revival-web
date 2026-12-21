import "server-only";

import { NextRequest, NextResponse } from "next/server";

/**
 * Whether a request that changes something comes from this application's own pages. Route handlers get none of the
 * origin check server actions have, and the session cookie is sent from sibling subdomains too.
 */
export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return true;
  }

  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim();

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const invalid = () => NextResponse.json({ code: "BAD_REQUEST", message: "Invalid request" }, { status: 400 });
export const crossSite = () => NextResponse.json({ code: "FORBIDDEN", message: "Cross-site request" }, { status: 403 });
