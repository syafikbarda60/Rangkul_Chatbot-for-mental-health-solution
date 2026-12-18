"use client";
// The signed-in account's data as the database holds it. It loads from the API once a page needs it, and every
// change a page makes with act() is compared with what was there before and sent back: POST for new rows,
// PATCH for changed ones, DELETE for removed ones. Chat history stays server-side (Curhat reads it itself).
// Nothing is kept in localStorage, and there is no demo data: no account, no data.
import { useMemo, useSyncExternalStore } from "react";
import { api, ApiError } from "./api";
import type { Assessment, ChatSession, Course, Journal, ScheduleBlock, Task, User } from "./types";
import { visibleScheduleBlocks } from "./workload";

export interface State {
  user: User | null;
  tasks: Task[];
  blocks: ScheduleBlock[];
  journals: Journal[];
  sessions: ChatSession[];
  courses: Course[];
  assessments: Assessment[];
  readNotifs: string[];
  /** Penjadwalan otomatis: Rangkul places study blocks for open tasks without asking each time. */
  autoPlan: boolean;
  /** Set when a message reads as self-harm: the chatbot pauses until then (see lib/safety). */
  chatLockUntil: string | null;
  lastCrisisAt: string | null;
  /** Shown by AppShell when a change could not be saved; the data is then reloaded from the server. */
  syncError: string | null;
}

const EMPTY: State = { user: null, tasks: [], blocks: [], journals: [], sessions: [], courses: [], assessments: [], readNotifs: [], autoPlan: false, chatLockUntil: null, lastCrisisAt: null, syncError: null };
let state: State = EMPTY;
/** idle: not asked yet · loading · ready: the account's data is here · out: no session */
let phase: "idle" | "loading" | "ready" | "out" = "idle";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// ── the API's rows, as the pages know them ─────────────────────────────
type Row = Record<string, unknown>;
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : undefined);
const toUser = (u: Row): User => ({ id: u.id as string, name: u.name as string, email: u.email as string, campus: (u.campus as string) || undefined,
  status: (u.status as User["status"]) || undefined, consentAt: iso(u.consentAt) ?? new Date().toISOString() });
const toTask = (t: Row): Task => ({ id: t.id as string, courseId: (t.courseId as string) ?? null, title: t.title as string, description: (t.description as string) || undefined,
  status: t.status as Task["status"], priority: t.priority as Task["priority"], deadline: iso(t.deadline)!, targetAt: iso(t.targetAt),
  difficulty: (t.difficulty as Task["difficulty"]) || undefined, estimateMinutes: (t.estimateMinutes as number) || undefined,
  source: t.source === "ai" ? "ai" : "manual", createdAt: iso(t.createdAt)! });
const toBlock = (b: Row): ScheduleBlock => ({ id: b.id as string, taskId: (b.taskId as string) ?? null, title: b.title as string,
  start: iso(b.startAt)!, end: iso(b.endAt)!, createdBy: b.createdBy === "ai" ? "ai" : "user", auto: !!b.auto });
const toJournal = (j: Row): Journal => ({ id: j.id as string, content: (j.content as string) ?? "", mood: j.mood as Journal["mood"], createdAt: iso(j.createdAt)! });
const toAssessment = (a: Row): Assessment => ({ id: a.id as string, code: a.code as Assessment["code"], score: a.score as number, level: a.level as string, createdAt: iso(a.createdAt)! });
const toCourse = (c: Row): Course => ({ id: c.id as string, name: c.name as string, color: c.color as string });

/** Loads the account. A 401 means no session: the state empties and AppShell sends the visitor to /masuk. */
export async function hydrate() {
  if (phase === "loading") return;
  phase = "loading";
  try {
    const [me, t, b, c, j, a] = await Promise.all([
      api<{ user: Row; autoPlan: boolean; readNotifs: string[]; lastCrisisAt: string | null }>("/me"),
      api<{ tasks: Row[] }>("/tasks"), api<{ blocks: Row[] }>("/blocks"), api<{ courses: Row[] }>("/courses"),
      api<{ journals: Row[] }>("/journals"), api<{ assessments: Row[] }>("/assessments"),
    ]);
    state = {
      ...EMPTY, sessions: state.user?.id === me.user.id ? state.sessions : [], chatLockUntil: state.user?.id === me.user.id ? state.chatLockUntil : null,
      user: toUser(me.user), autoPlan: me.autoPlan, readNotifs: me.readNotifs, lastCrisisAt: iso(me.lastCrisisAt) ?? null,
      tasks: t.tasks.map(toTask), blocks: b.blocks.map(toBlock), courses: c.courses.map(toCourse),
      journals: j.journals.map(toJournal), assessments: a.assessments.map(toAssessment),
    };
    phase = "ready";
  } catch (e) {
    phase = e instanceof ApiError && (e.status === 401 || e.status === 403) ? "out" : "ready";
    state = { ...EMPTY, syncError: phase === "out" ? null : (e as Error).message };
  }
  emit();
}

