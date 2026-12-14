"use client";
import { CountUp } from "@/components/ink";
import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { Slime } from "@/components/Slime";
import { MOOD_REACTION, type SlimeMood } from "@/lib/emotion";
import { WeekChart } from "@/components/WeekChart";
import { MoodChart } from "@/components/MoodChart";
import { STATUS_LABEL } from "@/components/TaskForm";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { MOODS, moodOf } from "@/lib/data";
import { dueLabel, fmtDate, fmtDayLong, fmtDayShort, fmtTime, greeting, sameDay, startOfDay, writingStreak } from "@/lib/format";
import { proactiveGreeting } from "@/lib/mock-ai";
import { act, uid, useRangkul } from "@/lib/store";
import type { Mood, TaskStatus } from "@/lib/types";
import { weekLoad } from "@/lib/workload";

// Today is marked by the highlighter column, so labels stay short enough for phones.
const GHOST = "inline-flex h-8 items-center rounded-full border border-white/35 px-3 text-[0.8rem] font-medium text-white transition-colors hover:bg-white/10";
/** The landing's sky at this hour: day, the blue hour of the splash, night. */
const sky = (d: Date) => { const h = d.getHours(); return h < 5 || h >= 19 ? "/landing/hero/sky-night.webp" : h >= 16 ? "/landing/splash/splash-bg.webp" : "/landing/hero/sky-day.webp"; };

// Task states are ordered, so they step through one hue: pen-wash (belum) to pen (selesai).
const STEPS: [TaskStatus, string][] = [["todo", "var(--color-pen-wash)"], ["doing", "#8794e3"], ["done", "var(--color-pen)"]];

const LEVEL = {
  ringan: { label: "Ringan", tone: "bg-mint text-mint-deep" },
  sedang: { label: "Sedang", tone: "bg-stabilo-wash text-[#6b5c00]" },
  berat: { label: "Berat", tone: "bg-redink-wash text-redink" },
};

