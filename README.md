# Rangkul

Web app pendamping mahasiswa: tugas, kalender, jurnal, dan teman curhat AI dalam satu tempat.
Rangkul membaca beban mingguanmu, lalu menanyakan kabar dan menawarkan pembagian waktu sebelum kamu kewalahan.

Techcomfest 2027 · Sub-tema 3 Smart Lifestyle & Digital Wellbeing · SDG 3.

## Status

Frontend selesai dan bisa dicoba dari awal sampai akhir. Data demo di `localStorage` browser, dan balasan AI masih berupa simulasi
(`web/src/lib/mock-ai.ts`). Backend stage 1–5 selesai di route handler + MariaDB + Auth + AI wiring (`docs/backend/stages.md`);
integrasi frontend ke API menyusul (lihat Follow-up di `docs/backend/stages.md`).

## Menjalankan

```bash
cd web
npm install
npm run dev     # http://localhost:3000
npm test        # tes logika: deteksi krisis, skor beban, auto-fill, saran jadwal
npm run build
```

Masuk dengan email apa pun dan kata sandi minimal 8 karakter. Akun baru langsung berisi data contoh.

## Halaman

| Rute | Isi |
| --- | --- |
| `/` | Landing page: masalah, cara kerja, keamanan |
| `/daftar`, `/masuk`, `/lupa-sandi` | Auth, dengan layar persetujuan data saat daftar |
| `/dashboard` | Sapaan proaktif saat minggu berat, grafik beban 7 hari, tenggat, mood, agenda |
| `/tugas` | Board (To do, Doing, Done) dan tabel, filter mata kuliah, tempel pengumuman jadi tugas |
| `/kalender` | Tampilan mingguan dan bulanan: tenggat, blok belajar dari AI, sesi konsultasi |
| `/curhat` | Chat per sesi, deteksi krisis tanpa AI, saran jadwal yang bisa diterima ke kalender |
| `/jurnal` | Jurnal dengan mood, grafik mood 7 hari, cari, ubah, hapus |
| `/konsultasi` | Pilih psikolog atau konselor, pilih slot, konfirmasi |
| `/asesmen` | Cek suasana hati (PHQ-9) dan kecemasan (GAD-7) |
| `/ringkasan` | Ringkasan mingguan: tugas selesai, mood, saran |
| `/notifikasi`, `/profil`, `/bantuan` | Pengingat, kendali data, hotline darurat (publik) |

## Struktur

```
web/src/
  app/            halaman (App Router); (app)/ berisi halaman yang butuh login
  components/     AppShell, WeekChart, CrisisCard, Modal, ikon dan logo buatan sendiri
  lib/            store, crisis, workload, autofill, mock-ai, data contoh
```

Saat backend dibuat, ganti pemanggilan `act(...)` di `lib/store.ts` dan `respond(...)` di `lib/mock-ai.ts` dengan route handler.