// ── act(): change the state, then send the difference ──────────────────
type Op = [method: string, path: string, body?: unknown];
const byId = <T extends { id: string }>(xs: T[]) => new Map(xs.map((x) => [x.id, x]));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const taskBody = (t: Task) => ({ title: t.title, description: t.description ?? "", status: t.status, priority: t.priority, deadline: t.deadline,
  courseId: t.courseId, targetAt: t.targetAt ?? null, difficulty: t.difficulty ?? null, estimateMinutes: t.estimateMinutes ?? null });
const blockBody = (b: ScheduleBlock) => ({ title: b.title, start: b.start, end: b.end, taskId: b.taskId });
const journalBody = (j: Journal) => ({ content: j.content, mood: j.mood });
const courseBody = (c: Course) => ({ name: c.name, color: c.color });
const changed = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(b).filter(([k, v]) => !same(a[k], v)));

/** What to send for a change, parents before children: a task's course exists before the task, a block's task before the block. */
export function diff(a: State, b: State): Op[] {
  const ops: Op[] = [];
  function rows<T extends { id: string }>(path: string, before: T[], after: T[], body: (x: T) => Record<string, unknown>, create: (x: T) => unknown, patch = true) {
    const old = byId(before);
    for (const x of after) {
      const prev = old.get(x.id);
      if (!prev) ops.push(["POST", path, create(x)]);
      else if (patch) {
        const delta = changed(body(prev), body(x));
        if (Object.keys(delta).length) ops.push(["PATCH", `${path}/${x.id}`, delta]);
      }
    }
  }
  rows("/courses", a.courses, b.courses, courseBody, (c) => ({ id: c.id, ...courseBody(c) }));
  rows("/tasks", a.tasks, b.tasks, taskBody, (t) => ({ id: t.id, source: t.source, ...taskBody(t) }));
  rows("/blocks", a.blocks, b.blocks, blockBody, (x) => ({ id: x.id, createdBy: x.createdBy, auto: !!x.auto, ...blockBody(x) }));
  rows("/journals", a.journals, b.journals, journalBody, (j) => ({ id: j.id, ...journalBody(j) }));
  rows("/assessments", a.assessments, b.assessments, () => ({}), (x) => ({ id: x.id, code: x.code, score: x.score, level: x.level }), false);

  const me = changed(
    { name: a.user?.name, campus: a.user?.campus ?? null, status: a.user?.status ?? null, autoPlan: a.autoPlan, readNotifs: a.readNotifs },
    { name: b.user?.name, campus: b.user?.campus ?? null, status: b.user?.status ?? null, autoPlan: b.autoPlan, readNotifs: b.readNotifs },
  );
  if (Object.keys(me).length && b.user) ops.push(["PATCH", "/me", me]);

  // Children go before their parents here, so nothing is left pointing at a deleted row.
  const gone = <T extends { id: string }>(path: string, before: T[], after: T[]) => {
    const now = byId(after);
    for (const x of before) if (!now.has(x.id)) ops.push(["DELETE", `${path}/${x.id}`]);
  };
  gone("/blocks", a.blocks, b.blocks);
  gone("/journals", a.journals, b.journals);
  gone("/tasks", a.tasks, b.tasks);
  gone("/courses", a.courses, b.courses);
  return ops;
}

let queue: Promise<unknown> = Promise.resolve();
let failed = false;
function send(ops: Op[]) {
  if (!ops.length) return;
  queue = queue.then(async () => {
    if (failed) return; // a reload from the server is on its way; it already has the truth
    try {
      for (const [method, path, body] of ops) await api(path, method, body);
    } catch (e) {
      failed = true;
      state = { ...state, syncError: (e as Error).message || "Perubahan belum tersimpan." };
      emit();
      phase = "idle";
      await hydrate();
      state = { ...state, syncError: (e as Error).message || "Perubahan belum tersimpan." };
      failed = false;
      emit();
    }
  });
}

/** Change the state as a draft. With an account, the change is saved to the server in the background. */
export function act(fn: (draft: State) => void) {
  const before = state;
  const next = structuredClone(before);
  fn(next);
  state = next;
  emit();
  if (phase === "ready" && next.user?.id && before.user?.id === next.user.id) send(diff(before, next));
}

/** Waits until every change so far has reached the server (before signing out, say). */
export const saved = () => queue;

export const dismissSyncError = () => { state = { ...state, syncError: null }; emit(); };

/** After masuk/daftar/Google: show the account at once, then load its data. */
export function startAccount(user: User & { id: string }) {
  state = { ...EMPTY, user };
  phase = "idle";
  emit();
  void hydrate();
}

/** After keluar or hapus akun. */
export function endAccount() {
  state = EMPTY;
  phase = "out";
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  if (phase === "idle") void hydrate();
  return () => { listeners.delete(l); };
};

/** `ready` is false until the account's data has loaded (and during server render); render a quiet placeholder then. */
export function useRangkul(): State & { ready: boolean; signedOut: boolean } {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => phase === "ready" || phase === "out", () => false);
  const blocks = useMemo(() => visibleScheduleBlocks(s.blocks, s.tasks), [s.blocks, s.tasks]);
  return { ...s, blocks, ready, signedOut: ready && !s.user };
}

export const uid = () => crypto.randomUUID();
