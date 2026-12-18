// Google OAuth helpers (server-only). No secret may reach the client —
// import this module only from route handlers, never from "use client" files.
import { randomBytes } from "node:crypto";

export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

export const OAUTH_STATE_COOKIE = "rangkul_oauth_state";
export const OAUTH_NEXT_COOKIE = "rangkul_oauth_next";

export function publicOrigin(requestOrigin: string): string {
  const redirectUri = (process.env.GOOGLE_REDIRECT_URI ?? "").trim();
  try {
    return redirectUri ? new URL(redirectUri).origin : requestOrigin;
  } catch {
    return requestOrigin;
  }
}

export type GoogleProfile = {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: boolean;
};

export function getGoogleConfig(requestOrigin?: string): {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
} {
  const clientId = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();
  const explicit = (process.env.GOOGLE_REDIRECT_URI ?? "").trim();
  const redirectUri = explicit || (requestOrigin ? `${requestOrigin}/api/auth/google/callback` : "");
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      "Google OAuth belum dikonfigurasi (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI)."
    );
  }
  return { clientId, clientSecret, redirectUri };
}

export function buildGoogleAuthUrl(args: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const u = new URL(GOOGLE_AUTH_URL);
  u.searchParams.set("client_id", args.clientId);
  u.searchParams.set("redirect_uri", args.redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email profile");
  u.searchParams.set("state", args.state);
  u.searchParams.set("access_type", "online");
  u.searchParams.set("prompt", "select_account");
  return u.toString();
}

export function newOAuthState(): string {
  return randomBytes(32).toString("hex");
}

/** Safe post-login path: must be a same-origin absolute path, never // or http. */
export function safeNextPath(raw: string | null): string {
  if (!raw) return "/oauth-sukses?lanjut=/dashboard";
  // Allow "/dashboard" or "/oauth-sukses?lanjut=/x", reject the rest.
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/oauth-sukses?lanjut=/dashboard";
  try {
    const u = new URL(raw, "http://local");
    const p = u.pathname + u.search;
    if (!p.startsWith("/") || p.startsWith("//")) return "/oauth-sukses?lanjut=/dashboard";
    return p;
  } catch {
    return "/oauth-sukses?lanjut=/dashboard";
  }
}

/** Final landing after OAuth: the bridge page loads the account from the API. */
export function bridgePath(finalNext: string): string {
  const inner = finalNext.startsWith("/") && !finalNext.startsWith("//") ? finalNext : "/dashboard";
  return `/oauth-sukses?lanjut=${encodeURIComponent(inner)}`;
}

export async function exchangeCodeForTokens(args: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<{ accessToken: string }> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: args.code,
      client_id: args.clientId,
      client_secret: args.clientSecret,
      redirect_uri: args.redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error("Gagal menukar kode Google.");
  const body = (await res.json().catch(() => null)) as { access_token?: string } | null;
  if (!body?.access_token) throw new Error("Respons token Google tidak valid.");
  return { accessToken: body.access_token };
}

export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile> {
  const res = await fetch(USERINFO_URL, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error("Gagal membaca profil Google.");
  const body = (await res.json().catch(() => null)) as {
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
    email_verified?: boolean;
  } | null;
  const sub = (body?.sub ?? "").trim();
  const email = (body?.email ?? "").trim().toLowerCase();
  if (!sub || !email) throw new Error("Profil Google tidak lengkap.");
  const verified: unknown = body?.email_verified;
  if (verified === false || verified === "false" || verified === 0) {
    throw new Error("Email Google belum terverifikasi.");
  }
  return {
    sub,
    email,
    name: (body?.name ?? "").trim().slice(0, 100) || email.split("@")[0],
    picture: (body?.picture ?? "").trim().slice(0, 500) || undefined,
    emailVerified: verified !== false && verified !== "false" && verified !== 0,
  };
}
