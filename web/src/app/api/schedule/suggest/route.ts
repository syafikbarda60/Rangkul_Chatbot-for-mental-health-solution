import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { proposeTaskPlan } from "@/lib/server/schedule";

export async function GET() {
  try {
    const user = await requireUser();
    const [tasks, blocks] = await Promise.all([
      db.task.findMany({ where: { userId: user.id, status: { not: "done" } } }),
      db.scheduleBlock.findMany({ where: { userId: user.id } }),
    ]);
    const { blocks: suggestions } = proposeTaskPlan(
      tasks,
      blocks.map((b) => ({ taskId: b.taskId, start: b.startAt, end: b.endAt })),
    );
    return NextResponse.json({ suggestions });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}
