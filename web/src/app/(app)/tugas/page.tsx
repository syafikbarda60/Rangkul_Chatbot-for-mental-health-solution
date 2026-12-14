"use client";
import { useState, useSyncExternalStore } from "react";
import { CalendarView } from "@/components/CalendarView";
import { AutoFill } from "@/components/AutoFill";
import { Icon } from "@/components/Icon";
import { PRIORITY_LABEL, STATUS_LABEL, TaskForm } from "@/components/TaskForm";
import { Modal, PageHeader } from "@/components/kit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { dueLabel, fmtDate, fmtTime } from "@/lib/format";
import { act, useRangkul } from "@/lib/store";
import { requestAutoPlan } from "@/lib/auto-plan";
import { AutoPlanCoach } from "@/components/AutoPlanCoach";
import type { SlimeMood } from "@/lib/emotion";
import type { Task, TaskStatus } from "@/lib/types";

const COLUMNS: TaskStatus[] = ["todo", "doing", "done"];
type View = "board" | "tabel" | "kalender";
const VIEWS: { id: View; icon: "board" | "table" | "calendar" }[] = [{ id: "board", icon: "board" }, { id: "tabel", icon: "table" }, { id: "kalender", icon: "calendar" }];
const noop = () => () => {};
// ?view=kalender opens the calendar (the old /kalender address and the dashboard links land here).
const urlView = () => new URLSearchParams(window.location.search).get("view");
const PRIORITY_TONE = { tinggi: "bg-redink-wash text-redink", sedang: "bg-stabilo-wash text-[#6b5c00]", rendah: "bg-background text-ink-soft neu-inset-sm" };

