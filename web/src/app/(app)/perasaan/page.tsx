"use client";
// Perjalanan perasaan: the mood tracker and every journal entry in one place, after Sajiwa's Jurnal screen.
// Moods come from the journal itself (a dashboard check-in is a journal entry without words), so this page
// only reads what Jurnal and the dashboard already save.
import { CountUp } from "@/components/ink";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MoodChart } from "@/components/MoodChart";
import { Empty, PageHeader, panel } from "@/components/kit";
import { buttonVariants } from "@/components/ui/button";
import { MOODS, moodOf } from "@/lib/data";
import { fmtDayLong, fmtDayShort, fmtTime, sameDay, streakDays } from "@/lib/format";
import { act, uid, useRangkul } from "@/lib/store";
import type { Journal, Mood } from "@/lib/types";

// Rangkul's face for each mood (public/landing/slime/stills), the same reactions the dashboard uses.
const FACE: Record<Mood, string> = { cerah: "excited", tenang: "calm-breathing", biasa: "idle", lelah: "sleepy", berat: "empathy" };
const MONTH = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" });
const PERIODS = [["7", "7 hari"], ["30", "30 hari"], ["all", "Semua"]] as const;

export default function Perasaan() {
  const { journals } = useRangkul();
  const [period, setPeriod] = useState<(typeof PERIODS)[number][0]>("30");
  const [only, setOnly] = useState<Mood | "semua">("semua");

  const now = new Date();
  const sorted = [...journals].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const today = sorted.find((j) => sameDay(j.createdAt, now));
  const inPeriod = period === "all" ? sorted : sorted.filter((j) => +now - +new Date(j.createdAt) < Number(period) * 864e5);
  const counts = Object.fromEntries(MOODS.map((m) => [m.key, inPeriod.filter((j) => j.mood === m.key).length])) as Record<Mood, number>;
  const top = MOODS.reduce((a, b) => (counts[b.key] > counts[a.key] ? b : a));
  const written = sorted.filter((j) => j.content.trim());
  const shown = only === "semua" ? sorted : sorted.filter((j) => j.mood === only);

  // The month so far as a grid of days, each coloured by that day's latest mood.
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayMood = (n: number) => sorted.find((j) => sameDay(j.createdAt, new Date(now.getFullYear(), now.getMonth(), n)))?.mood;

  // Entries grouped by month for the timeline, newest first.
  const months: [string, Journal[]][] = [];
  for (const j of shown) {
    const k = MONTH.format(new Date(j.createdAt));
    (months.at(-1)?.[0] === k ? months.at(-1)![1] : months[months.push([k, []]) - 1][1]).push(j);
  }

  function checkIn(mood: Mood) {
    act((s) => { s.journals.unshift({ id: uid(), mood, content: "", createdAt: new Date().toISOString() }); });
  }

  return (
    <>
      <PageHeader
        title="Perjalanan perasaan"
        lead="Mood yang kamu rasakan dan catatan yang sudah kamu tulis, dalam satu tempat. Hanya kamu yang bisa melihatnya."
        actions={<Link href="/jurnal" className={buttonVariants()}><Icon name="edit" size={18} /> Tulis jurnal</Link>}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Today, with Rangkul's face for how it went */}
        <section className={`${panel} flex items-center gap-4 p-5`} aria-label="Hari ini">
          <div className="min-w-0 flex-1">
            <p className="text-sm capitalize text-ink-soft">{fmtDayLong(now)}</p>
            {today ? (
              <>
                <p className="mt-1 font-display text-xl font-medium">Kamu sudah mencatat hari ini.</p>
                <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft"><span className="size-2.5 rounded-full" style={{ background: moodOf(today.mood).color }} />Terasa {moodOf(today.mood).label.toLowerCase()}</p>
                <a href={`#j-${today.id}`} className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4`}>Baca catatan hari ini</a>
              </>
            ) : (
              <>
                <p className="mt-1 font-display text-xl font-medium">Gimana perasaanmu hari ini?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {MOODS.map((m) => (
                    <button key={m.key} onClick={() => checkIn(m.key)} className="neu-raised-sm flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-transform hover:-translate-y-px active:neu-pressed">
                      <span className="size-2.5 rounded-full" style={{ background: m.color }} />{m.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small still that matches today's mood */}
          <img src={`/landing/slime/stills/${today ? FACE[today.mood] : "greet"}.webp`} alt="" className="size-24 shrink-0 sm:size-28" />
        </section>

        {/* Counts at a glance */}
        <section className="grid grid-cols-3 gap-3" aria-label="Ringkasan">
          {[
            [String(sorted.length), "catatan mood"],
            [String(streakDays(sorted.map((j) => j.createdAt))), "hari berturut-turut"],
            [String(written.length), "jurnal ditulis"],
          ].map(([n, l]) => (
            <div key={l} className={`${panel} flex flex-col justify-center p-4`}>
              <p className="font-display text-3xl font-medium leading-none"><CountUp value={Number(n)} /></p>
              <p className="mt-1.5 text-xs leading-snug text-ink-soft">{l}</p>
            </div>
          ))}
        </section>

        {/* How the moods have been spread */}
        <section className={`${panel} p-5`} aria-label="Sebaran mood">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-medium">Sebaran mood</h2>
            <div className="flex gap-1.5" role="group" aria-label="Periode">
              {PERIODS.map(([k, l]) => (
                <button key={k} onClick={() => setPeriod(k)} aria-pressed={period === k} className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${period === k ? "bg-pen text-white" : "neu-raised-sm text-ink-soft hover:text-ink"}`}>{l}</button>
              ))}
            </div>
          </div>
          {inPeriod.length ? (
            <>
              <div className="neu-inset-sm mt-4 flex h-4 overflow-hidden rounded-full p-0.5" role="img" aria-label={MOODS.map((m) => `${m.label} ${counts[m.key]}`).join(", ")}>
                {MOODS.filter((m) => counts[m.key]).map((m) => (
                  <span key={m.key} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(counts[m.key] / inPeriod.length) * 100}%`, background: m.color }} />
                ))}
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-soft">
                {MOODS.map((m) => <li key={m.key} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: m.color }} />{m.label} <b className="font-medium text-ink">{counts[m.key]}</b></li>)}
              </ul>
              <p className="mt-3 text-sm">Paling sering: <b className="font-medium">{top.label}</b> ({counts[top.key]} dari {inPeriod.length} hari tercatat).</p>
            </>
          ) : <p className="mt-4 text-sm text-ink-soft">Belum ada catatan di periode ini.</p>}
          {/* the line of the last days: a week on a phone so its labels stay readable, two weeks on wider screens */}
          <h3 className="mt-6 text-sm font-medium"><span className="sm:hidden">Mood 7 hari terakhir</span><span className="hidden sm:inline">Mood 14 hari terakhir</span></h3>
          <div className="mt-2 sm:hidden"><MoodChart journals={sorted} days={7} /></div>
          <div className="mt-2 hidden sm:block"><MoodChart journals={sorted} days={14} /></div>
        </section>

        {/* This month as a calendar of colours */}
        <section className={`${panel} p-5`} aria-label="Kalender mood">
          <h2 className="font-medium capitalize">{MONTH.format(now)}</h2>
          <div className="mt-3 grid grid-cols-7 gap-1.5 text-center">
            {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => <span key={d} className="text-[0.68rem] font-medium text-ink-soft">{d}</span>)}
            {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
            {Array.from({ length: daysIn }, (_, i) => {
              const n = i + 1, m = dayMood(n), isToday = n === now.getDate();
              return (
                <span key={n} title={m ? moodOf(m).label : undefined} className={`mx-auto grid aspect-square w-full max-w-10 place-items-center rounded-full text-xs ${m ? "font-medium text-ink" : n > now.getDate() ? "text-ink-soft/40" : "neu-inset-sm text-ink-soft"} ${isToday ? "ring-2 ring-pen" : ""}`} style={m ? { background: moodOf(m).color } : undefined}>
                  {n}
                </span>
              );
            })}
          </div>
        </section>
      </div>

      {/* Every entry, filtered by mood, as a timeline by month */}
      <section className="mt-8" aria-label="Catatan">
        <h2 className="text-lg font-medium">Catatanmu</h2>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1" role="group" aria-label="Saring mood">
          {([["semua", "Semua", sorted.length, ""], ...MOODS.map((m) => [m.key, m.label, sorted.filter((j) => j.mood === m.key).length, m.color])] as [Mood | "semua", string, number, string][]).map(([k, l, n, c]) => (
            <button key={k} onClick={() => setOnly(k)} aria-pressed={only === k} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${only === k ? "bg-pen text-white" : "neu-raised-sm text-ink-soft hover:text-ink"}`}>
              {c && <span className="size-2.5 rounded-full" style={{ background: c }} />}{l} <span className={only === k ? "text-white/75" : "text-ink-soft/80"}>{n}</span>
            </button>
          ))}
        </div>

        {months.length === 0 ? (
          <div className="mt-5"><Empty title="Belum ada catatan">Pilih mood di atas atau tulis jurnal pertamamu.</Empty></div>
        ) : months.map(([month, list]) => (
          <div key={month} className="mt-6">
            <h3 className="font-display text-base font-medium capitalize">{month}</h3>
            <ol className="relative mt-3 space-y-3 before:absolute before:bottom-2 before:left-[1.4rem] before:top-2 before:w-px before:bg-line">
              {list.map((j) => {
                const m = moodOf(j.mood), d = new Date(j.createdAt);
                return (
                  <li key={j.id} id={`j-${j.id}`} className="relative flex scroll-mt-24 gap-3">
                    <div className="w-11 shrink-0 pt-2 text-center">
                      <p className="font-display text-xl font-medium leading-none">{d.getDate()}</p>
                      <p className="mt-0.5 text-[0.7rem] capitalize text-ink-soft">{fmtDayShort(d)}</p>
                      <span className="relative mx-auto mt-1.5 block size-2.5 rounded-full ring-4 ring-background" style={{ background: m.color }} />
                    </div>
                    <div className={`${panel} min-w-0 flex-1 p-4`}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium" style={{ background: m.color }}>{m.label}</span>
                        <span className="text-xs text-ink-soft">{fmtTime(j.createdAt)}</span>
                      </div>
                      {j.content.trim()
                        ? <p className="mt-2 whitespace-pre-wrap leading-relaxed">{j.content}</p>
                        : <p className="mt-2 text-sm italic text-ink-soft">Hanya mood, tanpa tulisan.</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </section>
    </>
  );
}
