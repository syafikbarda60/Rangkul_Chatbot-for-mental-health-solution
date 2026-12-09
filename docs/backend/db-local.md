# DB local + prod — best practice

## Rule

Schema lives in repo (`web/prisma/schema.prisma` + `migrations/*.sql`). Docker holds only data (`dbdata` volume). Never hand-edit prod via phpMyAdmin — change schema, migrate, deploy.

## 1. Pin version (day one, 5 min)

Hostinger panel → Databases → note version, or run `SELECT VERSION();` on Hostinger phpMyAdmin. Set the same tag in root `docker-compose.yml` (`mariadb:11.4` now). Mismatch = silent charset/index bugs at deploy.

## 2. Local

For Docker Desktop's WSL 2 backend on Windows, install WSL in Administrator PowerShell with `wsl --install --no-distribution` and restart Windows when prompted. [Microsoft WSL setup](https://learn.microsoft.com/en-us/windows/wsl/basic-commands) · [Docker Desktop WSL 2 setup](https://docs.docker.com/desktop/features/wsl/)

Open Docker Desktop and wait until `docker info` shows the Linux engine. From the repository root in PowerShell, start MariaDB and wait for its health check.

```powershell
docker compose up -d --wait db
docker compose ps
```

Port `3306` is used by MariaDB. If you want phpMyAdmin and port `8080` is free, run `docker compose up -d --wait phpmyadmin` and open `http://localhost:8080`. For Prisma Studio, run `npx.cmd prisma studio` from `web`.

Open `web/.env` or copy `web/.env.example` to `web/.env` if needed. Both Prisma and Next.js read `web/.env`. For the Docker database, use `DATABASE_URL="mysql://rangkul:rangkul@localhost:3306/rangkul"`. Use an `AUTH_SECRET` of at least 32 characters and an `ENCRYPTION_KEY` of exactly 64 hexadecimal characters. Keep the encryption key stable for the lifetime of the database so existing chat and journal content remains readable.

Set `AI_BASE_URL` to your provider's OpenAI-compatible base URL. Rangkul appends `/chat/completions`. Set `AI_API_KEY` and `AI_MODEL`, and optionally `AI_FALLBACK_MODEL`. Use sample messages for provider tests because the API sends the current message and recent chat context to the provider.

```powershell
Set-Location web
npm.cmd ci
npx.cmd prisma generate
npx.cmd prisma migrate deploy
npx.cmd prisma db seed
npm.cmd run dev
```

`migrate deploy` applies the repository's existing migrations. Use `migrate dev` when creating a new migration. The seed can be run again safely.

### Test the chatbot API

Register and sign in on the website, add a task in Tugas, then ask for a schedule in Curhat. Accept the proposal to see its blocks in Kalender. The browser sends the signed-in account's task and calendar snapshot to the chat API. Existing API clients can send messages without a snapshot to use their database tasks. Use the following commands in a second PowerShell terminal to test the backend. Registration creates a test account and saves its API session cookie for the chat requests.

```powershell
$rangkulApi = 'http://localhost:3000/api'
$rangkulTestUser = @{
  name = 'Rangkul Dev'
  email = "rangkul-dev-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())@example.com"
  password = 'local-dev-only'
  consent = $true
} | ConvertTo-Json
Invoke-RestMethod "$rangkulApi/auth/daftar" -Method Post `
  -ContentType 'application/json' -Body $rangkulTestUser -SessionVariable rangkulSession

$rangkulChat = Invoke-RestMethod "$rangkulApi/chat/sessions" -Method Post `
  -ContentType 'application/json' -Body '{}' -WebSession $rangkulSession
$rangkulMessage = @{ text = 'Aku gugup menghadapi minggu pertama kuliah.' } | ConvertTo-Json
Invoke-RestMethod "$rangkulApi/chat/sessions/$($rangkulChat.session.id)/messages" `
  -Method Post -ContentType 'application/json' -Body $rangkulMessage -WebSession $rangkulSession
```

The message endpoint returns `category`, `reply`, `source`, and a `card` when applicable. `source: "model"` identifies a provider reply. `source: "local"` identifies a fixed reply or a fallback. Restart `npm.cmd run dev` after updating the environment.

Stop Next.js with `Ctrl+C`. From the repository root, use `docker compose stop` to stop the containers and keep the database volume.

## 3. Prod (Hostinger)

Set web app env vars: `DATABASE_URL` (Hostinger MariaDB), `AUTH_SECRET` (`openssl rand -base64 32`), `ENCRYPTION_KEY` (`openssl rand -hex 32`), `AI_*`. Then:

```bash
npx prisma migrate deploy
npx prisma db seed
```

`deploy` never generates, only applies committed SQL. No `db push` in prod.

## Env best practice

`.env.example` committed as template, real `.env.local` / `.env` never committed (`web/.gitignore` allows only the example). Server-only keys have no `NEXT_PUBLIC_` prefix.
