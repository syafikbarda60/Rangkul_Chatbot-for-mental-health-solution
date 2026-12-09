# Rangkul

Web app pendamping mahasiswa: tugas, kalender, jurnal, dan teman curhat AI dalam satu tempat.
Rangkul membaca beban mingguanmu, lalu menanyakan kabar dan menawarkan pembagian waktu sebelum kamu kewalahan.

Techcomfest 2027 · Sub-tema 3 Smart Lifestyle & Digital Wellbeing · SDG 3.

## Status

Curhat memakai API dan akun MariaDB. Server memanggil provider AI yang dikonfigurasi dan memakai balasan dasar jika provider gagal. Tugas dan kalender dari UI masih disimpan di browser. Curhat membaca tugas dan agenda akun aktif saat membuat usulan.

## Menjalankan

```bash
cd web
npm install
npm run dev     # http://localhost:3000
npm test        # tes logika: deteksi krisis, skor beban, auto-fill, saran jadwal
npm run build
```

Daftar akun dengan persetujuan data, lalu masuk memakai kata sandi yang didaftarkan. Akun baru mendapat tugas dan agenda contoh di browser.

Untuk menyiapkan `web/.env`, menjalankan MariaDB dengan Docker, dan menguji chatbot backend dari PowerShell, ikuti [panduan setup lokal](docs/backend/db-local.md#2-local).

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
| `/perasaan` | Perjalanan perasaan: mood hari ini, sebaran mood, kalender mood, grafik, dan linimasa semua catatan |
| `/konsultasi` | Pilih psikolog atau konselor, pilih slot, konfirmasi |
| `/asesmen` | Cek suasana hati (PHQ-9) dan kecemasan (GAD-7) |
| `/ringkasan` | Ringkasan mingguan: tugas selesai, mood, saran |
| `/notifikasi`, `/profil`, `/bantuan` | Pengingat, kendali data, hotline darurat (publik) |

## Struktur

```
docker-compose.yml  MariaDB + phpMyAdmin untuk backend lokal
docs/
  PRD.txt           kebutuhan produk (dirujuk di kode sebagai "PRD x.y")
  backend/          tahapan backend, auth, setup DB, contoh curl, skema
  frontend/         aset landing page
web/
  DESIGN.md         sistem desain (warna, tipografi, gerak)
  prisma/           skema database, migrasi, seed hotline
  public/           aset: landing/ (lukisan, slime), models/ (3D .glb)
  src/
    app/            halaman (App Router); (app)/ butuh login, api/ route handler backend
    components/     komponen bersama; landing/ untuk landing page, ui/ untuk dasar (button, input, ...)
    lib/            logika frontend: store, crisis, workload, autofill, mock-ai, data contoh
    lib/server/     khusus server: db, sesi, kata sandi, enkripsi, rate limit, AI
    proxy.ts        batas /api/* (masih pass-through)
```
