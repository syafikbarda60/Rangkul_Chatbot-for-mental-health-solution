"use client";
// Our own date and time picker, in place of the browser's datetime box: a paper popover with quick days,
// a month grid (arrow keys move the day), and the usual hours. It submits like the input it replaces:
// a hidden field `name` holding "YYYY-MM-DDTHH:mm" in local time, or "" when cleared.
import { Popover } from "radix-ui";
import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { fmtDayLong, fmtTime, sameDay, startOfDay, toLocalInput } from "@/lib/format";
import { fieldClass } from "./input";

const MONTH = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" });
const SHORT = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const TIMES: [number, number][] = [[8, 0], [12, 0], [17, 0], [21, 0], [23, 59]];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 59];
const pad = (n: number) => String(n).padStart(2, "0");
const parse = (v?: string | null) => (v ? new Date(v) : null);

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function DateTimePicker({ name, defaultValue, value: controlled, onValue, optional, placeholder = "Pilih tanggal", "aria-label": label }: {
  name?: string;
  /** "YYYY-MM-DDTHH:mm" (local) or an ISO string */
  defaultValue?: string;
  value?: string | null;
  onValue?: (local: string) => void;
  /** Can be cleared back to empty. */
  optional?: boolean;
  placeholder?: string;
  "aria-label"?: string;
}) {
  const [own, setOwn] = useState(() => parse(defaultValue));
  const value = controlled === undefined ? own : parse(controlled);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => startOfDay(value ?? new Date()));
  const grid = useRef<HTMLDivElement>(null);

  function set(d: Date | null) {
    if (controlled === undefined) setOwn(d);
    onValue?.(d ? toLocalInput(d.toISOString()) : "");
  }
  // Keep the time when the day changes; a fresh pick starts at 23:59, the usual deadline.
  function pickDay(day: Date) {
    const d = new Date(day);
    d.setHours(value ? value.getHours() : 23, value ? value.getMinutes() : 59, 0, 0);
    set(d);
    setView(startOfDay(d));
  }
  function pickTime(h: number, m: number) {
    const d = new Date(value ?? startOfDay(view));
    d.setHours(h, m, 0, 0);
    set(d);
  }
  function onGridKey(e: React.KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = addDays(value ?? view, step);
    pickDay(next);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>(`[data-day="${+startOfDay(next)}"]`)?.focus());
  }

  const today = startOfDay(new Date());
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const gridStart = addDays(first, -((first.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const quick: [string, Date][] = [["Hari ini", today], ["Besok", addDays(today, 1)], ["Lusa", addDays(today, 2)], ["Minggu depan", addDays(today, 7)]];
  const shiftMonth = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  const chip = (on: boolean) => `rounded-full px-2.5 py-1.5 text-xs font-medium transition-shadow ${on ? "bg-pen text-white" : "neu-raised-sm hover:text-pen active:neu-pressed"}`;

  return (
    <Popover.Root open={open} onOpenChange={(o) => { setOpen(o); if (o) setView(startOfDay(value ?? new Date())); }}>
      {name && <input type="hidden" name={name} value={value ? toLocalInput(value.toISOString()) : ""} />}
      <Popover.Trigger aria-label={label} className={`${fieldClass} flex h-10 items-center gap-2.5 text-left`}>
        <Icon name="calendar" size={17} className="shrink-0 text-pen" />
        <span className={`truncate ${value ? "" : "text-muted-foreground/80"}`}>{value ? `${SHORT.format(value)}, ${fmtTime(value)}` : placeholder}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={8} collisionPadding={12}
          className="z-[60] max-h-[var(--radix-popover-content-available-height)] w-[min(19.5rem,calc(100vw-1.5rem))] overflow-y-auto sm:w-auto rounded-2xl bg-background p-4 text-ink shadow-[6px_6px_16px_var(--neu-lo),-6px_-6px_16px_var(--neu-hi)] outline-none">
          <div className="sm:flex sm:gap-5">
            <div className="sm:w-64">
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => shiftMonth(-1)} aria-label="Bulan sebelumnya" className="grid size-8 place-items-center rounded-full hover:neu-raised-sm"><Icon name="left" size={16} /></button>
                <p className="font-display text-sm font-medium capitalize" aria-live="polite">{MONTH.format(view)}</p>
                <button type="button" onClick={() => shiftMonth(1)} aria-label="Bulan berikutnya" className="grid size-8 place-items-center rounded-full hover:neu-raised-sm"><Icon name="right" size={16} /></button>
              </div>
              <div className="mt-2 grid grid-cols-7 text-center text-[0.68rem] font-medium text-ink-soft">{WD.map((w) => <span key={w} className="py-1">{w}</span>)}</div>
              <div ref={grid} role="grid" aria-label="Tanggal" onKeyDown={onGridKey} className="grid grid-cols-7 gap-0.5">
                {days.map((d) => {
                  const on = !!value && sameDay(value, d), inMonth = d.getMonth() === view.getMonth();
                  return (
                    <button
                      key={+d}
                      type="button"
                      data-day={+d}
                      tabIndex={on || (!value && sameDay(d, today)) ? 0 : -1}
                      aria-pressed={on}
                      aria-label={fmtDayLong(d)}
                      onClick={() => pickDay(d)}
                      className={`grid h-7 place-items-center sm:h-8 rounded-full text-sm tabular-nums transition-colors ${on ? "bg-pen font-semibold text-white" : sameDay(d, today) ? "font-semibold text-pen ring-1 ring-pen/40" : inMonth ? "hover:bg-pen-wash" : "text-ink-soft/50 hover:bg-pen-wash"}`}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3 sm:mt-0 sm:w-48 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-1">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Tanggal cepat">
                {quick.map(([l, d]) => <button key={l} type="button" onClick={() => pickDay(d)} className={chip(!!value && sameDay(value, d))}>{l}</button>)}
              </div>
              <div className="flex flex-wrap gap-1" role="group" aria-label="Jam cepat">
                {TIMES.map(([h, m]) => <button key={`${h}:${m}`} type="button" onClick={() => pickTime(h, m)} className={chip(!!value && value.getHours() === h && value.getMinutes() === m)}>{pad(h)}:{pad(m)}</button>)}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
          <div className="flex items-center gap-1.5 text-sm">
            <select aria-label="Jam" value={value?.getHours() ?? 23} onChange={(e) => pickTime(Number(e.target.value), value?.getMinutes() ?? 59)} className="rk-select neu-inset-sm h-9 rounded-xl px-2.5 tabular-nums">
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{pad(h)}</option>)}
            </select>
            <span>:</span>
            <select aria-label="Menit" value={value?.getMinutes() ?? 59} onChange={(e) => pickTime(value?.getHours() ?? 23, Number(e.target.value))} className="rk-select neu-inset-sm h-9 rounded-xl px-2.5 tabular-nums">
              {[...new Set([...MINUTES, value?.getMinutes() ?? 59])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{pad(m)}</option>)}
            </select>
          </div>
            <div className="ml-auto flex items-center gap-3">
              {optional && value && <button type="button" onClick={() => set(null)} className="text-sm font-semibold text-redink hover:underline">Kosongkan</button>}
              <Popover.Close className="rounded-full bg-pen px-4 py-1.5 text-sm font-semibold text-white">Selesai</Popover.Close>
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
