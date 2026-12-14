import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { DEFAULT_TZ, slimeForStreak } from "@/lib/streak";
import { getStreakStatus } from "@/lib/server/streak-query";

// POST /api/streak/restore?tz=Asia/Jakarta — revive an ended streak within 48h.
// Monthly-capped (2/month); one restore per ended streak; gentle, never shaming.
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const tz = new URL(req.url).searchParams.get("tz") || DEFAULT_TZ;
    const { status } = await getStreakStatus(user.id, tz);

    if (status.state !== "ended") {
      return NextResponse.json({ error: "Streak masih berjalan, belum perlu dipulihkan." }, { status: 409 });
    }
    if (!status.restoreDeadline || Date.now() >= +new Date(status.restoreDeadline)) {
      return NextResponse.json({ error: "Waktu pemulihan habis." }, { status: 400 });
    }
    if (status.endedAt) {
      const already = await db.streakRestore.findFirst({
        where: { userId: user.id, createdAt: { gte: new Date(status.endedAt) } },
      });
      if (already) {
        return NextResponse.json({ error: "Streak ini sudah dipulihkan." }, { status: 409 });
      }
    }
    if (status.restoresLeft <= 0) {
      return NextResponse.json({ error: "Jatah pulihkan bulan ini habis." }, { status: 403 });
    }

    await db.streakRestore.create({ data: { userId: user.id } });
    const count = status.lastStreak;
    return NextResponse.json({
      streak: {
        ...status,
        state: "at-risk",
        count,
        todayWritten: false,
        restoreEligible: false,
        restoresUsedThisMonth: status.restoresUsedThisMonth + 1,
        restoresLeft: status.restoresLeft - 1,
        restored: true,
        slime: slimeForStreak(count, "at-risk"),
      },
    }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}
