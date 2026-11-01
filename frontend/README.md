# Phishing Attack Simulator

A SaaS platform for simulating phishing attacks and training users to recognize them.

**Stack:** Angular (frontend) · Node.js + Express (backend) · PostgreSQL (database) · Mailpit (fake inbox for testing emails)

Everything runs inside Docker, so everyone on the team has the **exact same versions**. You do **not** need to install Node.js or the Angular CLI on your machine.

> **Safety rule:** This project sends simulated phishing emails. During development, emails go **only to Mailpit** (a fake inbox). Never send test emails to real addresses.

---

## Table of contents

1. [Prerequisites](#1-prerequisites)
2. [First-time setup](#2-first-time-setup)
3. [Services and URLs](#3-services-and-urls)
4. [Daily commands](#4-daily-commands)
5. [Installing a new package](#5-installing-a-new-package)
6. [Git workflow](#6-git-workflow)
7. [Project structure](#7-project-structure)
8. [Team rules](#8-team-rules)
9. [Troubleshooting](#9-troubleshooting)

---

## 1. Prerequisites

All commands in this guide are for **Windows PowerShell**.

Install these once:

| Tool | Download | Notes |
|---|---|---|
| Git | https://git-scm.com | Use default options |
| Docker Desktop | https://www.docker.com/products/docker-desktop | Keep "Use WSL 2" checked, restart your PC if asked |
| VS Code | https://code.visualstudio.com | Recommended extensions: Docker, ESLint, Prettier, Angular Language Service |

Set your Git identity (use your own name and email):

```powershell
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Open Docker Desktop and wait until it says **Engine running**. Then verify in a **new** PowerShell window:

```powershell
git --version
docker --version
docker compose version
docker run --rm hello-world
```

The last command should print "Hello from Docker!".

---

## 2. First-time setup

### Step 1: Accept the repository invitation
Check your email for the GitHub/GitLab invitation and accept it.

### Step 2: Clone the project
Use a short path with no spaces, and avoid synced folders like OneDrive or Desktop.

```powershell
mkdir C:\dev
cd C:\dev
git clone <REPO_URL>
cd phishing-sim
```

### Step 3: Create your local `.env` file

```powershell
Copy-Item .env.example .env
```

This file is ignored by Git. Each person has their own copy. The default values work as they are.

### Step 4: Start everything

```powershell
docker compose up --build
```

The first run takes several minutes while Docker downloads images and installs packages. Wait until you see:

- `Backend running on port 3000`
- `Local: http://localhost:4200/`

### Step 5: Check that it works
Open the URLs in the next section. If all three respond, you're ready to work.

To stop, press `Ctrl + C` in the terminal, then run:

```powershell
docker compose down
```

---

## 3. Services and URLs

| Service | URL | Expected result |
|---|---|---|
| Angular frontend | http://localhost:4200 | Angular welcome page |
| Backend API | http://localhost:3000/api/health | `{"status":"ok"}` |
| Mailpit (fake inbox) | http://localhost:8025 | Web inbox for test emails |
| PostgreSQL | `localhost:5432` | Use credentials from your `.env` |

The code on your machine is mounted into the containers, so edits are picked up automatically (the Angular app reloads, and the backend restarts).

---

## 4. Daily commands

Run these from the project root (`C:\dev\phishing-sim`).

| Task | Command |
|---|---|
| Start (see logs live) | `docker compose up` |
| Start in background | `docker compose up -d` |
| Stop | `docker compose down` |
| Backend logs | `docker compose logs -f backend` |
| Frontend logs | `docker compose logs -f frontend` |
| Restart one service | `docker compose restart backend` |
| Rebuild after dependency changes | `docker compose up --build -V` |
| Open a shell in the backend container | `docker compose exec backend sh` |
| Open a shell in the frontend container | `docker compose exec frontend sh` |
| Reset the database (**deletes all data**) | `docker compose down -v` |

Why `-V`? Docker keeps `node_modules` in a volume. Without `-V`, a rebuild can keep the old installed packages after someone adds a dependency.

---

## 5. Installing a new package

**Never run `npm install` directly on Windows.** Run it inside the container, with the environment running:

```powershell
docker compose exec backend npm install <package-name>
docker compose exec frontend npm install <package-name>
```

Then commit **both** `package.json` and `package-lock.json`.

When teammates pull your change, they run:

```powershell
docker compose up --build -V
```

Other Angular commands also go through Docker, for example:

```powershell
docker compose exec frontend npx ng generate component my-component
```

---

## 6. Git workflow

We never push directly to `main`. Every change goes through a Pull Request with at least one review.

### Start a new task

```powershell
git checkout main
git pull
git checkout -b feature/short-description
```

### Save and share your work

```powershell
git add .
git status
git commit -m "Describe what you changed"
git push -u origin feature/short-description
```

Check `git status` before committing. Make sure `.env` and `node_modules` are **not** listed.

### Open a Pull Request
1. Go to the repository on GitHub/GitLab and open a Pull Request from your branch into `main`.
2. Ask a teammate to review it.
3. After approval, merge it, then update your local copy:

```powershell
git checkout main
git pull
```

### Branch naming

| Prefix | Use for |
|---|---|
| `feature/` | New functionality |
| `fix/` | Bug fixes |
| `chore/` | Tooling, config, dependencies |
| `docs/` | Documentation only |

### Commit messages
Short, in the present tense, and specific. Good: `Add campaign creation endpoint`. Bad: `update stuff`.

---

## 7. Project structure

```
phishing-sim/
├── backend/                 Node.js + Express API
│   ├── src/
│   │   └── index.js         Entry point
│   ├── Dockerfile
│   ├── .dockerignore
│   └── package.json
├── frontend/                Angular application
│   ├── src/
│   ├── Dockerfile
│   ├── .dockerignore
│   └── package.json
├── docker-compose.yml       Defines all services
├── .env.example             Template for environment variables
├── .env                     Your local copy (never committed)
├── .gitattributes           Forces LF line endings
├── .gitignore
└── README.md
```

---

## 8. Team rules

- Never commit `.env` or any real secrets or passwords.
- Always commit `package-lock.json` with `package.json`.
- Never run `npm install`, `ng`, or `node` directly on your machine. Use Docker.
- Never send test emails to real addresses. Use Mailpit only.
- Always `git pull` before starting new work.
- Never push directly to `main`. Use a Pull Request.
- Keep Pull Requests small and focused on one thing.
- If you change the environment (Dockerfile, `docker-compose.yml`, `.env.example`), tell the team in the PR description.

---

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| `docker` is not recognized | Restart PowerShell or your PC. Make sure Docker Desktop is installed and running |
| "Cannot connect to the Docker daemon" | Open Docker Desktop and wait for "Engine running" |
| Port already in use | Run `netstat -ano \| findstr :4200` to find the PID, then `Stop-Process -Id <PID>`. Or change the left number in `ports:` (for example `"4201:4200"`) in your local `docker-compose.yml` |
| Angular doesn't reload on save | Check that `--poll 2000` is in the frontend `CMD`, then run `docker compose restart frontend` |
| `exec format error` or `\r` errors | Line-ending problem. Make sure `.gitattributes` exists, then run `git add --renormalize .` |
| "Module not found" after `git pull` | Run `docker compose up --build -V` |
| Database errors after a schema change | `docker compose down -v`, then `docker compose up --build` (erases data) |
| Builds or file watching are very slow | Keep the project on a local path like `C:\dev`, not in OneDrive. For best speed, clone inside WSL2 |
| Invalid YAML error | Check indentation in `docker-compose.yml`. Use spaces, never tabs |
| Invalid JSON error in `package.json` | Look for a missing or extra comma |
| "Mounts denied" or file sharing errors | Docker Desktop → Settings → Resources → File sharing, and allow your drive |
| Docker uses too much RAM | Create `C:\Users\<you>\.wslconfig` containing `[wsl2]` and `memory=4GB`, then run `wsl --shutdown` |
| Something is badly broken | Last resort: `docker compose down -v`, then `docker compose build --no-cache`, then `docker compose up` |

Still stuck? Ask in the team chat and include the output of `docker compose logs`.
