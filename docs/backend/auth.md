# Auth + isolation + crypto — contract

## Best practice

Validate at boundary, trust nothing from client. Token proves mint, DB proves still valid.

## Flow

1. `POST /api/auth/daftar` — `hashPassword()` (scrypt), store `password_hash`, set `consentAt=now`, `signSession()` → `HttpOnly; SameSite=Lax; Secure` cookie.
2. `POST /api/auth/masuk` — `verifyPassword()`, same cookie.
3. Every other handler — `requireUser()` first: verify JWT (sig + expiry + jti shape), `findUnique(user)` from DB, 401 if deleted, 403 if `!consentAt`. Then all queries add `where: { userId: user.id }`.
4. `POST /api/auth/keluar` — clear cookie (v1 stateless; add `revoked_tokens` table only if theft reported).

## Crypto

`lib/server/crypto.ts` AES-256-GCM, key = `ENCRYPTION_KEY` 64 hex. Applies to `journals.content_enc, chat_sessions.summary_enc, chat_messages.content_enc, users.memory_enc, crisis_logs.message_enc`. Never log plaintext.

## Frontend swap

`daftar/masuk` pages keep 8-char rule, but POST to API instead of `act()`. `middleware.ts` is pass-through until then — flip to 401 on `/api/*` (except auth + hotlines) once frontend sends cookies.
