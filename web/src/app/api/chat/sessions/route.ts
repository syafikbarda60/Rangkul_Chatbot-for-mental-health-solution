import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";

// PRD 5.3: reuse open session if last message <2h, else create new.
export async function GET() {
  try {
    const user = await requireUser();
    const sessions = await db.chatSession.findMany({
      where: { userId: user.id }, orderBy: { lastMessageAt: "desc" }, take: 30,
      include: { _count: { select: { messages: true } } },
    });
    return NextResponse.json({ sessions });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { title?: string } | null;
    const cutoff = new Date(Date.now() - 2 * 3600e3);
    const reusable = await db.chatSession.findFirst({
      where: { userId: user.id, status: "open", lastMessageAt: { gt: cutoff } },
      orderBy: { lastMessageAt: "desc" },
    });
    if (reusable) return NextResponse.json({ session: reusable, reused: true });
    const session = await db.chatSession.create({
      data: { userId: user.id, title: (body?.title ?? "Percakapan baru").slice(0, 120) },
    });
    return NextResponse.json({ session, reused: false }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
