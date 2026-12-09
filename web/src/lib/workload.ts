// Weekly load score (PRD 5.4): open tasks in the next 7 days, same-day pile-ups, overdue tasks.
import type { ScheduleBlock, Task } from "./types";

export type LoadLevel = "ringan" | "sedang" | "berat";
export interface DayLoad { date: Date; tasks: Task[] }
export interface WeekLoad { score: number; level: LoadLevel; days: DayLoad[]; overdue: Task[]; busiest: DayLoad | null }

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

// ponytail: fixed thresholds tuned on demo data; make them per-user if real usage disagrees.
export const HEAVY_AT = 10;
const MEDIUM_AT = 5;

export function visibleScheduleBlocks(blocks: ScheduleBlock[], tasks: Pick<Task, "id" | "status">[], now = new Date()) {
  const completed = new Set(tasks.filter((task) => task.status === "done").map((task) => task.id));
  return blocks.filter((block) => !block.taskId || !completed.has(block.taskId) || +new Date(block.end) <= +now);
}

export function weekLoad(tasks: Task[], today = new Date()): WeekLoad {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const open = tasks.filter((t) => t.status !== "done");
  const days: DayLoad[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return { date, tasks: open.filter((t) => dayKey(new Date(t.deadline)) === dayKey(date)) };
  });
  const overdue = open.filter((t) => new Date(t.deadline) < start);

  const upcoming = days.reduce((n, d) => n + d.tasks.length, 0);
  const pileUps = days.reduce((n, d) => n + Math.max(0, d.tasks.length - 1), 0);
  const highs = days.reduce((n, d) => n + d.tasks.filter((t) => t.priority === "tinggi").length, 0);
  const score = upcoming + pileUps * 2 + overdue.length * 3 + highs;

  const busiest = days.reduce<DayLoad | null>((b, d) => (d.tasks.length > (b?.tasks.length ?? 0) ? d : b), null);
  const level: LoadLevel = score >= HEAVY_AT ? "berat" : score >= MEDIUM_AT ? "sedang" : "ringan";
  return { score, level, days, overdue, busiest };
}
