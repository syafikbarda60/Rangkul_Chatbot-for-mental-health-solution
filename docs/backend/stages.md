# Backend stages 1–5 — architecture + contract

Live-test base: `docs/backend/curl.md`. Local setup: `docs/backend/db-local.md`.
Auth/crypto rules: `docs/backend/auth.md`. Courses rule: `docs/backend/db-courses.md`.

## Stage 1 — DB + Docker + Prisma

- `docker-compose.yml`: `db: mariadb:11.4` (`rangkul-db`, `:3306`, `utf8mb4_unicode_ci`, healthcheck), `phpmyadmin:5.2` (`:8080`, waits healthy). Data only in `dbdata` volume; schema lives in repo.
- `web/prisma/schema.prisma`: 10 models (`users → courses/tasks/blocks/journals/sessions/messages/assessments/hotlines/crisis_logs`), all relations `onDelete: Cascade` except `SetNull` for `task.courseId` / `block.taskId` / `crisis.sessionId`.
- `web/prisma/seed.ts`: 3 verified hotlines, idempotent.
- Setup: `docker compose up -d` → `GRANT ALL PRIVILEGES ON *.* TO 'rangkul'@'%'` (local shadow-DB workaround) → `npx prisma migrate dev` → `npx prisma db seed` → `npx prisma studio` (10 tables).
- Prod: pin same MariaDB tag as Hostinger, `npx prisma migrate deploy` (never generates), no `db push`.

## Stage 2 — Auth + isolation + crypto

- `POST /api/auth/daftar|masuk|keluar`, `GET /api/me`. scrypt (`lib/server/password.ts`), JWT HS256 + jti + 24h (`lib/server/session.ts`, `AUTH_SECRET ≥ 32 char`), AES-256-GCM (`lib/server/crypto.ts`, `ENCRYPTION_KEY` 64 hex) for `content_enc/memory_enc/summary_enc/message_enc`.
- `lib/server/requireUser.ts`: every route (except `GET /api/hotlines`) verifies cookie → DB lookup → 401/403, then filters `where: { userId }`.
- Rate limits (`lib/server/ratelimit.ts`, in-memory, single-instance): chat 30/h per user, login 5/10m per IP, daftar 10/h per IP.
- `proxy.ts` is pass-through; enforcement is per-route via `requireUser`.

## Stage 3 — CRUD

- `courses` (cap 30/user, `resolveCourseId` reuse + UNIQUE-race retry), `tasks` (status/priority enums, owned `courseId` or auto-create by name), `blocks` (manual `createdBy: user`), `journals` (mood enum, encrypted), `assessments` (PHQ-9 0–27, GAD-7 0–21), `schedule/suggest` (deterministic `proposeBlocks`) + `schedule/accept` (max 10, `createdBy: ai`).
- All writes validate at boundary, slice lengths, return 400/404/409 with Indonesian messages.

## Stage 4 — Deterministic chat

- `GET/POST /api/chat/sessions` (reuse open session if last message <2h), `GET/POST .../messages`, `POST .../close`, `GET /api/notifications` (derived), `GET /api/hotlines` (public).
- Order per message: auth → 30/h limit → crisis check → 30m lock (`423`) → store user msg (classified category) → crisis→card+`crisisLog` (`201`) else stage 5.
- Verified: `409` repeat daftar, `423` repeat crisis <30m, `200` hotlines/notifications/suggest.

## Stage 5 — AI wiring (Kimi via Opencode Go API)

- `lib/server/ai.ts`: deterministic `classify()` fast-path (identity/off-topic/tambah/atur) → SQL context (`weekScore` + 20 tasks + 50 blocks + courses + 5 recent user msgs) → OpenAI-compatible `POST {AI_BASE_URL}/chat/completions` (`AI_MODEL` → `AI_FALLBACK_MODEL` → stub). Never throws; no key = stub, contract stays `201`.
- `messages/route.ts`: `atur_tugas` computes `proposeBlocks` server-side, AI phrases it, card attached. Env (server-only): `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_FALLBACK_MODEL` — see `web/.env.example`.
- `close` summary still stub (shape matches frontend `summarize()`).

## Stage 6 — Frontend on the API (no local data)

- `lib/store.ts`: no localStorage, no demo seed. `hydrate()` loads `/me`, `/tasks`, `/blocks`, `/courses`, `/journals`, `/assessments` after sign-in. Pages still call `act(fn)`; `act` diffs before/after and sends the POST/PATCH/DELETE calls in order (courses → tasks → blocks → journals → assessments → `PATCH /me`, deletes in reverse), one at a time. A failed call reloads from the API and shows a toast (`syncError`).
- Creates take a client UUID `id` (`lib/server/ids.ts`): the same id twice returns the existing row, so a retried create is safe. Courses, tasks, blocks, journals, assessments.
- New fields: user `status`, `auto_plan`, `read_notifs`; task `target_at`, `difficulty`, `estimate_minutes`. `PATCH /api/me` (name, campus, status, autoPlan, readNotifs), `PATCH /api/blocks/:id`. Journals may be empty (mood-only check-in).
- Removed from the frontend: counselor bookings and slots (fake data). Konsultasi is now the help finder below.

## Stage 7 — Help directory (Konsultasi)

- Tables `help_cities` (city, province, count of registered clinical psychologists, centre point) and `help_services` (hospital, puskesmas, clinic, biro: name, kind, address, maps link, point). Public `GET /api/help` (cached 1h).
- Source: IPK Indonesia's per-city pages (`data.ipkindonesia.or.id/psikolog-klinis-di-…`). `node --experimental-strip-types prisma/import-ipk.ts` fetches each city slowly, keeps only institution names and counts (no psychologists' names), geocodes with Nominatim (1 req/s, cache `prisma/data/.geocode-cache.json`, git-ignored) and writes `prisma/data/help-services.json`. `npx prisma db seed` loads it; a geocode more than 60 km from its city centre is dropped (the service falls back to the city centre, shown as approximate).
- IPK gave permission to use this data (December 2026). Keep the source credit on the page.
- The page sorts by distance in the browser (`lib/help.ts`); the student's location is never sent. Map: Leaflet + OpenStreetMap tiles.
