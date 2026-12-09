import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { LOCK_MS } from "@/lib/server/crisis";
import { decryptText } from "@/lib/server/crypto";

const RESUME_MS = 2 * 3600e3;

async function closeIdle(userId: string) {
  const cutoff = new Date(Date.now() - RESUME_MS);
  await db.chatSession.updateMany({
    where: { userId, status: "open", lastMessageAt: { lte: cutoff } },
    data: { status: "closed", closedAt: new Date() },
  });
  return cutoff;
}

// PRD 5.3: reuse open session if last message <2h, else create new.
export async function GET() {
  try {
    const user = await requireUser();
    await closeIdle(user.id);
    const [sessions, crisis] = await Promise.all([
      db.chatSession.findMany({
        where: { userId: user.id }, orderBy: { lastMessageAt: "desc" }, take: 30,
        include: { _count: { select: { messages: true } } },
      }),
      db.crisisLog.findFirst({ where: { userId: user.id, createdAt: { gt: new Date(Date.now() - LOCK_MS) } },
        orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    ]);
    return NextResponse.json({
      sessions: sessions.map(({ summaryEnc, ...session }) => ({ ...session, summary: summaryEnc ? decryptText(summaryEnc) : undefined })),
      lockedUntil: crisis ? new Date(+crisis.createdAt + LOCK_MS) : null,
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { title?: string } | null;
    const cutoff = await closeIdle(user.id);
    const reusable = await db.chatSession.findFirst({
      where: { userId: user.id, status: "open", lastMessageAt: { gt: cutoff } },
      orderBy: { lastMessageAt: "desc" },
    });
    if (reusable) return NextResponse.json({ session: reusable, reused: true });
    const session = await db.chatSession.create({
      data: { userId: user.id, title: typeof body?.title === "string" ? body.title.slice(0, 120) : "Percakapan baru" },
    });
    return NextResponse.json({ session, reused: false }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    await db.$transaction([
      db.crisisLog.deleteMany({ where: { userId: user.id } }),
      db.chatSession.deleteMany({ where: { userId: user.id } }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 500 });
  }
}
