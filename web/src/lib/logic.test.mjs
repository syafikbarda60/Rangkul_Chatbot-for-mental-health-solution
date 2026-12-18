// Run: npm test   (node --test with type stripping; no test framework needed)
import { test } from "node:test";
import assert from "node:assert/strict";
import { isCrisis, normalize } from "./crisis.ts";
import { visibleScheduleBlocks, weekLoad } from "./workload.ts";
import { parseAnnouncement, parseWibDeadline, requestedTitle, requestsTaskAddition, statedDeadline } from "./autofill.ts";
import { autoBlocks, proposeBlocks, respond } from "./mock-ai.ts";
import { proposeTaskPlan } from "./server/schedule.ts";
import { checkIns } from "./notifications.ts";
import { lockedUntil, mapsUrl } from "./safety.ts";
import { streakDays, writingStreak } from "./format.ts";
import { passwordStrength } from "./strength.ts";
import { requestedTaskStatus, taskForStatusChange } from "./task-status.ts";
import { buildStreakStatus, dayKey, restoresUsedInMonth, slimeForStreak } from "./streak.ts";

test("upcoming study blocks follow the linked task status without deleting past or unrelated blocks", () => {
  const now = new Date("2026-12-09T12:00:00Z");
  const start = "2026-12-10T12:00:00Z";
  const end = "2026-12-10T13:00:00Z";
  const task = { id: "erd", status: "done" };
  const blocks = [
    { id: "erd-next", taskId: "erd", start, end },
    { id: "erd-past", taskId: "erd", start: "2026-12-08T12:00:00Z", end: "2026-12-08T13:00:00Z" },
    { id: "another", taskId: "essay", start, end },
    { id: "standalone", taskId: null, start, end },
  ];
  assert.deepEqual(visibleScheduleBlocks(blocks, [task, { id: "essay", status: "doing" }], now).map((b) => b.id),
    ["erd-past", "another", "standalone"]);
  assert.deepEqual(visibleScheduleBlocks(blocks, [{ ...task, status: "todo" }], now), blocks);
});

test("chat moves a task to the requested destination and keeps ambiguous references unresolved", () => {
  const a = { id: "a", title: "Laporan Statistika", status: "doing" };
  const b = { id: "b", title: "ERD sistem perpustakaan", status: "doing" };
  const request = "Itu bukannya udah Doing ya? Bisa minta tolong pindahkan ke To Do ga?";
  assert.equal(requestedTaskStatus(request), "todo");
  assert.equal(taskForStatusChange(request, [a, b], []), undefined);
  assert.equal(taskForStatusChange(request, [a], []), a);
  assert.equal(taskForStatusChange("pindahkan tugas dari Doing ke To Do", [a], []), a);
  assert.equal(taskForStatusChange("Pindahkan tugas ERD ke To do", [a, b], []), b);
  assert.equal(taskForStatusChange("Pindahkan tugas Geografi dari Doing ke To Do", [a], []), undefined);
  const latest = [{ id: "m", text: "Ini blok belajar yang diminta.", role: "assistant", card: { type: "schedule", blocks: [{ taskId: "b" }] } }];
  assert.equal(taskForStatusChange(request, [a, b], latest), b);
  assert.equal(requestedTaskStatus('Pindahkan "ERD sistem perpustakaan" dari Done ke Doing'), "doing");
  assert.equal(requestedTaskStatus("Tandai laporan itu selesai ya"), "done");
  assert.equal(requestedTaskStatus("Jangan pindahkan ke To Do"), null);
  assert.equal(requestedTaskStatus("Kalau aku pindahkan ke Done, hasilnya gimana?"), null);
});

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

