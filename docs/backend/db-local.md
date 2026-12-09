# DB local + prod — best practice

## Rule

Schema lives in repo (`web/prisma/schema.prisma` + `migrations/*.sql`). Docker holds only data (`dbdata` volume). Never hand-edit prod via phpMyAdmin — change schema, migrate, deploy.

## 1. Pin version (day one, 5 min)

Hostinger panel → Databases → note version, or run `SELECT VERSION();` on Hostinger phpMyAdmin. Set the same tag in root `docker-compose.yml` (`mariadb:11.4` now). Mismatch = silent charset/index bugs at deploy.

## 2. Local

```bash
# root
docker compose up -d
# web
cp .env.example .env.local # edit DATABASE_URL only
npm install
npx prisma migrate dev --name init
npx prisma db seed
npx prisma studio # verify 10 tables
npm test
```

`migrate dev` both generates `migrations/*.sql` (commit it) and applies. `db seed` is idempotent — phone is natural key, re-run never duplicates.

## 3. Prod (Hostinger)

Set web app env vars: `DATABASE_URL` (Hostinger MariaDB), `AUTH_SECRET` (`openssl rand -base64 32`), `ENCRYPTION_KEY` (`openssl rand -hex 32`), `AI_*`. Then:

```bash
npx prisma migrate deploy
npx prisma db seed
```

`deploy` never generates, only applies committed SQL. No `db push` in prod.

## Env best practice

`.env.example` committed as template, real `.env.local` / `.env` never committed (`web/.gitignore` allows only the example). Server-only keys have no `NEXT_PUBLIC_` prefix.
