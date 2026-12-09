import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [, deleted] = await db.$transaction([
      db.crisisLog.deleteMany({ where: { userId: user.id, sessionId: id } }),
      db.chatSession.deleteMany({ where: { userId: user.id, id } }),
    ]);
    if (!deleted.count) return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 500 });
  }
}
