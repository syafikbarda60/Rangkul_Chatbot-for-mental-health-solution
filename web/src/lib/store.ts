"use client";
// Client-side store persisted to localStorage: the frontend runs end to end before the backend exists.
// ponytail: whole-state snapshot per change; swap each `act` call for a route handler when the API lands.
import { useSyncExternalStore } from "react";
import { seed } from "./data";
import type { Assessment, Booking, ChatSession, Course, Journal, ScheduleBlock, Slot, Task, User } from "./types";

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
const EMPTY: State = { user: null, tasks: [], blocks: [], journals: [], sessions: [], bookings: [], courses: [], slots: [], assessments: [], readNotifs: [], autoPlan: false, chatLockUntil: null, lastCrisisAt: null };
let state: State | null = null;
const listeners = new Set<() => void>();

function load(): State {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<State>) } : { ...EMPTY, ...seed() };
  } catch {
    state = { ...EMPTY, ...seed() };
  }
  return state;
}

export function act(fn: (draft: State) => void) {
  const next = structuredClone(load());
  fn(next);
  state = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

/** Wipe everything and start from fresh demo data (used by "hapus akun"). */
export function resetAll() {
  localStorage.removeItem(KEY);
  state = null;
  load();
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** `ready` is false during server render and hydration; render a quiet placeholder then. */
export function useRangkul(): State & { ready: boolean } {
  const s = useSyncExternalStore(subscribe, load, () => EMPTY);
  return { ...s, ready: s !== EMPTY };
}

export const uid = () => crypto.randomUUID();