export default function Dashboard() {
  const { user, tasks, courses, blocks, bookings, journals, sessions } = useRangkul();
  const load = useMemo(() => weekLoad(tasks), [tasks]);
  const color = (cid: string | null) => courses.find((c) => c.id === cid)?.color ?? "#8a93a6";
  const course = (cid: string | null) => courses.find((c) => c.id === cid)?.name;
  const checkIn = proactiveGreeting(load, courses);

  const upcoming = tasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
    .slice(0, 5);
  const todayMood = journals.find((j) => sameDay(j.createdAt, new Date()))?.mood;
  // The slime answers today's mood first, otherwise the shape of the week.
  const react = todayMood ? MOOD_REACTION[todayMood] : null;
  const slimeMood: SlimeMood = react?.mood ?? (load.level === "berat" || load.overdue.length ? "Worried" : load.level === "ringan" ? "Happy" : "Idle");
  const say = (todayMood === "berat" || todayMood === "lelah") ? react!.line : checkIn ?? react?.line ?? (load.level === "ringan" ? "Minggu ini cukup ringan. Pakai waktunya buat dirimu juga, ya." : "Minggu ini lumayan terisi. Aku bantu pantau tenggatnya.");
  const now = new Date();
  const agenda = [
    ...blocks.map((b) => ({ id: b.id, title: b.title, start: b.start, end: b.end, kind: b.createdBy === "ai" ? "Blok dari saran AI" : "Blok belajar" })),
    ...bookings.map((b) => ({ id: b.id, title: "Sesi konsultasi", start: b.start, end: b.end, kind: b.status === "menunggu" ? "Menunggu konfirmasi" : "Terkonfirmasi" })),
  ]
    .filter((a) => new Date(a.end) > now)
    .sort((a, b) => +new Date(a.start) - +new Date(b.start))
    .slice(0, 4);

  // Progress, subjects and study time for the cards below.
  const byStatus = Object.fromEntries(STEPS.map(([k]) => [k, tasks.filter((t) => t.status === k).length])) as Record<TaskStatus, number>;
  const donePct = tasks.length ? Math.round((byStatus.done / tasks.length) * 100) : 0;
  const open = tasks.filter((t) => t.status !== "done");
  const subjects = [...new Set(open.map((t) => t.courseId))]
    .map((cid) => ({ cid, name: course(cid) ?? "Tanpa topik", n: open.filter((t) => t.courseId === cid).length }))
    .sort((a, b) => b.n - a.n).slice(0, 5);
  const study = Array.from({ length: 7 }, (_, i) => {
    const day = startOfDay(now); day.setDate(day.getDate() + i);
    const mins = blocks.filter((b) => sameDay(b.start, day)).reduce((m, b) => m + (+new Date(b.end) - +new Date(b.start)) / 6e4, 0);
    return { day, hours: Math.round((mins / 60) * 10) / 10 };
  });
  const studyTotal = Math.round(study.reduce((h, d) => h + d.hours, 0) * 10) / 10;
  const studyMax = Math.max(1, ...study.map((d) => d.hours));
  const streak = writingStreak(journals).current;

  // The last seven days, for the curhat count and the advice for next week.
  const inLastWeek = (iso: string) => +new Date() - +new Date(iso) < 7 * 864e5;
  const weekJournals = journals.filter((j) => inLastWeek(j.createdAt));
  const chats = sessions.filter((s) => inLastWeek(s.lastMessageAt) && s.messages.some((m) => m.role === "user")).length;
  const heavyDays = weekJournals.filter((j) => j.mood === "berat" || j.mood === "lelah").length;
  // ponytail: rule-based stand-in for the weekly AI summary (PRD P2); the AI text replaces this when it lands.
  const advice =
    weekJournals.length === 0 ? "Minggu ini belum ada catatan jurnal. Coba check-in mood setiap malam, cukup satu ketukan."
    : heavyDays >= 3 ? `Kamu merasa lelah atau berat di ${heavyDays} hari. Minggu depan, coba sisihkan satu malam tanpa task dan cicil task besar lebih awal.`
    : load.overdue.length > 0 ? `${load.overdue.length} task lewat tenggat. Minta Rangkul membagi waktu begitu task baru masuk, supaya tidak menumpuk di satu hari.`
    : "Minggu yang cukup seimbang. Pertahankan ritme yang membuatmu merasa baik.";

  function checkMood(mood: Mood) {
    act((s) => {
      const today = s.journals.find((j) => sameDay(j.createdAt, new Date()) && !j.content);
      if (today) today.mood = mood;
      else s.journals.unshift({ id: uid(), mood, content: "", createdAt: new Date().toISOString() });
    });
  }
  const toggle = (id: string) => act((s) => { const t = s.tasks.find((x) => x.id === id); if (t) t.status = t.status === "done" ? "todo" : "done"; });

  return (
    <>
      {/* The mood of the hour: the landing's painted sky, as it looks right now, with Rangkul in it. */}
      <section aria-label="Sapaan dari Rangkul" className="relative mb-6 overflow-hidden rounded-3xl bg-[#151b2b] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- a painted backdrop chosen by the hour, already sized webp */}
        <img src={sky(now)} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#151b2b]/80 via-[#151b2b]/50 to-[#151b2b]/5" />
        <div className="relative flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium capitalize text-white/75">{fmtDayLong(now)}</p>
            <h1 className="mt-2 text-[2.2rem] leading-[1.02] md:text-5xl">
              <em className="font-serif text-[1.25em] font-normal leading-none">{greeting()[0]}</em>{greeting().slice(1)}, {user?.name.split(" ")[0]}.
            </h1>
            <p className="mt-4 max-w-2xl font-serif text-lg leading-snug text-white/90 md:text-xl" aria-live="polite">{say}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {checkIn && <Link href="/curhat?mulai=atur" className={buttonVariants({ size: "sm" })}>Bagi waktu task-ku</Link>}
              <Link href="/curhat" className={checkIn ? GHOST : buttonVariants({ size: "sm" })}>{checkIn ? "Ceritakan dulu" : "Curhat ke Rangkul"}</Link>
            </div>
          </div>
          <div className="mx-auto -mb-2 size-28 shrink-0 sm:mb-0 sm:size-48"><Slime mood={slimeMood} zoom={1.3} lift={0.1} /></div>
        </div>
      </section>

      {/* At a glance: the numbers the student checks first (the fifth spans the row on small screens) */}
      <dl className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: "Task terbuka", value: tasks.filter((t) => t.status !== "done").length, href: "/tugas", tone: "" },
          { label: "Tenggat 7 hari", value: load.days.reduce((n, d) => n + d.tasks.length, 0), href: "/tugas?view=kalender", tone: "" },
          { label: "Lewat tenggat", value: load.overdue.length, href: "/tugas", tone: load.overdue.length ? "text-redink" : "" },
          { label: "Agenda mendatang", value: agenda.length, href: "/tugas?view=kalender", tone: "text-pen" },
          { label: "Curhat 7 hari", value: chats, href: "/curhat", tone: "" },
        ].map((k) => (
          <Link key={k.label} href={k.href} className="neu-raised-sm rounded-2xl px-4 py-3 transition-transform duration-150 hover:-translate-y-px max-lg:last:col-span-2">
            <dt className="text-xs font-medium text-ink-soft">{k.label}</dt>
            <dd className={`mt-0.5 text-2xl font-medium tabular-nums ${k.tone}`}><CountUp value={k.value} /></dd>
          </Link>
        ))}
      </dl>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Beban 7 hari ke depan</CardTitle>
              <Badge className={LEVEL[load.level].tone}>{LEVEL[load.level].label}</Badge>
            </CardHeader>
            <WeekChart
              compact
              days={load.days.map((d, i) => ({
                key: d.date.toISOString(),
                label: fmtDayShort(d.date),
                date: fmtDate(d.date),
                today: i === 0,
                items: d.tasks.map((t) => ({ title: t.title, color: color(t.courseId) })),
              }))}
            />
            {load.overdue.length > 0 && (
              <p className="neu-inset-sm rounded-2xl px-4 py-2.5 text-sm font-medium text-redink">
                {load.overdue.length} task sudah lewat tenggat. <Link href="/tugas" className="underline">Lihat di Task</Link>
              </p>
            )}
          </Card>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* One headline (share done), then the split by state as a stacked bar with direct labels */}
            <Card>
              <CardHeader><CardTitle>Progres task</CardTitle></CardHeader>
              <p className="flex items-baseline gap-2"><span className="font-display text-4xl font-medium tabular-nums"><CountUp value={donePct} suffix="%" /></span><span className="text-sm text-ink-soft">selesai dari {tasks.length} task</span></p>
              <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={STEPS.map(([k]) => `${STATUS_LABEL[k]} ${byStatus[k]}`).join(", ")}>
                {tasks.length ? STEPS.filter(([k]) => byStatus[k]).map(([k, c]) => (
                  <span key={k} title={`${STATUS_LABEL[k]}: ${byStatus[k]}`} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(byStatus[k] / tasks.length) * 100}%`, background: c }} />
                )) : <span className="neu-inset-sm h-full w-full rounded-full" />}
              </div>
              <ul className="grid grid-cols-3 gap-2 text-xs">
                {STEPS.map(([k, c]) => (
                  <li key={k}>
                    <span className="flex items-center gap-1.5 text-ink-soft"><span className="size-2.5 rounded-full" style={{ background: c }} />{STATUS_LABEL[k]}</span>
                    <span className="mt-0.5 block text-lg font-medium tabular-nums">{byStatus[k]}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Open tasks per subject: each bar wears its subject's colour, named and counted in text */}
            <Card>
              <CardHeader><CardTitle>Task per topik</CardTitle></CardHeader>
              {subjects.length === 0 ? <p className="py-4 text-sm text-ink-soft">Tidak ada task terbuka.</p> : (
                <ul className="space-y-3">
                  {subjects.map((s) => (
                    <li key={s.cid ?? "none"}>
                      <div className="flex justify-between gap-2 text-sm"><span className="truncate">{s.name}</span><span className="font-medium tabular-nums">{s.n}</span></div>
                      <div className="neu-inset-sm mt-1 h-2 rounded-full">
                        <div className="h-full rounded-full" style={{ width: `${(s.n / subjects[0].n) * 100}%`, background: color(s.cid) }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tenggat terdekat</CardTitle>
              <Link href="/tugas" className={buttonVariants({ variant: "ghost", size: "sm" })}>Buka semua task</Link>
            </CardHeader>
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-ink-soft">Tidak ada task terbuka. Nikmati jedanya.</p>
            ) : (
              <ul className="space-y-2.5">
                {upcoming.map((t) => {
                  const late = new Date(t.deadline) < now;
                  return (
                    <li key={t.id} className="neu-raised-sm flex items-center gap-3 rounded-xl px-3.5 py-2.5">
                      <Checkbox aria-label={`Tandai selesai: ${t.title}`} checked={false} onCheckedChange={() => toggle(t.id)} />
                      <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: color(t.courseId) }} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{t.title}</p>
                        <p className="text-xs text-ink-soft">{course(t.courseId) ?? "Tanpa topik"}</p>
                      </div>
                      <span className={`shrink-0 text-xs font-medium ${late ? "text-redink" : "text-ink-soft"}`}>{dueLabel(t.deadline)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardTitle>Gimana perasaanmu hari ini?</CardTitle>
            <ToggleGroup type="single" spacing={3} size="sm" aria-label="Mood hari ini" value={todayMood ?? ""} onValueChange={(v) => v && checkMood(v as Mood)}>
              {MOODS.map((m) => (
                <ToggleGroupItem key={m.key} value={m.key} className="gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: m.color }} />
                  {m.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-sm text-ink-soft">
              {todayMood ? `Tercatat: ${moodOf(todayMood).label.toLowerCase()}. ` : ""}
              <Link href="/jurnal" className="font-medium text-pen hover:underline">Tulis jurnal hari ini</Link>
            </p>
            <div className="border-t border-line pt-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-medium">Mood 7 hari</span>
                <span className="text-ink-soft">{streak ? `Streak menulis ${streak} hari` : "Mulai streak menulismu hari ini"}</span>
              </div>
              <MoodChart journals={journals} days={7} width={340} />
              <Link href="/perasaan" className="text-sm font-medium text-pen hover:underline">Lihat perjalanan perasaan</Link>
            </div>
          </Card>

          {/* Planned study time per day for the coming week: one series, so no legend; hover shows the hours */}
          <Card>
            <CardHeader>
              <CardTitle>Waktu belajar terjadwal</CardTitle>
              <span className="text-sm font-medium tabular-nums">{studyTotal} jam</span>
            </CardHeader>
            <div className="flex h-28 items-end gap-2" role="img" aria-label={study.map((d) => `${fmtDayShort(d.day)} ${d.hours} jam`).join(", ")}>
              {study.map((d, i) => (
                <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
                  <span className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">{d.hours} jam</span>
                  <div className={`mx-auto w-full max-w-6 rounded-t ${d.hours ? "bg-pen" : "neu-inset-sm"}`} style={{ height: d.hours ? `${Math.max(8, (d.hours / studyMax) * 100)}%` : "4px" }} />
                </div>
              ))}
            </div>
            <div className="flex gap-2 text-center text-[0.7rem] capitalize text-ink-soft">
              {study.map((d, i) => <span key={i} className={`flex-1 ${i === 0 ? "font-semibold text-ink" : ""}`}>{fmtDayShort(d.day)}</span>)}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Agenda</CardTitle>
              <Link href="/tugas?view=kalender" className={buttonVariants({ variant: "ghost", size: "sm" })}>Buka kalender</Link>
            </CardHeader>
            {agenda.length === 0 ? (
              <p className="py-4 text-sm text-ink-soft">Belum ada blok belajar. Minta Rangkul membagi waktumu di Curhat.</p>
            ) : (
              <ul className="space-y-2.5">
                {agenda.map((a) => (
                  <li key={a.id} className="neu-inset-sm flex gap-3 rounded-2xl p-3">
                    <div className="w-14 shrink-0 text-center">
                      <p className="text-xs font-semibold capitalize text-ink-soft">{fmtDayShort(a.start)}</p>
                      <p className="text-lg font-medium leading-tight tabular-nums">{fmtTime(a.start)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{a.title}</p>
                      <p className="text-xs text-ink-soft">{a.kind}, sampai {fmtTime(a.end)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Advice for next week, read from the last seven days (it was the weekly-summary page) */}
          <Card>
            <CardHeader><CardTitle>Saran untuk minggu depan</CardTitle></CardHeader>
            <div className="flex items-start gap-3.5">
              <span className="neu-inset-sm grid size-12 shrink-0 place-items-center rounded-2xl"><LogoMark size={30} /></span>
              <p className="flex-1 leading-relaxed">{advice}</p>
            </div>
            {!checkIn && <Link href="/curhat?mulai=atur" className={`${buttonVariants({ size: "sm" })} self-start`}>Atur minggu depan</Link>}
          </Card>

          <Link href="/konsultasi" className="neu-raised flex items-center gap-3.5 rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-0.5 active:neu-pressed">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint text-mint-deep"><Icon name="consult" /></span>
            <span>
              <span className="block font-medium">Butuh teman bicara profesional?</span>
              <span className="text-sm text-ink-soft">Jadwalkan sesi dengan psikolog atau konselor.</span>
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}
