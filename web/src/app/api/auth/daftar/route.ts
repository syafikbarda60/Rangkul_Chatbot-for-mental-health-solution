import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/lib/server/db";
import { hashPassword } from "@/lib/server/password";
import { SESSION_COOKIE, signSession } from "@/lib/server/session";
import { registerLimited } from "@/lib/server/ratelimit";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (registerLimited(ip)) {
    return NextResponse.json({ error: "Terlalu banyak pendaftaran, coba lagi nanti." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as {
    name?: string; email?: string; campus?: string; password?: string; consent?: boolean; status?: string;
  } | null;
  const name = (body?.name ?? "").trim().slice(0, 100);
  const email = (body?.email ?? "").trim().toLowerCase();
  const campus = (body?.campus ?? "").trim().slice(0, 120) || null;
  const password = body?.password ?? "";

  if (!name) return NextResponse.json({ error: "Nama diperlukan." }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ error: "Email tidak valid." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Kata sandi minimal 8 karakter." }, { status: 400 });
  if (body?.consent !== true) return NextResponse.json({ error: "Persetujuan data diperlukan." }, { status: 403 });

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: "Email sudah terdaftar, silakan masuk." }, { status: 409 });

  const user = await db.user.create({
    data: { name, email, campus, passwordHz: await hashPassword(password), consentAt: new Date(),
      status: ["pelajar", "mahasiswa", "umum"].includes(body?.status ?? "") ? body!.status : null },
    select: { id: true, name: true, email: true, campus: true, status: true, consentAt: true },
  });

  const res = NextResponse.json({ user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, signSession(user.id), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 24 * 3600, secure: process.env.NODE_ENV === "production",
  });
  return res;
}
