// Server-only streak reads (imports db): shared by /api/streak and /api/notifications.
// Pure day math stays in lib/streak.ts so unit tests never touch the database.
import { db } from "./db";
import { buildStreakStatus, DEFAULT_TZ, type StreakStatus } from "../streak";

export async function getStreakStatus(userId: string, tz = DEFAULT_TZ): Promise<{ status: StreakStatus; tz: string }> {
  const [journals, restores] = await Promise.all([
    db.journal.findMany({
      where: { userId, createdAt: { gte: new Date(Date.now() - 400 * 864e5) } },
      select: { createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    db.streakRestore.findMany({
      where: { userId, createdAt: { gte: new Date(Date.now() - 40 * 864e5) } },
      select: { createdAt: true },
    }),
  ]);
  return {
    status: buildStreakStatus({
      journalAts: journals.map((j) => j.createdAt),
      restoreAts: restores.map((r) => r.createdAt),
      tz,
    }),
    tz,
  };
}