export default function Tugas() {
  const { tasks, courses, blocks, bookings, user } = useRangkul();
  const asked = useSyncExternalStore(noop, urlView, () => null);
  const [picked, setView] = useState<View | null>(null);
  const view: View = picked ?? (VIEWS.some((v) => v.id === asked) ? (asked as View) : "board");
  const [filter, setFilter] = useState<string>("semua");
  const [editing, setEditing] = useState<Task | "baru" | null>(null);
  const [pasting, setPasting] = useState(false);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const [planning, setPlanning] = useState(false);
  const [coach, setCoach] = useState<{ mood: SlimeMood; text: string } | null>(null);

  const shown = tasks
    .filter((t) => filter === "semua" || t.courseId === filter)
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline));
  const course = (id: string | null) => courses.find((c) => c.id === id);
  const move = (id: string, status: TaskStatus) => act((s) => { const t = s.tasks.find((x) => x.id === id); if (t) t.status = status; });
  const now = new Date();
  async function autoArrange() {
    if (!user?.id || planning) return;
    setPlanning(true);
    setCoach({ mood: "Thinking", text: "Aku sedang membaca beban task dan deadline-mu supaya pembagian waktunya tidak terlalu berat." });
    try {
      const plan = await requestAutoPlan({ userId: user.id, tasks, blocks, bookings, courses });
      act((s) => {
        for (const block of plan.blocks) s.blocks.push({ ...block, id: crypto.randomUUID() });
        for (const target of plan.targets) {
          const task = s.tasks.find((item) => item.id === target.taskId);
          if (task && +new Date(target.at) < +new Date(task.deadline)) task.targetAt = target.at;
        }
        s.autoPlan = true;
      });
      setCoach({ mood: "Celebrate", text: "Sudah selesai. " + plan.blocks.length + " blok belajar baru sudah kutambahkan ke Kalender berdasarkan prioritas dan deadline." });
    } catch (e) {
      setCoach({ mood: "Worried", text: e instanceof Error ? e.message : "Jadwal otomatis belum bisa dibuat. Coba periksa lagi task dan deadline-mu." });
    } finally {
      setPlanning(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Task"
        lead="Semua tenggat, blok belajar, dan sesi konsultasi di satu tempat. Seret kartu untuk mengubah status."
        actions={
          <>
            <Button variant="outline" onClick={() => setPasting(true)}><Icon name="paste" size={18} /> Tempel pengumuman</Button>
            <Button variant="outline" onClick={() => void autoArrange()} disabled={planning || !user?.id}>
              <Icon name="spark" size={18} /> {planning ? "Mengatur..." : "Atur otomatis"}
            </Button>
            <Button onClick={() => setEditing("baru")}><Icon name="plus" size={18} /> Tambah task</Button>
          </>
        }
      />
      {coach && <AutoPlanCoach mood={coach.mood} text={coach.text} onClose={() => setCoach(null)} />}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        {view === "kalender" ? <span /> : (
        <ToggleGroup type="single" size="sm" spacing={3} aria-label="Filter topik" value={filter} onValueChange={(v) => v && setFilter(v)}>
          {[{ id: "semua", name: "Semua", color: "" }, ...courses].map((c) => (
            <ToggleGroupItem key={c.id} value={c.id} className="gap-2">
              {c.color && <span className="size-2.5 rounded-full" style={{ background: c.color }} />}
              {c.name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        )}
        <ToggleGroup type="single" size="sm" spacing={2} aria-label="Tampilan" value={view} onValueChange={(v) => v && setView(v as View)}>
          {VIEWS.map((v) => (
            <ToggleGroupItem key={v.id} value={v.id} className="capitalize">
              <Icon name={v.icon} size={16} /> {v.id}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {view === "kalender" ? (
        <CalendarView onTask={setEditing} />
      ) : view === "board" ? (
        <div className="grid gap-5 md:grid-cols-3">
          {COLUMNS.map((col) => {
            const items = shown.filter((t) => t.status === col);
            return (
              <section
                key={col}
                aria-label={STATUS_LABEL[col]}
                onDragOver={(e) => { e.preventDefault(); setDragOver(col); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => { move(e.dataTransfer.getData("text/plain"), col); setDragOver(null); }}
                className={`neu-inset rounded-2xl p-3.5 transition-shadow ${dragOver === col ? "ring-2 ring-pen/40" : ""}`}
              >
                <h2 className="flex items-center justify-between px-2 pb-3.5 pt-1 text-lg">
                  {STATUS_LABEL[col]} <span className="neu-raised-sm grid size-7 place-items-center rounded-full text-xs font-medium text-ink-soft">{items.length}</span>
                </h2>
                <ul className="space-y-3.5">
                  {items.map((t) => {
                    const c = course(t.courseId);
                    const late = t.status !== "done" && new Date(t.deadline) < now;
                    return (
                      <li
                        key={t.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                        className="neu-raised-sm group cursor-grab rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-0.5 active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button onClick={() => setEditing(t)} className={`text-left font-medium leading-snug hover:text-pen ${t.status === "done" ? "text-ink-soft line-through" : ""}`}>{t.title}</button>
                          {t.source === "ai" && <span title="Dicatat dengan bantuan AI" className="text-pen"><Icon name="spark" size={16} /></span>}
                        </div>
                        {t.targetAt && <p className="mt-2 text-xs text-ink-soft">Target pribadi {fmtDate(t.targetAt)}, {fmtTime(t.targetAt)}</p>}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-medium">
                          {c && <Badge className="text-white" style={{ background: c.color }}>{c.name}</Badge>}
                          <Badge className={PRIORITY_TONE[t.priority]}>{PRIORITY_LABEL[t.priority]}</Badge>
                          <span className={`ml-auto ${late ? "text-redink" : "text-ink-soft"}`}>{t.status === "done" ? fmtDate(t.deadline) : dueLabel(t.deadline)}</span>
                        </div>
                        {/* Keyboard and touch alternative to dragging */}
                        <NativeSelect
                          size="sm"
                          value={t.status}
                          onChange={(e) => move(t.id, e.target.value as TaskStatus)}
                          aria-label={`Status ${t.title}`}
                          className="mt-3 md:hidden md:group-focus-within:block"
                        >
                          {COLUMNS.map((s) => <NativeSelectOption key={s} value={s}>{STATUS_LABEL[s]}</NativeSelectOption>)}
                        </NativeSelect>
                      </li>
                    );
                  })}
                  {items.length === 0 && <li className="rounded-2xl px-3 py-6 text-center text-sm text-ink-soft">Seret task ke sini</li>}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto p-2 sm:p-3">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-ink-soft">
              <tr>
                {["Task", "Topik", "Prioritas", "Tenggat", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--neu-lo)]/40">
              {shown.map((t) => {
                const c = course(t.courseId);
                const late = t.status !== "done" && new Date(t.deadline) < now;
                return (
                  <tr key={t.id} className="transition-colors hover:bg-muted/60">
                    <td className={`px-4 py-3 font-medium ${t.status === "done" ? "text-ink-soft line-through" : ""}`}>{t.title}</td>
                    <td className="px-4 py-3">{c ? <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: c.color }} />{c.name}</span> : "-"}</td>
                    <td className="px-4 py-3"><Badge className={PRIORITY_TONE[t.priority]}>{PRIORITY_LABEL[t.priority]}</Badge></td>
                    <td className={`px-4 py-3 ${late ? "font-medium text-redink" : ""}`}>
                      {fmtDate(t.deadline)}, {fmtTime(t.deadline)}
                      {t.targetAt && <span className="mt-1 block text-xs text-ink-soft">Target pribadi {fmtDate(t.targetAt)}, {fmtTime(t.targetAt)}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <NativeSelect size="sm" className="w-32" value={t.status} onChange={(e) => move(t.id, e.target.value as TaskStatus)} aria-label={`Status ${t.title}`}>
                        {COLUMNS.map((s) => <NativeSelectOption key={s} value={s}>{STATUS_LABEL[s]}</NativeSelectOption>)}
                      </NativeSelect>
                    </td>
                    <td className="px-4 py-3 text-right"><Button variant="ghost" size="icon-sm" onClick={() => setEditing(t)} aria-label={`Ubah ${t.title}`}><Icon name="edit" size={16} /></Button></td>
                  </tr>
                );
              })}
              {shown.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-soft">Belum ada task di filter ini.</td></tr>}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "baru" ? "Tambah task" : "Ubah task"}>
        <TaskForm task={editing === "baru" || !editing ? undefined : editing} courses={courses} onDone={() => setEditing(null)} />
      </Modal>
      <Modal open={pasting} onClose={() => setPasting(false)} title="Tempel pengumuman" wide>
        <AutoFill courses={courses} onDone={() => setPasting(false)} />
      </Modal>
    </>
  );
}