test("password strength: too short, weak, medium, strong", () => {
  assert.equal(passwordStrength("abc12").label, "Terlalu pendek");
  assert.equal(passwordStrength("password123").label, "Lemah"); // common start
  assert.equal(passwordStrength("aaaaaaaaaa").label, "Lemah");
  assert.equal(passwordStrength("kucingoren").label, "Lemah"); // one kind of character
  assert.equal(passwordStrength("Kucingoren7").label, "Sedang");
  assert.equal(passwordStrength("Kucing-oren7").label, "Kuat");
  assert.equal(passwordStrength("kucing oren di atap 7").label, "Kuat"); // long and varied
});

test("writing streak counts only days with written words, and keeps the best run", () => {
  const now = new Date("2027-03-10T20:00:00");
  const j = (createdAt, content = "nulis") => ({ createdAt, content });
  const s = writingStreak([j("2027-03-10T08:00:00"), j("2027-03-09T08:00:00"), j("2027-03-08T08:00:00", "  "),
    j("2027-03-05T08:00:00"), j("2027-03-04T08:00:00"), j("2027-03-04T21:00:00"), j("2027-03-03T08:00:00"), j("2027-03-02T08:00:00")], now);
  assert.equal(s.current, 2); // the 8th was only a mood check-in, so the run stops there
  assert.equal(s.best, 4); // the 2nd to the 5th, two entries on the 4th count once
  assert.equal(s.wroteToday, true);
  assert.equal(s.next, 3);
  assert.deepEqual(s.week.map((d) => d.wrote), [true, true, false, false, false, true, true]); // the 4th to the 10th
  assert.equal(writingStreak([], now).next, 3);
});

test("chat task deadlines stay in the requested time zone and only clear commands auto-add", () => {
  const now = new Date("2026-12-09T18:00:00Z");
  const text = "Tolong tambahkan ke bagian tugas: Laporan. DL besok jam 21.00 WIB, matkul Biologi.";
  assert.equal(requestsTaskAddition(text), true);
  assert.equal(statedDeadline(text, now), "2026-12-11T14:00:00.000Z");
  assert.equal(parseWibDeadline("besok jam 21.00 WITA", now), "2026-12-11T13:00:00.000Z");
  assert.equal(parseWibDeadline("2026-02-30T21:00:00+07:00", now), null);
  assert.equal(requestsTaskAddition("Jangan tambahkan tugas yang ini."), false);
  assert.equal(requestsTaskAddition("Tolong buatkan tugas coding saya."), false);
});

test("autofill: a page or question range is not a date", () => {
  const today = new Date("2026-12-14T19:00:00");
  const [d] = parseAnnouncement("PR Matematika: latihan halaman 45 nomor 1-10, dikumpulkan Jumat pukul 07.00.", ["Matematika"], today);
  assert.equal(new Date(d.deadline).toDateString(), new Date("2026-12-18T07:00:00").toDateString()); // this Friday
  assert.equal(new Date(d.deadline).getHours(), 7);
  const [e] = parseAnnouncement("Kuis bab 3-4 tanggal 20/12 jam 10.00", [], today);
  assert.equal(new Date(e.deadline).getDate(), 20);
});

test("chat commands accept the word task as well as tugas", () => {
  assert.equal(requestsTaskAddition("Tolong tambahkan ke menu task: Laporan. DL besok jam 21.00 WIB."), true);
  assert.equal(requestsTaskAddition("Jangan tambahkan task yang ini."), false);
  assert.equal(respond("tambah task baru dong", { tasks: [], courses: [] }).category, "tambah_tugas");
  const a = { id: "a", title: "Laporan praktikum", status: "todo" };
  assert.equal(taskForStatusChange("pindahkan task laporan praktikum ke done", [a], []), a);
});

