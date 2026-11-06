# ClickBait architecture

```
Angular (4200)  ->  Express API (3000)  ->  Prisma Client  ->  PostgreSQL (5432)
                          |
                          +-> Nodemailer -> Mailpit (SMTP 1025, inbox on 8025)
```

## Backend layout (`backend/src`)

Every module has up to 3 layers. Only **services** talk to the database.

| Layer | File | Job |
|---|---|---|
| Routes | `x.routes.js` | URL + who may call it (`auth`, `requireRole`) |
| Controller | `x.controller.js` | Reads the request, calls the service, sends the response, writes the audit log |
| Service | `x.service.js` | The real logic + Prisma calls + validation (`throw new HttpError(400, '...')`) |

**Pattern to copy:** `modules/auth` and `modules/entreprises` (finished). The other modules only have a `routes.js` where every route returns `501 Non implémenté (USxx)` until someone replaces it.

```
src/
├─ index.js        starts the server (refuses to start without JWT_SECRET)
├─ app.js          mounts every router + the error handler
├─ lib/prisma.js   the one shared Prisma client
├─ middleware/     auth.js (JWT), role.js (403), erreurs.js (JSON errors)
├─ utils/          httpError, motDePasse (bcrypt + temp password), journal (audit log), mailer, nonImplemente
└─ modules/        auth, entreprises, managers, departements, employes, modeles,
                   campagnes, suivi, cours, quiz, logs, stats
```

## Rules

1. `entrepriseId` always comes from `req.user.entrepriseId` (the token), **never** from the request body or URL. Put it in every `where`.
2. Never store or log a plain password. Temporary passwords are returned once, at creation.
3. Employees are never really deleted (`actif = false`), so past results stay in the statistics (US18).
4. Every create / update / delete / login / launch calls `journaliser(req.user.id, '...')` (US49).
5. Throw `HttpError`, don't write `res.status(...)` in services.

## Routes and status

Status: DONE = working and tested, TODO = answers 501 until implemented.

| Route | Role | US | Status |
|---|---|---|---|
| `POST /api/auth/login` | public | US01 | DONE |
| `POST /api/auth/logout` | any | US01 | DONE |
| `PATCH /api/auth/mot-de-passe` | any | US02 | DONE |
| `GET /api/entreprises` | ADMIN | US05 | DONE |
| `POST /api/entreprises` | ADMIN | US04 | DONE |
| `PATCH /api/entreprises/:id` | ADMIN | US06 | DONE |
| `POST /api/entreprises/:id/desactiver`, `/reactiver` | ADMIN | US07 | TODO |
| `DELETE /api/entreprises/:id` | ADMIN | US08 | TODO |
| `POST`, `DELETE /api/managers` | MANAGER | US09, US10 | TODO |
| `GET`, `POST`, `PATCH`, `DELETE /api/departements` + `POST /:id/employes` | MANAGER | US11-14 | TODO |
| `GET`, `POST`, `PATCH`, `DELETE /api/employes` | MANAGER | US15-20 | TODO |
| `GET /api/modeles` | MANAGER | US21 | TODO |
| `/api/campagnes` (create, list, edit, delete, `lancer`, `programmer`, `resultats`) | MANAGER | US22-24, US26-34 | TODO |
| `GET /t/:lienUnique` | public | US25 | TODO |
| `GET /o/:lienUnique.png` | public | US32 | TODO |
| `/api/cours` | EMPLOYE | US35, US36 | TODO |
| `/api/quiz` | EMPLOYE | US37-39 | TODO |
| `/api/logs`, `/api/logs/connexions` | ADMIN | US49-51 | TODO |
| `/api/stats/manager`, `/api/stats/admin` | MANAGER / ADMIN | US44, US46 | TODO |

## Frontend layout (`frontend/src/app`)

Folders are created (empty for now), one per role, plus guards in `core/`:

```
core/      auth service, JWT interceptor, role guards
shared/    layout, tables, pagination
admin/     entreprises, logs
manager/   dashboard, employes, departements, campagnes
employe/   cours, quiz, profil
public/    login, page de sensibilisation
```

## Database

See `backend/prisma/schema.prisma` (12 tables, French names, from the class diagram) and the daily workflow in `README.md`.

Not in your class diagram, so not in the schema yet: per-section progress for US36 and US43 (V2). Add a model when you reach it, with `prisma migrate dev`.
