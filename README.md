# ClickBait

Phishing simulation and awareness platform. Angular + Express + PostgreSQL (Prisma) + Mailpit, all in Docker.

## First start

```bash
cp .env.example .env     # then put a long random value in JWT_SECRET
docker compose up -d db
docker compose build backend
docker compose run --rm backend npx prisma migrate dev --name init   # first time only (creates prisma/migrations, commit it)
docker compose run --rm -e SEED_DEMO=true backend npx prisma db seed # admin, templates, course, quiz (+ demo company)
docker compose up -V
```

- Frontend: http://localhost:4200
- API: http://localhost:3000/api/health and /api/health/db
- Mailpit inbox: http://localhost:8025
- Architecture, routes and status of every user story: see `ARCHITECTURE.md`

Seeded accounts: `admin@clickbait.tn / Admin123`. With `SEED_DEMO=true`: `manager@acme.tn / Manager123`, `karim@acme.tn / Employe123` (and 2 more employees).

## Daily workflow (never wipe the database again)

| Situation | Command |
|---|---|
| You changed `backend/prisma/schema.prisma` | `docker compose exec backend npx prisma migrate dev --name what_changed` then commit `prisma/migrations/` |
| A teammate changed the schema | `git pull` then `docker compose up -V` (migrations apply at startup) |
| Added an npm package | `docker compose up -V --build` |
| Clean slate + reseed | `docker compose exec backend npx prisma migrate reset` |
| Browse the data | `docker compose exec backend npx prisma studio` |

Never use `docker compose down -v`: `-v` deletes the database volume.
