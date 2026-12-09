import { NextResponse } from "next/server";

// Pass-through for now: frontend still uses localStorage demo auth.
// When /api/* lands, enforce here: read rangkul_session cookie, allow
// /api/auth/* + GET /api/hotlines public, 401 the rest without valid JWT.
// Until then this only marks the boundary so the demo stays green.
export function middleware() {
  return NextResponse.next();
}

export const config = { matcher: ["/api/:path*"] };
