"use client";

import { api } from "./api";
import type { Booking, ChatCard, Course, ScheduleBlock, Task } from "./types";

type AutoPlanInput = {
  userId: string;
  tasks: Task[];
  blocks: ScheduleBlock[];
  bookings: Booking[];
  courses: Course[];
  dailyMinutes?: number;
};

type ChatReply = {
  reply: string;
  messages?: { card?: ChatCard }[];
};

const openTasks = (tasks: Task[]) => tasks
  .filter((task) => task.status !== "done")
  .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
  .slice(0, 100);

function validSchedule(card: Extract<ChatCard, { type: "schedule" }>, tasks: Task[], blocks: ScheduleBlock[], bookings: Booking[]) {
  const now = Date.now();
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const taken = [...blocks, ...bookings].map((slot) => ({ start: +new Date(slot.start), end: +new Date(slot.end) }));
  const planned: { taskId: string; title: string; start: string; end: string; createdBy: "ai" }[] = [];
  for (const block of card.blocks.slice(0, 10)) {
    if (!block.taskId) continue;
    const task = taskById.get(block.taskId);
    const start = +new Date(block.start);
    const end = +new Date(block.end);
    const overlaps = [...taken, ...planned.map((item) => ({ start: +new Date(item.start), end: +new Date(item.end) }))]
      .some((slot) => start < slot.end && end > slot.start);
    if (!task || task.status === "done" || !Number.isFinite(start) || !Number.isFinite(end) ||
      start <= now || end <= start || end > +new Date(task.deadline) || overlaps) continue;
    planned.push({ taskId: task.id, title: task.title, start: new Date(start).toISOString(), end: new Date(end).toISOString(), createdBy: "ai" });
  }
  return planned;
}

export async function requestAutoPlan(input: AutoPlanInput) {
  const tasks = openTasks(input.tasks);
  if (!tasks.length) throw new Error("Belum ada tugas terbuka yang bisa diatur.");
  const { session } = await api<{ session: { id: string } }>("/chat/sessions", "POST", {});
  const agenda = [...input.blocks, ...input.bookings]
    .filter((slot) => +new Date(slot.end) > Date.now())
    .slice(0, 200)
    .map((slot) => ({ start: slot.start, end: slot.end, taskId: "taskId" in slot ? slot.taskId : null }));
  const result = await api<ChatReply>("/chat/sessions/" + session.id + "/messages", "POST", {
    text: "Tolong atur otomatis waktu belajarku berdasarkan beban tugas, deadline, dan agenda yang sudah ada. Buat usulan blok belajar yang realistis.",
    context: {
      accountId: input.userId,
      tasks: tasks.map(({ id, title, status, priority, deadline, targetAt, difficulty, estimateMinutes }) =>
        ({ id, title, status, priority, deadline, targetAt, difficulty, estimateMinutes })),
      blocks: agenda,
      courses: input.courses.map((course) => course.name),
      dailyMinutes: input.dailyMinutes ?? 90,
    },
  });
  const card = result.messages?.findLast((message) => message.card?.type === "schedule")?.card;
  if (!card || card.type !== "schedule") throw new Error(result.reply || "AI belum menghasilkan usulan jadwal.");
  const blocks = validSchedule(card, input.tasks, input.blocks, input.bookings);
  if (!blocks.length) throw new Error("Belum ada slot belajar baru yang aman sebelum deadline.");
  return { blocks, targets: card.targets ?? [], reply: result.reply };
}
