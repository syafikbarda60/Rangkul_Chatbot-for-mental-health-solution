"use client";
import { cheer } from "@/components/Pop";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Field, Modal, PageHeader, panel } from "@/components/kit";
import { fmtDate, fmtTime, sameDay, startOfDay, toLocalInput } from "@/lib/format";
import { act, uid, useRangkul } from "@/lib/store";
import { requestAutoPlan } from "@/lib/auto-plan";
import { AutoPlanCoach } from "@/components/AutoPlanCoach";
import type { SlimeMood } from "@/lib/emotion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const START_H = 7, END_H = 23, ROW = 44; // hour grid 07:00-23:00
const MONTH = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" });
const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

type Ev = { id: string; title: string; start: string; end: string; kind: "ai" | "user" | "konsultasi" };
const TONE = { ai: "bg-pen text-white", user: "bg-mint text-ink", konsultasi: "bg-ink text-white" };

function monday(d: Date) {
  const x = startOfDay(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

export default function Kalender() {
  const { tasks, blocks, bookings, courses, user, autoPlan } = useRangkul();
  const [mode, setMode] = useState<"minggu" | "bulan">("minggu");
  const [cursor, setCursor] = useState(() => new Date());
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<Ev | null>(null);
  const [planning, setPlanning] = useState(false);
  const [coach, setCoach] = useState<{ mood: SlimeMood; text: string } | null>(null);
  // On a phone the week shows one day at a time, picked from a strip of the seven (Monday = 0).
  const [focus, setFocus] = useState(() => (new Date().getDay() + 6) % 7);

  const events: Ev[] = useMemo(() => [
    ...blocks.map((b) => ({ id: b.id, title: b.title, start: b.start, end: b.end, kind: b.createdBy === "ai" ? ("ai" as const) : ("user" as const) })),
    ...bookings.map((b) => ({ id: b.id, title: "Sesi konsultasi", start: b.start, end: b.end, kind: "konsultasi" as const })),
  ], [blocks, bookings]);
  const color = (cid: string | null) => courses.find((c) => c.id === cid)?.color ?? "#8a93a6";
  const dueOn = (d: Date) => tasks.filter((t) => sameDay(t.deadline, d));

  const weekStart = monday(cursor);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(weekStart); d.setDate(d.getDate() + i); return d; });
  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const gridStart = monday(monthStart);
  const month = Array.from({ length: 42 }, (_, i) => { const d = new Date(gridStart); d.setDate(d.getDate() + i); return d; });
  const today = new Date();

  function shift(dir: number) {
    const d = new Date(cursor);
    if (mode === "minggu") d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir);
    setCursor(d);
  }

  function addBlock(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const taskId = String(f.get("task")) || null;
    act((s) => s.blocks.push({
      id: uid(), taskId, createdBy: "user",
      title: String(f.get("title")).trim() || s.tasks.find((t) => t.id === taskId)?.title || "Blok belajar",
      start: new Date(String(f.get("start"))).toISOString(), end: new Date(String(f.get("end"))).toISOString(),
    }));
    setAdding(false);
    cheer("Blok belajar masuk kalender!", "Waktunya sudah kamu siapkan. Semangat!", "celebrate");
  }
  async function autoArrange() {
    if (!user?.id || planning) return;
    setPlanning(true);
    setCoach({ mood: "Thinking", text: "Aku sedang membaca beban tugas, deadline, dan agenda yang sudah ada. Tunggu sebentar, ya." });
    try {
      const plan = await requestAutoPlan({ userId: user.id, tasks, blocks, bookings, courses });
      act((s) => {
        for (const block of plan.blocks) s.blocks.push({ ...block, id: uid() });
        s.autoPlan = true;
        for (const target of plan.targets) {
          const task = s.tasks.find((item) => item.id === target.taskId);
          if (task && +new Date(target.at) < +new Date(task.deadline)) task.targetAt = target.at;
        }
      });
      setCoach({ mood: "Celebrate", text: "Sudah selesai. Aku menambahkan " + plan.blocks.length + " blok belajar berdasarkan beban dan deadline, lalu memastikan waktunya tidak bentrok." });
    } catch (e) {
      setCoach({ mood: "Worried", text: e instanceof Error ? e.message : "Jadwal otomatis belum bisa dibuat. Coba periksa lagi tugas dan deadline-mu." });
    } finally {
      setPlanning(false);
    }
  }
  const defaultStart = new Date(); defaultStart.setHours(defaultStart.getHours() + 1, 0, 0, 0);

  return (
    <>
      <PageHeader
        title="Kalender"
        lead="Tenggat tugas, blok belajar dari saran AI, dan sesi konsultasi."
        actions={<>
          <Button variant={autoPlan ? "default" : "outline"} onClick={() => void autoArrange()} disabled={planning || !user?.id}>
            <Icon name="spark" size={18} /> {planning ? "Mengatur..." : "Atur otomatis"}
          </Button>
          <Button onClick={() => setAdding(true)}><Icon name="plus" size={18} /> Blok belajar</Button>
        </>}
      />
      {coach && <AutoPlanCoach mood={coach.mood} text={coach.text} />}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button onClick={() => shift(-1)} variant="ghost" size="sm" aria-label="Sebelumnya"><Icon name="left" /></Button>
          <Button variant="outline" size="sm" onClick={() => { setCursor(new Date()); setFocus((new Date().getDay() + 6) % 7); }}>Hari ini</Button>
          <Button onClick={() => shift(1)} variant="ghost" size="sm" aria-label="Berikutnya"><Icon name="right" /></Button>
          <h2 className="ml-2 font-display text-base font-medium capitalize">
            {mode === "minggu" ? `${fmtDate(week[0])} - ${fmtDate(week[6])}` : MONTH.format(cursor)}
          </h2>
        </div>
        <ToggleGroup type="single" size="sm" spacing={2} aria-label="Tampilan kalender" value={mode} onValueChange={(v) => v && setMode(v as "minggu" | "bulan")}>
          {(["minggu", "bulan"] as const).map((m) => (
            <ToggleGroupItem key={m} value={m} className="capitalize">{m}an</ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="mb-5 flex flex-wrap gap-4 text-xs font-medium text-ink-soft">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-pen" /> Saran AI</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-mint" /> Blok buatanmu</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-ink" /> Konsultasi</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded border-2 border-redink" /> Tenggat</span>
      </div>

      {mode === "minggu" ? (
        <>
        <div className="mb-3 grid grid-cols-7 gap-1.5 sm:hidden" role="group" aria-label="Pilih hari">
          {week.map((d, i) => {
            const busy = dueOn(d).length + events.filter((e) => sameDay(e.start, d)).length;
            return (
              <button key={d.toISOString()} onClick={() => setFocus(i)} aria-pressed={focus === i} className={`flex flex-col items-center rounded-2xl py-2 text-center transition ${focus === i ? "bg-pen text-white shadow-[0_6px_14px_-6px_var(--pen)]" : sameDay(d, today) ? "bg-stabilo-wash" : "neu-raised-sm"}`}>
                <span className={`text-[0.68rem] font-medium ${focus === i ? "text-white/80" : "text-ink-soft"}`}>{WD[i]}</span>
                <span className="font-display text-base font-medium leading-tight">{d.getDate()}</span>
                <span className={`mt-0.5 size-1.5 rounded-full ${busy ? (focus === i ? "bg-white" : "bg-pen") : "bg-transparent"}`} />
              </button>
            );
          })}
        </div>
        <div className={`${panel} overflow-x-auto`}>
          <div className="sm:min-w-[760px]">
            <div className="grid grid-cols-[52px_minmax(0,1fr)] border-b border-line sm:grid-cols-[52px_repeat(7,minmax(0,1fr))]">
              <div />
              {week.map((d, i) => (
                <div key={d.toISOString()} className={`border-l border-line px-2 py-2.5 ${sameDay(d, today) ? "bg-stabilo-wash" : ""} ${i !== focus ? "max-sm:hidden" : ""}`}>
                  <p className="text-xs font-medium text-ink-soft">{WD[(d.getDay() + 6) % 7]}</p>
                  <p className="font-display text-base font-medium">{d.getDate()}</p>
                  <div className="mt-1 space-y-1">
                    {dueOn(d).map((t) => (
                      <p key={t.id} title={t.title} className={`neu-raised-sm truncate rounded-md border-l-[3px] px-1.5 py-0.5 text-[0.7rem] font-medium ${t.status === "done" ? "text-ink-soft line-through" : ""}`} style={{ borderColor: color(t.courseId) }}>
                        {t.title}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="relative grid grid-cols-[52px_minmax(0,1fr)] sm:grid-cols-[52px_repeat(7,minmax(0,1fr))]">
              <div>
                {Array.from({ length: END_H - START_H }, (_, i) => (
                  <div key={i} style={{ height: ROW }} className="pr-2 pt-0.5 text-right text-[0.7rem] text-ink-soft">{String(START_H + i).padStart(2, "0")}:00</div>
                ))}
              </div>
              {week.map((d, i) => (
                <div key={d.toISOString()} className={`relative border-l border-line ${i !== focus ? "max-sm:hidden" : ""}`} style={{ height: ROW * (END_H - START_H) }}>
                  {Array.from({ length: END_H - START_H }, (_, i) => <div key={i} style={{ top: i * ROW }} className="absolute inset-x-0 border-t border-line/70" />)}
                  {events.filter((e) => sameDay(e.start, d)).map((e) => {
                    const s = new Date(e.start), en = new Date(e.end);
                    const top = Math.max(0, (s.getHours() + s.getMinutes() / 60 - START_H) * ROW);
                    const h = Math.max(22, ((+en - +s) / 36e5) * ROW - 2);
                    return (
                      <button key={e.id} onClick={() => setPicked(e)} style={{ top, height: h }} className={`absolute inset-x-1 overflow-hidden rounded-lg px-1.5 py-1 text-left text-[0.72rem] leading-tight ${TONE[e.kind]}`}>
                        <span className="block font-medium">{e.title}</span>
                        <span className="opacity-80">{fmtTime(e.start)}-{fmtTime(e.end)}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        </>
      ) : (
        <div className={`${panel} overflow-hidden`}>
          <div className="grid grid-cols-7 border-b border-line text-center text-xs font-medium text-ink-soft">
            {WD.map((w) => <div key={w} className="py-2">{w}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {month.map((d) => {
              const due = dueOn(d), evs = events.filter((e) => sameDay(e.start, d));
              const inMonth = d.getMonth() === cursor.getMonth();
              return (
                <button
                  key={d.toISOString()}
                  onClick={() => { setCursor(d); setMode("minggu"); }}
                  className={`min-h-20 border-b border-l border-line p-1.5 text-left align-top sm:min-h-28 ${inMonth ? "" : "text-ink-soft/60"} ${sameDay(d, today) ? "bg-stabilo-wash" : ""}`}
                >
                  <span className="text-sm font-medium">{d.getDate()}</span>
                  <span className="mt-1 hidden space-y-0.5 sm:block">
                    {due.slice(0, 2).map((t) => <span key={t.id} className="neu-raised-sm block truncate rounded border-l-[3px] px-1 text-[0.68rem]" style={{ borderColor: color(t.courseId) }}>{t.title}</span>)}
                    {evs.slice(0, 1).map((e) => <span key={e.id} className={`block truncate rounded px-1 text-[0.68rem] ${TONE[e.kind]}`}>{e.title}</span>)}
                    {due.length + evs.length > 3 && <span className="block text-[0.68rem] text-ink-soft">+{due.length + evs.length - 3} lagi</span>}
                  </span>
                  <span className="mt-1 flex gap-0.5 sm:hidden">
                    {[...due, ...evs].slice(0, 4).map((x) => <span key={x.id} className="size-1.5 rounded-full bg-pen" />)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <Modal open={adding} onClose={() => setAdding(false)} title="Tambah blok belajar">
        <form onSubmit={addBlock} className="space-y-4">
          <Field label="Untuk tugas">
            <NativeSelect name="task" defaultValue="">
              <option value="">Tidak terkait tugas</option>
              {tasks.filter((t) => t.status !== "done").map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </NativeSelect>
          </Field>
          <Field label="Judul" hint="Kosongkan untuk memakai judul tugas."><Input name="title" placeholder="Belajar bab regresi" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mulai"><Input name="start" type="datetime-local" required defaultValue={toLocalInput(defaultStart.toISOString())} /></Field>
            <Field label="Selesai"><Input name="end" type="datetime-local" required defaultValue={toLocalInput(new Date(+defaultStart + 5400e3).toISOString())} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" onClick={() => setAdding(false)} variant="outline">Batal</Button><Button>Simpan blok</Button></div>
        </form>
      </Modal>

      <Modal open={picked !== null} onClose={() => setPicked(null)} title={picked?.title ?? ""}>
        {picked && (
          <div className="space-y-4">
            <p className="text-ink-soft">{fmtDate(picked.start)}, {fmtTime(picked.start)} sampai {fmtTime(picked.end)}</p>
            <p className="text-sm">{picked.kind === "ai" ? "Blok ini dari saran pembagian waktu Rangkul." : picked.kind === "user" ? "Blok belajar yang kamu buat." : "Sesi konsultasi. Kelola di halaman Konsultasi."}</p>
            {picked.kind !== "konsultasi" && (
              <Button onClick={() => { act((s) => { s.blocks = s.blocks.filter((b) => b.id !== picked.id); }); setPicked(null); }} variant="destructive">
                <Icon name="trash" size={16} /> Hapus blok
              </Button>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
