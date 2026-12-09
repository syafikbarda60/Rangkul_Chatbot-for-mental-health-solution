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
- `middleware.ts` is pass-through; enforcement is per-route via `requireUser`.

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

## Follow-up (FE stage, not BE)

- `curhat/page.tsx` still uses local `mock-ai respond()` + `lib/store.ts` localStorage. Swap: `send()` → `POST /api/chat/sessions/.../messages`, sessions list → `GET /api/chat/sessions`, accept → `POST /api/schedule/accept`, greeting → `proactiveGreeting` from API workload. `daftar/masuk` pages → `act()` → API + cookie session.