test("a lighter study plan splits heavy tasks, leaves breaks, and proposes an earlier target", () => {
  const now = new Date("2026-12-09T09:00:00Z");
  const deadline = "2026-12-12T15:00:00Z";
  const tasks = [{ id: "heavy", title: "Laporan", status: "todo", deadline, difficulty: "berat", estimateMinutes: 120 }];
  const existing = [{ taskId: "other", start: "2026-12-09T12:00:00Z", end: "2026-12-09T12:30:00Z" }];
  const plan = proposeTaskPlan(tasks, existing, now, { dailyMinutes: 90, lighter: true });
  assert.ok(plan.blocks.length >= 4);
  const minutesByDay = new Map([["2026-12-09", 30]]);
  for (const [i, block] of plan.blocks.entries()) {
    const minutes = (block.end - block.start) / 60000;
    assert.ok(minutes <= 30);
    const day = block.start.toISOString().slice(0, 10);
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + minutes);
    const previous = plan.blocks[i - 1] ?? existing[0];
    assert.ok(+block.start - +new Date(previous.end) >= 10 * 60000);
  }
  assert.ok([...minutesByDay.values()].every((minutes) => minutes <= 60));
  assert.equal(plan.targets.length, 1);
  assert.ok(Date.parse(plan.targets[0].at) < Date.parse(deadline));
  assert.equal(tasks[0].deadline, deadline);
  const partial = proposeTaskPlan([{ ...tasks[0], deadline: "2026-12-09T13:00:00Z" }], existing, now, { lighter: true });
  assert.ok(partial.blocks.length);
  assert.equal(partial.targets.length, 0);
});

test("autofill: school wording, a mapel subject and an ulangan priority", () => {
  const today = new Date("2027-03-10T09:00:00");
  const [d] = parseAnnouncement("Ulangan harian bab 2, mapel IPA, besok jam 07.00", [], today);
  assert.equal(d.courseName, "IPA");
  assert.equal(d.priority, "tinggi");
  const [ex] = parseAnnouncement("PR Matematika: latihan halaman 45 nomor 1-10, dikumpulkan Jumat pukul 07.00.", ["Matematika"], today);
  assert.equal(ex.courseName, "Matematika");
  assert.ok(ex.deadline);
});

const WIB = "Asia/Jakarta";
// 09:00 WIB on the given December 2026 day, as a UTC instant.
const wib = (day, hour = 9) => new Date(Date.UTC(2026, 11, day, hour - 7, 0, 0));

test("streak: consecutive journal days grow the count, gaps break it", () => {
  const now = wib(10, 15); // Dec 10 15:00 WIB
  const s = buildStreakStatus({ journalAts: [wib(8), wib(9), wib(10)], now, tz: WIB });
  assert.equal(s.state, "active");
  assert.equal(s.count, 3);
  assert.equal(s.todayWritten, true);
  assert.equal(s.milestone, true);
  assert.equal(s.slime.mood, "Excited");
  const gapped = buildStreakStatus({ journalAts: [wib(6), wib(7), wib(10)], now, tz: WIB });
  assert.equal(gapped.state, "active");
  assert.equal(gapped.count, 1);
});

test("streak: a quiet today is at-risk, two quiet days end it with a restore window", () => {
  const atRisk = buildStreakStatus({ journalAts: [wib(8), wib(9)], now: wib(10, 15), tz: WIB });
  assert.equal(atRisk.state, "at-risk");
  assert.equal(atRisk.count, 2);
  assert.equal(atRisk.todayWritten, false);
  const ended = buildStreakStatus({ journalAts: [wib(7)], now: wib(10, 9), tz: WIB });
  assert.equal(ended.state, "ended");
  assert.equal(ended.count, 0);
  assert.equal(ended.lastStreak, 1);
  assert.equal(ended.endedAt, "2026-12-08T17:00:00.000Z"); // start of Dec 9 WIB
  assert.equal(ended.restoreDeadline, "2026-12-10T17:00:00.000Z");
  assert.equal(ended.restoreEligible, true);
  assert.equal(ended.restoresLeft, 2);
  const expired = buildStreakStatus({ journalAts: [wib(7)], now: wib(12, 9), tz: WIB });
  assert.equal(expired.state, "ended");
  assert.equal(expired.restoreEligible, false);
});

