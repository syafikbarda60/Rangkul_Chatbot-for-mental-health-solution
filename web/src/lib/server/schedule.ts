// Deterministic study planning from the user's deadlines, available time and preferences.
export type OpenTask = {
  id: string;
  title: string;
  status: string;
  deadline: Date | string;
  priority?: string;
  difficulty?: string | null;
  estimateMinutes?: number | null;
  targetAt?: Date | string | null;
};
export type Taken = { start: Date | string; end: Date | string; taskId?: string | null };
type PlanBlock = { taskId: string; title: string; start: Date; end: Date; createdBy: "ai" };

const MINUTE = 60000;
const DAY = 86400000;
const WIB = 7 * 60 * MINUTE;
const STEP_MINUTES = 15;
const BREAK = 10 * MINUTE;
const PRIORITY_ORDER = ["tinggi", "sedang", "rendah"];

export function proposeTaskPlan(
  tasks: OpenTask[],
  taken: Taken[],
  now = new Date(),
  preferences: { dailyMinutes?: number; lighter?: boolean } = {},
) {
  const dailyMinutes = Math.min(preferences.dailyMinutes ?? 90, preferences.lighter ? 60 : 120);
  const sessionMinutes = preferences.lighter ? 30 : 45;
  const estimate = (task: OpenTask) => task.estimateMinutes ?? (task.difficulty === "berat" ? 120 : task.difficulty === "ringan" ? 30 : 60);
  const deadline = (task: OpenTask) => +new Date(task.deadline);
  const finishBy = (task: OpenTask) => {
    const target = task.targetAt ? +new Date(task.targetAt) : Infinity;
    return target > +now ? Math.min(deadline(task), target) : deadline(task);
  };
  const startBy = (task: OpenTask) => finishBy(task) - Math.max(0, Math.ceil(estimate(task) / dailyMinutes) - 1) * DAY;
  const open = tasks.filter((task) => task.status !== "done" && deadline(task) > +now)
    .sort((a, b) => startBy(a) - startBy(b) ||
      PRIORITY_ORDER.indexOf(a.priority ?? "sedang") - PRIORITY_ORDER.indexOf(b.priority ?? "sedang") ||
      estimate(b) - estimate(a));
  const startOfDay = Math.floor((+now + WIB) / DAY) * DAY - WIB;
  const busy = taken.map((slot) => ({ start: +new Date(slot.start), end: +new Date(slot.end), taskId: slot.taskId }));
  const blocks: PlanBlock[] = [];
  const targets: { taskId: string; title: string; at: string }[] = [];

  for (const task of open) {
    if (blocks.length >= 10) break;
    const due = finishBy(task);
    const assigned = busy.filter((slot) => slot.taskId === task.id && slot.start >= +now && slot.end <= due);
    let remaining = Math.ceil(estimate(task) - assigned.reduce((sum, slot) => sum + (slot.end - slot.start) / MINUTE, 0));
    if (remaining <= 0) continue;
    let endOfWork = Math.max(0, ...assigned.map((slot) => slot.end));
    const countBefore = blocks.length;

    for (let day = startOfDay; day < Math.min(due, startOfDay + 7 * DAY) && remaining > 0 && blocks.length < 10; day += DAY) {
      let used = busy.reduce((sum, slot) => slot.taskId
        ? sum + Math.max(0, Math.min(slot.end, day + DAY) - Math.max(slot.start, day)) / MINUTE : sum, 0);
      const until = Math.min(day + 22 * 60 * MINUTE, due);
      for (let start = day + 19 * 60 * MINUTE; start < until && remaining > 0 && used < dailyMinutes && blocks.length < 10; start += STEP_MINUTES * MINUTE) {
        if (start < +now + 30 * MINUTE) continue;
        const freeUntil = busy.reduce((end, slot) => {
          const gap = slot.taskId ? BREAK : 0;
          return slot.end + gap > start ? Math.min(end, slot.start - gap) : end;
        }, until);
        const duration = Math.floor(Math.min(remaining, sessionMinutes, dailyMinutes - used, (freeUntil - start) / MINUTE));
        if (duration < Math.min(STEP_MINUTES, remaining)) continue;
        const end = start + duration * MINUTE;
        blocks.push({ taskId: task.id, title: task.title, start: new Date(start), end: new Date(end), createdBy: "ai" });
        busy.push({ start, end, taskId: task.id });
        remaining -= duration;
        used += duration;
        endOfWork = Math.max(endOfWork, end);
      }
    }

    if (blocks.length > countBefore && remaining <= 0 && endOfWork < deadline(task)) {
      targets.push({ taskId: task.id, title: task.title, at: new Date(endOfWork).toISOString() });
    }
  }
  return { blocks, targets };
}

export function weekScore(tasks: OpenTask[], now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const open = tasks.filter((t) => t.status !== "done");
  const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return { date, tasks: open.filter((t) => dayKey(new Date(t.deadline)) === dayKey(date)) };
  });
  const overdue = open.filter((t) => new Date(t.deadline) < start);
  const upcoming = days.reduce((n, d) => n + d.tasks.length, 0);
  const pileUps = days.reduce((n, d) => n + Math.max(0, d.tasks.length - 1), 0);
  const score = upcoming + pileUps * 2 + overdue.length * 3;
  return { score, level: score >= 10 ? "berat" : score >= 5 ? "sedang" : "ringan", overdue: overdue.length };
}
