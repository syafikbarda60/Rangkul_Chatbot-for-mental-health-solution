// Run: npm test   (node --test with type stripping; no test framework needed)
import { test } from "node:test";
import assert from "node:assert/strict";
import { isCrisis, normalize } from "./crisis.ts";
import { weekLoad } from "./workload.ts";
import { parseAnnouncement } from "./autofill.ts";
import { proposeBlocks, respond } from "./mock-ai.ts";

test("crisis: catches plain, slang, leet and stretched phrasing", () => {
  for (const msg of [
    "aku ingin mati saja",
    "pengen mati rasanya",
    "kepikiran bundir terus",
    "b*nuh d1r1",
    "aku udah ga kuat hidup",
    "mau matiiii",
    "Aku pengen mengakhiri hidup.",
    "kadang aku menyakiti diri sendiri",
    "gak mau hidup lagi",
  ]) assert.ok(isCrisis(msg) || isCrisis(msg.replace("*", "u")), msg);
});

test("crisis: ordinary stress talk does not trigger", () => {
  for (const msg of [
    "tugas basis data bikin mati gaya",
    "deadline numpuk, capek banget",
    "aku mau matikan laptop dulu",
    "lagi sedih karena nilai jelek",
  ]) assert.equal(isCrisis(msg), false, msg);
});

test("normalize collapses letters and maps slang", () => {
  assert.equal(normalize("Nggak KUATTT"), "tidak kuat");
});

const today = new Date(2026, 11, 5, 9); // Saturday
const task = (days, priority = "sedang", status = "todo") => ({
  id: String(Math.random()), courseId: null, title: "t", status, priority, source: "manual", createdAt: "",
  deadline: new Date(2026, 11, 5 + days, 23, 59).toISOString(),
});

test("workload: empty week is light, piled-up week is heavy", () => {
  assert.equal(weekLoad([], today).level, "ringan");
  const heavy = weekLoad([task(1), task(1), task(1, "tinggi"), task(3), task(-1), task(5, "rendah", "done")], today);
  assert.equal(heavy.level, "berat");
  assert.equal(heavy.overdue.length, 1);
  assert.equal(heavy.busiest.tasks.length, 3);
});

test("autofill: reads title, course, date and time", () => {
  const [d] = parseAnnouncement(
    "Tugas Basis Data: buat ERD sistem perpustakaan, dikumpulkan Jumat 11 Desember 2026 pukul 21.00 via LMS.",
    ["Basis Data", "Statistika"],
    today,
  );
  assert.equal(d.title, "Buat ERD sistem perpustakaan");
  assert.equal(d.courseName, "Basis Data");
  const due = new Date(d.deadline);
  assert.deepEqual([due.getFullYear(), due.getMonth(), due.getDate(), due.getHours()], [2026, 11, 11, 21]);
});

test("autofill: relative days and multiple paragraphs", () => {
  const drafts = parseAnnouncement("Laporan praktikum Statistika dikumpulkan besok\n\nKuis UTS hari Senin jam 8", ["Statistika"], today);
  assert.equal(drafts.length, 2);
  assert.equal(new Date(drafts[0].deadline).getDate(), 6);
  assert.equal(drafts[0].priority, "tinggi");
  assert.equal(new Date(drafts[1].deadline).getDate(), 7);
  assert.equal(new Date(drafts[1].deadline).getHours(), 8);
});

test("schedule: evening slots before each deadline, never odd hours", () => {
  const now = new Date(2026, 11, 5, 4, 22); // Saturday 04:22
  const taken = [{ id: "x", taskId: null, title: "ERD", start: new Date(2026, 11, 6, 19).toISOString(), end: new Date(2026, 11, 6, 21).toISOString(), createdBy: "ai" }];
  const tasks = [task(2), task(2), task(2)].map((t, i) => ({ ...t, title: `T${i}` }));
  const blocks = proposeBlocks(tasks, taken, now);
  assert.equal(blocks.length, 3);
  for (const b of blocks) {
    const s = new Date(b.start);
    assert.ok([19, 20].includes(s.getHours()), b.start);
    assert.ok(new Date(b.end) <= new Date(tasks[0].deadline));
    assert.ok(!(s < new Date(taken[0].end) && new Date(b.end) > new Date(taken[0].start)), "overlaps taken block");
  }
  assert.equal(new Set(blocks.map((b) => b.start)).size, 3);
});

test("chat: crisis gets the hotline card, off-topic gets a refusal", () => {
  const ctx = { tasks: [], blocks: [], courses: [] };
  assert.equal(respond("aku pengen bundir", ctx).card?.type, "crisis");
  assert.equal(respond("tolong buatin kode python buat tugasku", ctx).category, "di_luar_topik");
  assert.equal(respond("kamu psikolog ya?", ctx).category, "di_luar_topik");
  assert.equal(respond("tolong bantu bagi waktu", ctx).category, "atur_tugas");
});
