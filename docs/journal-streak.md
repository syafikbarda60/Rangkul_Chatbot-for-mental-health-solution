# Journal streak — team guide (backend cleared)

Streak jurnal ala TikTok, edisi gentle: hari kalender berurutan dengan ≥1 jurnal. Backend selesai — dokumen ini untuk tiga peran: Frontend, DevOps, dan BE yang merawat.

## How it works (semua peran baca ini)

Menulis jurnal hari ini → `GET /api/streak` melaporkan `active` + count. Besok belum nulis → `at-risk` (peringatan lembut, cukup tulis hari ini, tanpa pakai jatah). Lusa masih sepi → `ended`, lalu 48 jam untuk `POST /api/streak/restore` (jatah 2/bulan, satu kali per streak yang putus). Angka kembali 0 setelah itu — tidak ada penalti lain, tidak ada nada menyalahkan di mana pun.

## Frontend

### Ambil status

`GET /api/streak?tz=Asia/Jakarta` → `{ streak, tz }`. `tz` opsional (zona perangkat idealnya); nilai tak valid jatuh ke `Asia/Jakarta`. Contoh respons:

```json
{
  "streak": {
    "state": "at-risk",
    "count": 4,
    "lastJournalDay": "2026-12-13",
    "lastJournalAt": "2026-12-13T02:00:00.000Z",
    "todayWritten": false,
    "lastStreak": 0,
    "endedAt": null,
    "restoreDeadline": null,
    "restoresUsedThisMonth": 0,
    "restoresLeft": 2,
    "restoreEligible": false,
    "milestone": false,
    "slime": { "mood": "Listening", "line": "Satu baris hari ini menjaga streak-mu tetap hidup." }
  },
  "tz": "Asia/Jakarta"
}
```

### Tampilkan sesuai state

| `state` | Arti | Saran UI |
| --- | --- | --- |
| `active` | hari ini sudah nulis | badge api + `count`; jika `milestone` true, rayakan (3, 7, 14, 30, 100) |
| `at-risk` | kemarin nulis, hari ini belum | pengingat lembut + CTA "Tulis hari ini" ke `/jurnal` |
| `ended` | putus ≥2 hari | jika `restoreEligible`, tampilkan tombol pulihkan ("Terakhir `lastStreak` hari — `restoresLeft` kesempatan bulan ini"); jika tidak, ajak mulai lagi tanpa rasa bersalah |
| `none` | belum pernah nulis | ajakan mulai, pakai `slime.line` |

### Pulihkan

`POST /api/streak/restore?tz=...` → `201 { streak }` (kembali `at-risk` dengan count pulih + `restored: true`). Error: `409` masih berjalan/sudah dipulihkan, `400` waktu habis, `403` jatah habis — tampilkan pesannya apa adanya.

### Slime

`streak.slime.mood` selalu salah satu `SlimeMood` (`lib/emotion.ts`) — teruskan langsung ke `<Slime>`, tanpa mapping: `Idle` (belum mulai), `Happy`/`Excited`/`Dance`/`Celebrate` (tier 1-2/3-6/7-29/30+), `Listening` (at-risk), `Empathy` (ended). `slime.line` copy Indonesia siap tampil.

### Notifikasi

`GET /api/notifications?tz=...` ikut mengembalikan tiga entri baru, semua `tone` info/ok (tidak pernah warn): `jstreak-<count>` saat milestone, `jstreak-risk-<hari>` saat at-risk, `jstreak-restore-<hari-terakhir>` saat layak pulih. Prefix `jstreak-` sengaja beda dari `streak-` lama (peringatan mood berat) agar tidak tabrakan.

### Jangan

- Jangan hitung streak di client — satu-satunya sumber kebenaran adalah API (batas hari ikut `tz`).
- Jangan import `src/lib/streak*.ts` dari file `"use client"` (server-only).
- Jangan ubah tone/copy streak jadi menekan — lihat aturan gentle di bawah.

### Tes lokal

`POST /api/journals` selalu memakai waktu server, jadi untuk menguji `at-risk`/`ended`/restore, mundurkan `createdAt` lewat `npx prisma studio` (atau seed manual), lalu panggil `GET /api/streak`.

## DevOps

- Tidak ada env var baru.
- Migrasi `web/prisma/migrations/20261214000001_journal_streak/migration.sql` — tabel baru `streak_restores`, tanpa ubah data lama. Apply: `npx prisma migrate dev` (lokal, DB harus nyala) / `npx prisma migrate deploy` + `npx prisma db seed` (prod).
- Verify: `npx prisma validate`, `npx tsc --noEmit`, `npm test`, `npm run build` — route `ƒ /api/streak` dan `ƒ /api/streak/restore` harus muncul di output build.

## BE notes (yang merawat)

- Logika murni di `src/lib/streak.ts` (batas hari via `Intl` + `tz`, tanpa dependensi baru); query DB di `src/lib/streak-query.ts`; 4 tes di `src/lib/logic.test.mjs` (`npm test`, kini 16 tes).
- Aturan inti: 1 hari sepi = `at-risk`, 2 hari sepi = `ended` di awal hari ketiga (zona `tz`), deadline = ended + 48 jam; jatah 2/bulan kalender (zona `tz`); satu streak putus hanya bisa dipulihkan sekali (dicek via baris restore setelah `endedAt`).
- Aturan gentle (jangan dilanggar): copy selalu suportif, penalti maksimal angka 0, streak tidak pernah memicu `tone: warn` atau path krisis.

## Follow-up (bukan scope backend ini)

Badge di halaman Jurnal/Dashboard, rayakan milestone dengan Slime, dan pengingat push — frontend memutuskan setelah kontrak ini dipakai.
