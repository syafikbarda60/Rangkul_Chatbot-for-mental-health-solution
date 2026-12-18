import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/lib/server/db";
import {
  OAUTH_NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  bridgePath,
  exchangeCodeForTokens,
  fetchGoogleProfile,
  getGoogleConfig,
  publicOrigin,
} from "@/lib/server/oauth";
import { loginLimited } from "@/lib/server/ratelimit";
import { SESSION_COOKIE, signSession } from "@/lib/server/session";

function fail(origin: string, message: string) {
  return NextResponse.redirect(new URL(`/masuk?error=${encodeURIComponent(message)}`, origin));
}

// GET /api/auth/google/callback?code=...&state=... — verifikasi, tukar kode, login/link/buat user.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = publicOrigin(url.origin);
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (loginLimited(ip)) {
    return fail(origin, "Terlalu banyak percobaan, coba lagi 10 menit.");
  }

  if (url.searchParams.get("error")) {
    return fail(origin, "Login Google dibatalkan.");
  }
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  if (!code || !state) return fail(origin, "Login Google gagal, coba lagi.");

  const cookieHeader = req.headers.get("cookie") ?? "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((p) => {
      const i = p.indexOf("=");
      return i < 0 ? ["", ""] : [p.slice(0, i).trim(), decodeURIComponent(p.slice(i + 1).trim())];
    })
  );
  const expectedState = cookies[OAUTH_STATE_COOKIE] ?? "";
  const wantedNext = cookies[OAUTH_NEXT_COOKIE] ?? "/dashboard";
  if (!expectedState || state !== expectedState) {
    return fail(origin, "Sesi login kedaluwarsa, coba lagi.");
  }
  const finalNext =
    wantedNext.startsWith("/") && !wantedNext.startsWith("//") ? wantedNext : "/dashboard";

  let cfg;
  try {
    cfg = getGoogleConfig(url.origin);
  } catch {
    return fail(origin, "Login Google belum dikonfigurasi.");
  }

  try {
    const { accessToken } = await exchangeCodeForTokens({
      code,
      clientId: cfg.clientId,
      clientSecret: cfg.clientSecret,
      redirectUri: cfg.redirectUri,
    });
    const profile = await fetchGoogleProfile(accessToken);

    // Link by googleId dulu, lalu by email (akun password lama bisa ditempel Google).
    let user = await db.user.findFirst({ where: { googleId: profile.sub } });
    if (!user) {
      const byEmail = await db.user.findUnique({ where: { email: profile.email } });
      if (byEmail) {
        user = await db.user.update({
          where: { id: byEmail.id },
          data: {
            googleId: profile.sub,
            avatarUrl: byEmail.avatarUrl ?? profile.picture ?? null,
            consentAt: byEmail.consentAt ?? new Date(),
          },
        });
      } else {
        user = await db.user.create({
          data: {
            name: profile.name,
            email: profile.email,
            passwordHz: null,
            googleId: profile.sub,
            avatarUrl: profile.picture ?? null,
            consentAt: new Date(),
          },
        });
      }
    } else if (!user.consentAt) {
      user = await db.user.update({ where: { id: user.id }, data: { consentAt: new Date() } });
    }

    const res = NextResponse.redirect(new URL(bridgePath(finalNext), origin));
    res.cookies.set(SESSION_COOKIE, signSession(user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 3600,
      secure: process.env.NODE_ENV === "production",
    });
    // State/next sekali pakai.
    res.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(OAUTH_NEXT_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  } catch (error) {
    console.error("[google-oauth] callback failed:", error instanceof Error ? error.message : error);
    return fail(origin, "Login Google gagal, coba lagi.");
  }
}