test("streak: restores are capped per calendar month", () => {
  const used = restoresUsedInMonth([wib(2), wib(5)], wib(10), WIB);
  assert.equal(used, 2);
  const s = buildStreakStatus({ journalAts: [wib(7)], restoreAts: [wib(2), wib(5)], now: wib(10, 9), tz: WIB });
  assert.equal(s.restoresLeft, 0);
  assert.equal(s.restoreEligible, false);
  const lastMonth = buildStreakStatus({ journalAts: [wib(7)], restoreAts: [new Date(Date.UTC(2026, 10, 28, 2))], now: wib(10, 9), tz: WIB });
  assert.equal(lastMonth.restoresUsedThisMonth, 0);
  assert.equal(lastMonth.restoreEligible, true);
});

test("streak: day boundaries follow the given timezone, slime stays supportive", () => {
  assert.equal(dayKey("2026-12-09T18:00:00.000Z", WIB), "2026-12-10"); // 01:00 WIB
  assert.equal(dayKey("2026-12-09T18:00:00.000Z", "UTC"), "2026-12-09");
  assert.equal(dayKey("2026-12-09T18:00:00.000Z", "Bukan/Zona"), "2026-12-10"); // invalid tz falls back
  assert.equal(slimeForStreak(0, "ended").mood, "Empathy");
  assert.equal(slimeForStreak(30, "active").mood, "Celebrate");
  assert.equal(slimeForStreak(0, "none").mood, "Idle");
  const empty = buildStreakStatus({ journalAts: [], now: wib(10), tz: WIB });
  assert.equal(empty.state, "none");
  assert.equal(empty.count, 0);
});

test("help directory: nearest first, city centre stands in for an unknown spot", async () => {
  const { places, nearest, directionsUrl, fmtKm } = await import("./help.ts");
  const city = (slug, lat, lng, services) => ({ slug, name: slug, province: "P", psychologists: 1, lat, lng, sourceUrl: "", checkedAt: "", services });
  const svc = (id, lat, lng, mapsUrl = null) => ({ id, name: id, kind: "rumah_sakit", address: null, phone: null, mapsUrl, lat, lng });
  const all = places([
    city("semarang", -6.99, 110.42, [svc("rs-a", -6.98, 110.41), svc("rs-b", null, null)]),
    city("jakarta", -6.2, 106.82, [svc("rs-c", -6.21, 106.8, "https://goo.gl/maps/x")]),
    city("nowhere", null, null, [svc("rs-d", null, null)]),
  ]);
  const near = nearest(all, { lat: -6.981, lng: 110.409 });
  assert.deepEqual(near.map((p) => p.id), ["rs-a", "rs-b", "rs-c"]); // rs-d has no position at all
  assert.equal(near[1].approx, true);
  assert.ok(near[2].km > 300 && near[2].km < 500);
  assert.equal(directionsUrl(near[2]), "https://goo.gl/maps/x");
  assert.match(directionsUrl(near[0]), /destination=-6.98,110.41/);
  assert.match(directionsUrl(near[1]), /search\/\?api=1&query=rs-b%2C%20semarang/);
  assert.equal(fmtKm(0.42), "420 m");
  assert.equal(fmtKm(3.25), "3,3 km");
});

test("chat fallback: task title without a comma", () => {
  assert.equal(requestedTitle("Tolong tambah tugas: presentasi kelompok Biologi hari Kamis jam 10.00"), "presentasi kelompok Biologi");
  assert.equal(requestedTitle("tambah tugas laporan fisika, deadline besok"), "laporan fisika");
  assert.equal(requestedTitle("tugas: rangkuman bab 2 besok jam 9"), "rangkuman bab 2");
  assert.equal(requestedTitle("tambah tugas esai sejarah"), "esai sejarah");
  assert.equal(requestedTitle("ada tugas dong"), null);
});
