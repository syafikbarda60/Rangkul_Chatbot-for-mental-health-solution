import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/server/requireUser";
import { db } from "@/lib/server/db";
import { SESSION_COOKIE } from "@/lib/server/session";

const profile = async (user: Awaited<ReturnType<typeof requireUser>>) => {
  // The newest crisis log drives the gentle check-in a day later (notifications).
  const crisis = await db.crisisLog.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
  return {
    user: { id: user.id, name: user.name, email: user.email, campus: user.campus, status: user.status, consentAt: user.consentAt },
    autoPlan: user.autoPlan,
    readNotifs: Array.isArray(user.readNotifs) ? user.readNotifs : [],
    lastCrisisAt: crisis?.createdAt ?? null,
  };
};

export async function GET() {
  try {
    return NextResponse.json(await profile(await requireUser()));
  } catch (e) {
    const status = (e as { status?: number }).status ?? 401;
    return NextResponse.json({ error: (e as Error).message }, { status });
  }
}

/** Profile fields and settings: name, campus, status, Atur otomatis, and which notifications were read. */
export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as {
      name?: string; campus?: string | null; status?: string | null; autoPlan?: boolean; readNotifs?: unknown;
    } | null;
    const data: Prisma.UserUpdateInput = {};
    if (body?.name !== undefined) {
      const name = body.name.trim().slice(0, 100);
      if (!name) return NextResponse.json({ error: "Nama tidak boleh kosong." }, { status: 400 });
      data.name = name;
    }
    if (body?.campus !== undefined) data.campus = (body.campus ?? "").trim().slice(0, 120) || null;
    if (body?.status !== undefined) data.status = ["pelajar", "mahasiswa", "umum"].includes(body.status ?? "") ? body.status : null;
    if (typeof body?.autoPlan === "boolean") data.autoPlan = body.autoPlan;
    if (Array.isArray(body?.readNotifs)) data.readNotifs = body.readNotifs.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 120)).slice(-300);
    return NextResponse.json(await profile(await db.user.update({ where: { id: user.id }, data })));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    await db.user.delete({ where: { id: user.id } });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
    return response;
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 500 });
  }
}
