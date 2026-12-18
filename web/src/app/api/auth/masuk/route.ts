import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/lib/server/db";
import { verifyPassword } from "@/lib/server/password";
import { SESSION_COOKIE, signSession } from "@/lib/server/session";
import { loginLimited } from "@/lib/server/ratelimit";

export async function POST(req: Request) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (loginLimited(ip)) {
    return NextResponse.json({ error: "Terlalu banyak percobaan, coba lagi 10 menit." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  const password = body?.password ?? "";
  if (!email || password.length < 8) {
    return NextResponse.json({ error: "Email dan kata sandi (min 8) diperlukan." }, { status: 400 });
  }

  const user = await db.user.findUnique({ where: { email } });
  if (user && !user.passwordHz) {
    return NextResponse.json({ error: "Akun ini memakai Login Google, silakan lanjutkan dengan Google." }, { status: 401 });
  }
  if (!user || !user.passwordHz || !(await verifyPassword(password, user.passwordHz))) {
    return NextResponse.json({ error: "Email atau kata sandi salah." }, { status: 401 });
  }
  if (!user.consentAt) {
    return NextResponse.json({ error: "Persetujuan data diperlukan." }, { status: 403 });
  }

  const res = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, campus: user.campus, status: user.status, consentAt: user.consentAt },
  });
  res.cookies.set(SESSION_COOKIE, signSession(user.id), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 24 * 3600, secure: process.env.NODE_ENV === "production",
  });
  return res;
}
