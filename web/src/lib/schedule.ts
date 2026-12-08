// Server port of mock-ai proposeBlocks + workload score — pure, DB-agnostic shapes.
type OpenTask = { id: string; title: string; status: string; deadline: Date | string };
type Taken = { start: Date | string; end: Date | string };

const SLOTS: [number, number][] = [[19, 0], [20, 45]];
const BLOCK_MS = 90 * 60e3;

export function proposeBlocks(tasks: OpenTask[], taken: Taken[], now = new Date()) {
  const open = tasks
    .filter((t) => t.status !== "done" && new Date(t.deadline) > now)
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
    .slice(0, 3);
  const overlaps = (s: number, list: Taken[]) =>
    list.some((b) => s < +new Date(b.end) && s + BLOCK_MS > +new Date(b.start));
  const out: { taskId: string | null; title: string; start: Date; end: Date; createdBy: "ai" }[] = [];
  for (const t of open) {
    const due = +new Date(t.deadline);
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    search: while (+day < due) {
      for (const [h, m] of SLOTS) {
        const s = new Date(day).setHours(h, m, 0, 0);
        if (s < +now + 30 * 60e3 || s + BLOCK_MS > due || overlaps(s, taken) || overlaps(s, out)) continue;
        out.push({ taskId: t.id, title: t.title, start: new Date(s), end: new Date(s + BLOCK_MS), createdBy: "ai" });
        break search;
      }
      day.setDate(day.getDate() + 1);
    }
  }
  return out;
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
