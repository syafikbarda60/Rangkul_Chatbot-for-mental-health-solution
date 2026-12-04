"use client";
import { useState } from "react";
import { Icon } from "./Icon";
import { courseIdFor, PRIORITY_LABEL } from "./TaskForm";
import { btn, input } from "./ui";
import { parseAnnouncement, type TaskDraft } from "@/lib/autofill";
import { toLocalInput } from "@/lib/format";
import { act, uid, type State } from "@/lib/store";
import type { Priority } from "@/lib/types";

const EXAMPLE = `Tugas Basis Data: buat ERD sistem perpustakaan, dikumpulkan Jumat pukul 23.59 via LMS.

Laporan praktikum Statistika bab uji-t dikumpulkan besok jam 21.00`;

/** Paste an announcement, review what was read, then save. Nothing is stored before "Simpan". */
export function AutoFill({ courses, onDone }: { courses: State["courses"]; onDone: () => void }) {
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<(TaskDraft & { keep: boolean })[] | null>(null);
  const [reading, setReading] = useState(false);

  function read() {
    setReading(true);
    // ponytail: short pause stands in for the AI call latency; the route handler replaces this.
    setTimeout(() => {
      setDrafts(parseAnnouncement(text, courses.map((c) => c.name)).map((d) => ({ ...d, keep: true })));
      setReading(false);
    }, 700);
  }

  const edit = (i: number, patch: Partial<TaskDraft & { keep: boolean }>) =>
    setDrafts((ds) => ds!.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  function save() {
    const fallback = new Date(Date.now() + 3 * 864e5).toISOString();
    act((s) => {
      for (const d of drafts!.filter((x) => x.keep && x.title.trim())) {
        s.tasks.push({
          id: uid(), title: d.title.trim(), courseId: courseIdFor(s, d.courseName ?? ""), priority: d.priority,
          status: "todo", deadline: d.deadline ?? fallback, description: d.description, source: "ai", createdAt: new Date().toISOString(),
        });
      }
    });
    onDone();
  }

  if (!drafts) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-soft">Tempel teks pengumuman dari dosen, LMS, atau grup kelas. Pisahkan beberapa tugas dengan baris kosong.</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} maxLength={4000} className={input} placeholder={EXAMPLE} aria-label="Teks pengumuman" />
        <div className="flex flex-wrap justify-between gap-2">
          <button type="button" onClick={() => setText(EXAMPLE)} className={btn.quiet}>Pakai contoh</button>
          <button onClick={read} disabled={text.trim().length < 5 || reading} className={btn.primary}>
            <Icon name="spark" size={18} /> {reading ? "Membaca..." : "Ubah jadi tugas"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">Periksa hasil bacaan Rangkul. Ubah yang kurang tepat, lalu simpan.</p>
      {drafts.map((d, i) => (
        <fieldset key={i} className={`space-y-3 rounded-2xl border p-4 ${d.keep ? "border-pen/40 bg-pen-wash/40" : "border-line opacity-60"}`}>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={d.keep} onChange={(e) => edit(i, { keep: e.target.checked })} className="size-4 accent-pen" />
            Simpan tugas ini
          </label>
          <input value={d.title} onChange={(e) => edit(i, { title: e.target.value })} className={input} aria-label="Judul tugas" />
          <div className="grid gap-3 sm:grid-cols-3">
            <input value={d.courseName ?? ""} onChange={(e) => edit(i, { courseName: e.target.value })} list="course-list-af" className={input} placeholder="Mata kuliah" aria-label="Mata kuliah" />
            <input
              type="datetime-local"
              value={d.deadline ? toLocalInput(d.deadline) : ""}
              onChange={(e) => edit(i, { deadline: e.target.value ? new Date(e.target.value).toISOString() : null })}
              className={input}
              aria-label="Tenggat"
            />
            <select value={d.priority} onChange={(e) => edit(i, { priority: e.target.value as Priority })} className={input} aria-label="Prioritas">
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          {!d.deadline && <p className="text-xs font-semibold text-redink">Tenggat tidak terbaca. Isi manual, atau akan diset 3 hari lagi.</p>}
        </fieldset>
      ))}
      <datalist id="course-list-af">{courses.map((c) => <option key={c.id} value={c.name} />)}</datalist>
      <div className="flex justify-between gap-2">
        <button onClick={() => setDrafts(null)} className={btn.ghost}>Ubah teks</button>
        <button onClick={save} disabled={!drafts.some((d) => d.keep)} className={btn.primary}>
          Simpan {drafts.filter((d) => d.keep).length} tugas
        </button>
      </div>
    </div>
  );
}
