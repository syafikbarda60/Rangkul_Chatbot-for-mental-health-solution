import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { hashPassword } from "@/lib/server/password";
import { loginLimited } from "@/lib/server/ratelimit";

const codeHash = (code: string) => createHash("sha256").update(code).digest();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (loginLimited(`reset-verify:${ip}`)) return NextResponse.json({ error: "Terlalu banyak percobaan, coba lagi nanti." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { email?: string; code?: string; password?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  const code = (body?.code ?? "").trim();
  const password = body?.password ?? "";
  if (!/^\d{6}$/.test(code) || password.length < 8) {
    return NextResponse.json({ error: "Kode harus 6 angka dan kata sandi minimal 8 karakter." }, { status: 400 });
  }

  const reset = await db.passwordReset.findFirst({ where: { email }, orderBy: { createdAt: "desc" } });
  if (!reset || reset.expiresAt < new Date() || reset.attempts >= 5) {
    return NextResponse.json({ error: "Kode salah atau sudah kedaluwarsa." }, { status: 400 });
  }
  const matches = timingSafeEqual(codeHash(code), Buffer.from(reset.codeHash, "hex"));
  if (!matches) {
    await db.passwordReset.update({ where: { id: reset.id }, data: { attempts: { increment: 1 } } });
    return NextResponse.json({ error: "Kode salah atau sudah kedaluwarsa." }, { status: 400 });
  }

  await db.$transaction([
    db.user.update({ where: { email }, data: { passwordHz: await hashPassword(password) } }),
    db.passwordReset.deleteMany({ where: { email } }),
  ]);
  return NextResponse.json({ ok: true });
}
