import { randomInt, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { loginLimited } from "@/lib/server/ratelimit";
import { sendPasswordResetEmail } from "@/lib/server/email";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const generic = { message: "Kalau email terdaftar, kode reset sudah dikirim." };

const codeHash = (code: string) => createHash("sha256").update(code).digest("hex");

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (loginLimited(`reset:${ip}`)) return NextResponse.json(generic);
  const body = (await req.json().catch(() => null)) as { email?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return NextResponse.json(generic);

  const user = await db.user.findUnique({ where: { email }, select: { email: true } });
  if (!user) return NextResponse.json(generic);

  const code = String(randomInt(100000, 1000000));
  await db.passwordReset.deleteMany({ where: { email } });
  await db.passwordReset.create({
    data: { email, codeHash: codeHash(code), expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
  });

  try {
    await sendPasswordResetEmail(email, code);
  } catch (error) {
    await db.passwordReset.deleteMany({ where: { email } });
    console.error("[password-reset] email failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Email reset belum bisa dikirim. Coba lagi nanti." }, { status: 503 });
  }
  return NextResponse.json(generic);
}
