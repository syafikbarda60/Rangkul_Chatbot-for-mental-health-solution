"use client";
// Browser task/calendar state and server-backed chat displayed in memory.
import { useMemo, useSyncExternalStore } from "react";
import { seed, seedSlots } from "./data";
import type { Assessment, Booking, ChatSession, Course, Journal, ScheduleBlock, Slot, Task, User } from "./types";
import { visibleScheduleBlocks } from "./workload";

export interface State {
  user: User | null;
  tasks: Task[];
  blocks: ScheduleBlock[];
  journals: Journal[];
  sessions: ChatSession[];
  bookings: Booking[];
  courses: Course[];
  slots: Slot[];
  assessments: Assessment[];
  readNotifs: string[];
  /** Penjadwalan otomatis: Rangkul places study blocks for open tasks without asking each time. */
  autoPlan: boolean;
  /** Set when a message reads as self-harm: the chatbot pauses until then (see lib/safety). */
  chatLockUntil: string | null;
  lastCrisisAt: string | null;
}

const KEY = "rangkul:v1";
const ACCOUNT = "rangkul:active-account";
const EMPTY: State = { user: null, tasks: [], blocks: [], journals: [], sessions: [], bookings: [], courses: [], slots: [], assessments: [], readNotifs: [], autoPlan: false, chatLockUntil: null, lastCrisisAt: null };
let state: State | null = null;
let loadedKey = KEY;
const listeners = new Set<() => void>();

function storageKey() {
  const account = localStorage.getItem(ACCOUNT);
  return account ? `${KEY}:${account}` : KEY;
}

function load(): State {
  try {
    const key = storageKey();
    if (state && loadedKey === key) return state;
    loadedKey = key;
    const raw = localStorage.getItem(key);
    // A signed-in account starts empty (only the counsellors' open slots); the demo data is for the signed-out preview.
    state = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<State>) } : key === KEY ? { ...EMPTY, ...seed() } : { ...EMPTY, slots: seedSlots() };
  } catch {
    state = { ...EMPTY, ...seed() };
  }
  return state;
}

export function act(fn: (draft: State) => void) {
  const next = structuredClone(load());
  fn(next);
  state = next;
  // Chat content from the backend stays in memory on the client.
  localStorage.setItem(storageKey(), JSON.stringify(next.user?.id ? { ...next, sessions: [] } : next));
  listeners.forEach((l) => l());
}

/** Wipe everything and start from fresh demo data (used by "hapus akun"). */
export function resetAll() {
  localStorage.removeItem(storageKey());
  localStorage.removeItem(ACCOUNT);
  loadedKey = KEY;
  state = { ...EMPTY, ...seed() };
  listeners.forEach((l) => l());
}

export function startAccount(user: User & { id: string }) {
  let legacy: Partial<State> | null = null;
  if (!localStorage.getItem(`${KEY}:${user.id}`)) {
    try { legacy = JSON.parse(localStorage.getItem(KEY) ?? "null"); }
    catch { /* Older browser data is optional. */ }
  }
  localStorage.setItem(ACCOUNT, user.id);
  state = null;
  act((s) => {
    // The API does not keep `status` yet: hold on to the one this browser already knows.
    s.user = { ...user, campus: user.campus ?? undefined, status: user.status ?? s.user?.status };
    s.sessions = [];
    if (legacy?.user?.email === user.email) {
      s.tasks = legacy.tasks ?? s.tasks;
      s.blocks = legacy.blocks ?? s.blocks;
      s.courses = legacy.courses ?? s.courses;
    }
  });
}

export function endAccount() {
  if (localStorage.getItem(ACCOUNT)) {
    localStorage.removeItem(ACCOUNT);
    loadedKey = KEY;
    state = { ...EMPTY, ...seed() };
    listeners.forEach((l) => l());
  } else {
    act((s) => { s.user = null; });
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const changed = (event: StorageEvent) => { if (event.key === ACCOUNT) l(); };
  window.addEventListener("storage", changed);
  return () => { listeners.delete(l); window.removeEventListener("storage", changed); };
};

/** `ready` is false during server render and hydration; render a quiet placeholder then. */
export function useRangkul(): State & { ready: boolean } {
  const s = useSyncExternalStore(subscribe, load, () => EMPTY);
  const blocks = useMemo(() => visibleScheduleBlocks(s.blocks, s.tasks), [s.blocks, s.tasks]);
  return { ...s, blocks, ready: s !== EMPTY };
}

export const uid = () => crypto.randomUUID();
