// Run: npm test   (node --test with type stripping; no test framework needed)
import { test } from "node:test";
import assert from "node:assert/strict";
import { isCrisis, normalize } from "./crisis.ts";
import { weekLoad } from "./workload.ts";
import { parseAnnouncement } from "./autofill.ts";
import { autoBlocks, proposeBlocks, respond } from "./mock-ai.ts";
import { checkIns } from "./notifications.ts";
import { lockedUntil, mapsUrl } from "./safety.ts";
import { streakDays } from "./format.ts";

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

test("emotion: the slime mirrors what the student wrote", async () => {
  const { feel } = await import("./emotion.ts");
  const cases = {
    "aku cemas banget besok presentasi": "Calm_Breathing",
    "sedih, nilai uts jelek": "Empathy",
    "capek begadang terus": "Sleepy",
    "deadline numpuk bikin pusing": "Worried",
    "makasih ya rangkul": "Love",
    "aku lulus sidang!!": "Celebrate",
    "akhirnya lega": "Happy",
    "aku tidak senang hari ini": "Empathy",
    "belum lulus juga": "Empathy",
    "aku pengen mati aja": "Worried",
    "halo": "Greet",
    "aku butuh dipeluk": "Hug",
    "ngantuk banget": "Yawn",
    "hore tugasnya kelar": "Dance",
    "hehe ini rahasia ya": "Wink",
    "tadi makan siang nasi goreng": "Listening",
    "selamat malam rangkul": "Greet",
    "aku ke perpustakaan": "Listening",
    "": "Idle",
  };
  for (const [text, mood] of Object.entries(cases)) assert.equal(feel(text).mood, mood, text);
});

test("safety: the chat pause holds until its time, and help links stay on maps", () => {
  const now = new Date("2027-03-01T10:00:00");
  assert.ok(lockedUntil({ chatLockUntil: "2027-03-01T10:20:00" }, now));
  assert.equal(lockedUntil({ chatLockUntil: "2027-03-01T09:59:00" }, now), null);
  assert.equal(lockedUntil({ chatLockUntil: null }, now), null);
  assert.equal(mapsUrl("rumah sakit jiwa"), "https://www.google.com/maps/search/rumah%20sakit%20jiwa+terdekat");
  assert.equal(mapsUrl("psikolog", { lat: -6.200001, lng: 106.816666 }), "https://www.google.com/maps/search/psikolog/@-6.2000,106.8167,14z");
});


test("auto plan: open tasks without a block ahead get one; missed blocks are planned again", () => {
  const now = new Date("2027-03-01T08:00:00");
  const task = (id, due) => ({ id, courseId: null, title: id, status: "todo", priority: "sedang", deadline: due, source: "manual", createdAt: "2027-02-20T00:00:00" });
  const tasks = [task("a", "2027-03-04T23:59:00"), task("b", "2027-03-05T23:59:00")];
  const missed = { id: "m", taskId: "a", title: "a", start: "2027-02-28T19:00:00", end: "2027-02-28T20:30:00", createdBy: "ai" };
  const ahead = { id: "x", taskId: "b", title: "b", start: "2027-03-02T19:00:00", end: "2027-03-02T20:30:00", createdBy: "ai" };
  const out = autoBlocks(tasks, [missed, ahead], now);
  assert.deepEqual(out.map((b) => b.taskId), ["a"]);
  assert.equal(out[0].auto, true);
  assert.deepEqual(autoBlocks(tasks, [missed, ahead, { ...out[0], id: "n" }], now), []);
});

test("check-ins: aftercare, heavy streak, daily mood and a quiet spell", () => {
  const now = new Date("2027-03-10T10:00:00");
  const j = (id, mood, at) => ({ id, content: "", mood, createdAt: at });
  const ids = (s) => checkIns({ journals: [], sessions: [], lastCrisisAt: null, ...s }, now).map((n) => n.id.split("-")[0]);
  assert.deepEqual(ids({ lastCrisisAt: "2027-03-09T20:00:00", journals: [j("1", "biasa", "2027-03-10T08:00:00")] }), ["aftercare"]);
  assert.deepEqual(ids({ lastCrisisAt: "2027-03-10T09:00:00", journals: [j("1", "biasa", "2027-03-10T08:00:00")] }), []);
  const heavy = [j("1", "berat", "2027-03-10T08:00:00"), j("2", "lelah", "2027-03-09T08:00:00"), j("3", "berat", "2027-03-08T08:00:00")];
  assert.deepEqual(ids({ journals: heavy }), ["streak"]);
  assert.deepEqual(ids({ journals: [j("1", "cerah", "2027-03-05T08:00:00")] }), ["checkin", "quiet"]);
});

test("mood streak: counts back from today, or from yesterday while today is empty", () => {
  const now = new Date("2027-03-10T20:00:00");
  assert.equal(streakDays(["2027-03-10T08:00:00", "2027-03-09T22:00:00", "2027-03-08T07:00:00", "2027-03-06T07:00:00"], now), 3);
  assert.equal(streakDays(["2027-03-09T08:00:00", "2027-03-08T08:00:00"], now), 2); // today not written yet
  assert.equal(streakDays(["2027-03-07T08:00:00"], now), 0);
  assert.equal(streakDays([], now), 0);
});
