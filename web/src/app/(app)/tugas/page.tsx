"use client";
import { useState } from "react";
import { AutoFill } from "@/components/AutoFill";
import { Icon } from "@/components/Icon";
import { PRIORITY_LABEL, STATUS_LABEL, TaskForm } from "@/components/TaskForm";
import { btn, Modal, PageHeader, panel } from "@/components/ui";
import { dueLabel, fmtDate, fmtTime } from "@/lib/format";
import { act, useRangkul } from "@/lib/store";
import type { Task, TaskStatus } from "@/lib/types";

const COLUMNS: TaskStatus[] = ["todo", "doing", "done"];
const PRIORITY_TONE = { tinggi: "bg-redink-wash text-redink", sedang: "bg-stabilo-wash text-[#7a6a00]", rendah: "bg-paper text-ink-soft" };

export default function Tugas() {
  const { tasks, courses } = useRangkul();
  const [view, setView] = useState<"board" | "tabel">("board");
  const [filter, setFilter] = useState<string>("semua");
  const [editing, setEditing] = useState<Task | "baru" | null>(null);
  const [pasting, setPasting] = useState(false);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);

  const shown = tasks
    .filter((t) => filter === "semua" || t.courseId === filter)
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline));
  const course = (id: string | null) => courses.find((c) => c.id === id);
  const move = (id: string, status: TaskStatus) => act((s) => { const t = s.tasks.find((x) => x.id === id); if (t) t.status = status; });
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Tugas"
        lead="Semua tenggat di satu tempat. Seret kartu untuk mengubah status."
        actions={
          <>
            <button onClick={() => setPasting(true)} className={btn.ghost}><Icon name="paste" size={18} /> Tempel pengumuman</button>
            <button onClick={() => setEditing("baru")} className={btn.primary}><Icon name="plus" size={18} /> Tambah tugas</button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter mata kuliah">
          {[{ id: "semua", name: "Semua", color: "" }, ...courses].map((c) => (
            <button
              key={c.id}
              onClick={() => setFilter(c.id)}
              aria-pressed={filter === c.id}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold ${filter === c.id ? "border-ink bg-ink text-white" : "border-line bg-sheet text-ink-soft hover:border-ink/30"}`}
            >
              {c.color && <span className="size-2.5 rounded-full" style={{ background: c.color }} />}
              {c.name}
            </button>
          ))}
        </div>
        <div className="flex rounded-full border border-line bg-sheet p-1" role="group" aria-label="Tampilan">
          {(["board", "tabel"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize ${view === v ? "bg-pen text-white" : "text-ink-soft"}`}>
              <Icon name={v === "board" ? "board" : "table"} size={16} /> {v}
            </button>
          ))}
        </div>
      </div>

      {view === "board" ? (
        <div className="grid gap-4 md:grid-cols-3">
          {COLUMNS.map((col) => {
            const items = shown.filter((t) => t.status === col);
            return (
              <section
                key={col}
                aria-label={STATUS_LABEL[col]}
                onDragOver={(e) => { e.preventDefault(); setDragOver(col); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => { move(e.dataTransfer.getData("text/plain"), col); setDragOver(null); }}
                className={`rounded-3xl p-3 transition-colors ${dragOver === col ? "bg-pen-wash ring-2 ring-pen/30" : "bg-line/35"}`}
              >
                <h2 className="flex items-center justify-between px-2 pb-3 pt-1 font-display text-lg font-bold">
                  {STATUS_LABEL[col]} <span className="text-sm font-semibold text-ink-soft">{items.length}</span>
                </h2>
                <ul className="space-y-2.5">
                  {items.map((t) => {
                    const c = course(t.courseId);
                    const late = t.status !== "done" && new Date(t.deadline) < now;
                    return (
                      <li
                        key={t.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
                        className="group cursor-grab rounded-2xl border border-line bg-sheet p-3.5 active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button onClick={() => setEditing(t)} className={`text-left font-semibold leading-snug hover:text-pen ${t.status === "done" ? "text-ink-soft line-through" : ""}`}>{t.title}</button>
                          {t.source === "ai" && <span title="Dibuat dari pengumuman" className="text-pen"><Icon name="spark" size={16} /></span>}
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                          {c && <span className="rounded-md px-2 py-0.5 text-white" style={{ background: c.color }}>{c.name}</span>}
                          <span className={`rounded-md px-2 py-0.5 ${PRIORITY_TONE[t.priority]}`}>{PRIORITY_LABEL[t.priority]}</span>
                          <span className={`ml-auto ${late ? "text-redink" : "text-ink-soft"}`}>{t.status === "done" ? fmtDate(t.deadline) : dueLabel(t.deadline)}</span>
                        </div>
                        {/* Keyboard and touch alternative to dragging */}
                        <select
                          value={t.status}
                          onChange={(e) => move(t.id, e.target.value as TaskStatus)}
                          aria-label={`Status ${t.title}`}
                          className="mt-2.5 w-full rounded-lg border border-line bg-paper px-2 py-1 text-xs font-semibold text-ink-soft md:hidden md:group-focus-within:block"
                        >
                          {COLUMNS.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                        </select>
                      </li>
                    );
                  })}
                  {items.length === 0 && <li className="rounded-2xl border border-dashed border-ink/15 px-3 py-6 text-center text-sm text-ink-soft">Seret tugas ke sini</li>}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className={`${panel} overflow-x-auto`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-ink-soft">
              <tr>
                {["Tugas", "Mata kuliah", "Prioritas", "Tenggat", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((t) => {
                const c = course(t.courseId);
                const late = t.status !== "done" && new Date(t.deadline) < now;
                return (
                  <tr key={t.id} className="hover:bg-paper">
                    <td className={`px-4 py-3 font-semibold ${t.status === "done" ? "text-ink-soft line-through" : ""}`}>{t.title}</td>
                    <td className="px-4 py-3">{c ? <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: c.color }} />{c.name}</span> : "-"}</td>
                    <td className="px-4 py-3"><span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${PRIORITY_TONE[t.priority]}`}>{PRIORITY_LABEL[t.priority]}</span></td>
                    <td className={`px-4 py-3 ${late ? "font-semibold text-redink" : ""}`}>{fmtDate(t.deadline)}, {fmtTime(t.deadline)}</td>
                    <td className="px-4 py-3">
                      <select value={t.status} onChange={(e) => move(t.id, e.target.value as TaskStatus)} aria-label={`Status ${t.title}`} className="rounded-lg border border-line bg-sheet px-2 py-1 font-semibold">
                        {COLUMNS.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right"><button onClick={() => setEditing(t)} className={btn.quiet} aria-label={`Ubah ${t.title}`}><Icon name="edit" size={16} /></button></td>
                  </tr>
                );
              })}
              {shown.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-soft">Belum ada tugas di filter ini.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "baru" ? "Tambah tugas" : "Ubah tugas"}>
        <TaskForm task={editing === "baru" || !editing ? undefined : editing} courses={courses} onDone={() => setEditing(null)} />
      </Modal>
      <Modal open={pasting} onClose={() => setPasting(false)} title="Tempel pengumuman" wide>
        <AutoFill courses={courses} onDone={() => setPasting(false)} />
      </Modal>
    </>
  );
}
