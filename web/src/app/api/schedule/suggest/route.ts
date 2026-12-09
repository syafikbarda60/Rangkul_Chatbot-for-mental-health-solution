import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { proposeBlocks } from "@/lib/server/schedule";

export async function GET() {
  try {
    const user = await requireUser();
    const [tasks, blocks] = await Promise.all([
      db.task.findMany({ where: { userId: user.id, status: { not: "done" } } }),
      db.scheduleBlock.findMany({ where: { userId: user.id } }),
    ]);
    const suggestions = proposeBlocks(
      tasks.map((t) => ({ id: t.id, title: t.title, status: t.status, deadline: t.deadline })),
      blocks.map((b) => ({ start: b.startAt, end: b.endAt })),
    );
    return NextResponse.json({ suggestions });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}
