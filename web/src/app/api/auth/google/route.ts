import { NextResponse } from "next/server";
import {
  OAUTH_NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  buildGoogleAuthUrl,
  getGoogleConfig,
  newOAuthState,
  publicOrigin,
} from "@/lib/server/oauth";

const COOKIE_BASE = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 600,
  secure: process.env.NODE_ENV === "production",
};

// GET /api/auth/google?lanjut=/dashboard — set state CSRF + tujuan, lalu redirect ke Google.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = publicOrigin(url.origin);
  const rawNext =
    url.searchParams.get("lanjut") ?? url.searchParams.get("next") ?? "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

  let authUrl: string;
  try {
    const cfg = getGoogleConfig(url.origin);
    const state = newOAuthState();
    authUrl = buildGoogleAuthUrl({ clientId: cfg.clientId, redirectUri: cfg.redirectUri, state });
    const res = NextResponse.redirect(authUrl);
    res.cookies.set(OAUTH_STATE_COOKIE, state, COOKIE_BASE);
    res.cookies.set(OAUTH_NEXT_COOKIE, next, COOKIE_BASE);
    return res;
  } catch {
    return NextResponse.redirect(
      new URL(`/masuk?error=${encodeURIComponent("Login Google belum dikonfigurasi.")}`, origin)
    );
  }
}
