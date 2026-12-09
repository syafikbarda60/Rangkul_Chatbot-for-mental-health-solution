import { db } from "./db";

export const MAX_COURSES = 30;
export const MAX_COURSE_NAME = 60;
const PALETTE = ["#3346d3", "#1f6e4c", "#b0548a", "#c77a12", "#0f7b8a", "#7b4fd0", "#a2452f"];

// Server port of TaskForm courseIdFor(): empty -> null, reuse case-insensitive,
// cap 30/user, race-safe via UNIQUE(userId,name) retry.
export async function resolveCourseId(userId: string, rawName: string): Promise<string | null> {
  const clean = rawName.trim().replace(/\s+/g, " ").slice(0, MAX_COURSE_NAME);
  if (!clean) return null;
  const found = await db.course.findFirst({ where: { userId, name: clean } });
  if (found) return found.id;
  const count = await db.course.count({ where: { userId } });
  if (count >= MAX_COURSES) return null;
  const colorCount = count;
  try {
    const created = await db.course.create({
      data: { userId, name: clean, color: PALETTE[colorCount % PALETTE.length] },
    });
    return created.id;
  } catch {
    // Race: another request created it first (UNIQUE). Re-lookup.
    const retry = await db.course.findFirst({ where: { userId, name: clean } });
    return retry?.id ?? null;
  }
}
