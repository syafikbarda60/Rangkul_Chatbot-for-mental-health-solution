"use client";
import { useState } from "react";
import { btn, Field, input } from "./ui";
import { toLocalInput } from "@/lib/format";
import { act, uid, type State } from "@/lib/store";
import type { Priority, Task, TaskStatus } from "@/lib/types";

const PALETTE = ["#3346d3", "#1f6e4c", "#b0548a", "#c77a12", "#0f7b8a", "#7b4fd0", "#a2452f"];
export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", doing: "Doing", done: "Done" };
export const PRIORITY_LABEL: Record<Priority, string> = { tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah" };

/** Finds a course by name (case-insensitive) or creates it with the next palette color. */
export function courseIdFor(s: State, name: string): string | null {
  const clean = name.trim();
  if (!clean) return null;
  const found = s.courses.find((c) => c.name.toLowerCase() === clean.toLowerCase());
  if (found) return found.id;
  const c = { id: uid(), name: clean, color: PALETTE[s.courses.length % PALETTE.length] };
  s.courses.push(c);
  return c.id;
}

export function TaskForm({ task, courses, onDone }: { task?: Task; courses: State["courses"]; onDone: () => void }) {
  const [tomorrow] = useState(() => {
    const d = new Date(Date.now() + 864e5);
    d.setHours(23, 59, 0, 0);
    return d;
  });

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    act((s) => {
      const data = {
        title: String(f.get("title")).trim(),
        courseId: courseIdFor(s, String(f.get("course"))),
        priority: f.get("priority") as Priority,
        status: f.get("status") as TaskStatus,
        deadline: new Date(String(f.get("deadline"))).toISOString(),
        description: String(f.get("description")).trim() || undefined,
      };
      const existing = task && s.tasks.find((t) => t.id === task.id);
      if (existing) Object.assign(existing, data);
      else s.tasks.push({ ...data, id: uid(), source: "manual", createdAt: new Date().toISOString() });
    });
    onDone();
  }

  function remove() {
    if (!task || !confirm(`Hapus tugas "${task.title}"?`)) return;
    act((s) => {
      s.tasks = s.tasks.filter((t) => t.id !== task.id);
      s.blocks = s.blocks.filter((b) => b.taskId !== task.id);
    });
    onDone();
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Judul tugas"><input name="title" required maxLength={120} defaultValue={task?.title} className={input} placeholder="Laporan praktikum bab 3" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mata kuliah" hint="Ketik nama baru untuk menambah mata kuliah.">
          <input name="course" list="course-list" defaultValue={courses.find((c) => c.id === task?.courseId)?.name} className={input} placeholder="Basis Data" />
          <datalist id="course-list">{courses.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        </Field>
        <Field label="Tenggat"><input name="deadline" type="datetime-local" required defaultValue={toLocalInput(task?.deadline ?? tomorrow.toISOString())} className={input} /></Field>
        <Field label="Prioritas">
          <select name="priority" defaultValue={task?.priority ?? "sedang"} className={input}>
            {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={task?.status ?? "todo"} className={input}>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Catatan"><textarea name="description" rows={3} defaultValue={task?.description} className={input} placeholder="Format, tempat pengumpulan, anggota kelompok..." /></Field>
      <div className="flex flex-wrap justify-between gap-2 pt-2">
        {task ? <button type="button" onClick={remove} className={`${btn.quiet} text-redink hover:bg-redink-wash hover:text-redink`}>Hapus tugas</button> : <span />}
        <div className="flex gap-2">
          <button type="button" onClick={onDone} className={btn.ghost}>Batal</button>
          <button className={btn.primary}>{task ? "Simpan perubahan" : "Tambah tugas"}</button>
        </div>
      </div>
    </form>
  );
}
