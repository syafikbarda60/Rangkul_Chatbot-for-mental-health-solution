# Google OAuth — setup guide (backend cleared)

Login Google sudah jadi end-to-end di backend. Dokumen ini untuk dua peran: DevOps (Console + env + DB) dan Frontend (pakai tombolnya).

## How it works (both roles read this)

Tombol → `GET /api/auth/google?lanjut=/dashboard` (set cookie state anti-CSRF, redirect ke Google) → user approve → `GET /api/auth/google/callback` (verifikasi state, tukar kode, ambil profil, cari user by `googleId` lalu by email untuk link akun password lama, atau buat user baru dengan `consentAt` otomatis, set cookie `rangkul_session`) → redirect `/oauth-sukses?lanjut=<tujuan>` (bridge menghidrasi store localStorage demo via `GET /api/me`, karena guard frontend masih baca localStorage — lihat `docs/auth.md` "Frontend swap") → tujuan akhir.

## DevOps

### 1. Google Cloud Console

1. APIs & Services → OAuth consent screen → app name `Rangkul`, support email, User type External. Jika tetap Testing mode, daftarkan Gmail tim di Test users.
2. Credentials → Create Credentials → OAuth client ID → Web application.
3. Authorized redirect URIs — harus persis, satu per baris:
   - `http://localhost:3000/api/auth/google/callback`
   - `https://<domain-prod>/api/auth/google/callback`
4. Salin Client ID + Client Secret.

### 2. Env vars (server-only, tanpa prefix `NEXT_PUBLIC_`)

| Var | Isi |
| --- | --- |
| `GOOGLE_CLIENT_ID` | dari Console |
| `GOOGLE_CLIENT_SECRET` | dari Console |
| `GOOGLE_REDIRECT_URI` | kosongkan di lokal (pakai origin request otomatis); isi eksplisit di prod jika origin tidak stabil |

Template ada di `web/.env.example`. Real `.env.local` / env prod tidak pernah di-commit.

### 3. Database

Migrasi sudah di-commit: `web/prisma/migrations/20261214000000_oauth_google/migration.sql` — `password_hash` jadi nullable, tambah `google_id` unik + `avatar_url`. Aman untuk data lama (tidak ada hapus/ubah nilai).

```bash
# lokal — DB harus nyala (docker compose up -d di root)
cd web
npx prisma migrate dev   # apply saja, SQL sudah ada
# prod (Hostinger)
npx prisma migrate deploy
npx prisma db seed
```

### 4. Verify (DevOps)

- `npx prisma validate`, `npx tsc --noEmit`, `npm test`, `npm run build` — semua hijau.
- Manual: `/masuk` → tombol Google → approve → mendarat di dashboard sebagai user baru; ulangi dengan email yang sudah punya akun password → harus link ke akun yang sama, bukan duplikat.
- Kalau redirect Google error `redirect_uri_mismatch`: URI di Console tidak persis sama dengan yang dipakai app (cek skema http/https, port, trailing slash).

## Frontend

Backend cleared — tidak ada setup. Yang perlu dipakai:

- `<GoogleButton lanjut="/dashboard" label="Lanjutkan dengan Google" />` + `<OAuthDivider />` dari `src/components/GoogleButton.tsx`. Sudah terpasang di `/masuk` dan `/daftar`; pakai komponen yang sama di halaman lain jika perlu.
- Untuk redirect custom setelah login: link ke `/api/auth/google?lanjut=<tujuan>` (path absolut, tanpa `//`). Callback + bridge meneruskannya otomatis.
- Error OAuth mendarat sebagai `?error=<pesan>` di `/masuk` dan sudah ditampilkan. Jangan mengandalkan format pesannya — tampilkan apa adanya.
- Jangan hapus halaman `/oauth-sukses`: ia menjembatani cookie sesi server ke store localStorage. Jangan panggil Google (`accounts.google.com`) langsung dari client dan jangan import `src/lib/oauth.ts` dari file `"use client"` — secret hanya hidup di server.
- Kontrak terkait: `POST /api/auth/masuk` mengembalikan 401 `"Akun ini memakai Login Google, silakan lanjutkan dengan Google."` untuk akun OAuth-only; `GET /api/me` mengembalikan `{ user: { id, name, email, campus, consentAt } }`.
