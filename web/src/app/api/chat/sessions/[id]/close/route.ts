import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { encryptText } from "@/lib/server/crypto";

// PRD 5.3: close via button or auto after 2h idle (cron or on-open check).
// Summary is stub until Kimi wired; shape matches frontend summarize().
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const session = await db.chatSession.findFirst({
      where: { id, userId: user.id }, include: { messages: { orderBy: { createdAt: "asc" }, take: 50 } },
    });
    if (!session) return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    // Decrypt not needed for stub; count user turns for summary shape.
    void session.messages;
    const closed = await db.chatSession.update({
      where: { id }, data: { status: "closed", closedAt: new Date(), summaryEnc: encryptText("Ringkasan otomatis (stub).") },
    });
    return NextResponse.json({ session: closed });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
