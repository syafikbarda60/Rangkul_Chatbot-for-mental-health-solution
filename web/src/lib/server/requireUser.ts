import { cookies } from "next/headers";
import { db } from "./db";
import { SESSION_COOKIE, verifySession } from "./session";

// Single choke point for isolation + consent (PRD 7).
// Every route handler calls this, then filters with `where: { userId: user.id }`.
// Sajiwa parity: role resolved from DB per request, never from token; deleted user => 401.
export async function requireUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  const sess = verifySession(token);
  if (!sess) throw Object.assign(new Error("Sesi habis, silakan masuk lagi."), { status: 401 });
  const user = await db.user.findUnique({ where: { id: sess.userId } });
  if (!user) throw Object.assign(new Error("Akun tidak ada, silakan masuk lagi."), { status: 401 });
  if (!user.consentAt) throw Object.assign(new Error("Persetujuan data diperlukan."), { status: 403 });
  return user;
}
