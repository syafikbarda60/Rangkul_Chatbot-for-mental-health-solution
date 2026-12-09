// Minimal JWT session (HS256) with jti + 24h expiry — same idea as Sajiwa auth.py.
// Pure functions (no DB) so unit tests stay dependency-free. DB lookup happens in requireUser().
import { createHmac, randomUUID } from "node:crypto";

const EXPIRES_IN = 24 * 3600;

function secret(): string {
  const s = process.env.AUTH_SECRET ?? "";
  if (s.length < 32) throw new Error("AUTH_SECRET minimal 32 karakter (openssl rand -base64 32)");
  return s;
}

const b64url = (b: Buffer | string) =>
  Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) =>
  Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");

export function signSession(userId: string): string {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    sub: userId,
    jti: randomUUID(),
    exp: Math.floor(Date.now() / 1000) + EXPIRES_IN,
  }));
  const sig = b64url(createHmac("sha256", secret()).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}

export function verifySession(token: string): { userId: string; jti: string } | null {
  const [h, p, s] = token.split(".");
  if (!h || !p || !s) return null;
  const expect = b64url(createHmac("sha256", secret()).update(`${h}.${p}`).digest());
  if (s !== expect) return null;
  try {
    const body = JSON.parse(unb64url(p).toString("utf8")) as { sub?: string; jti?: string; exp?: number };
    if (!body.sub || !body.jti || !body.exp || body.exp < Date.now() / 1000) return null;
    return { userId: body.sub, jti: body.jti };
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = "rangkul_session";
export const sessionCookie = (token: string) =>
  `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${EXPIRES_IN}; Secure`;
