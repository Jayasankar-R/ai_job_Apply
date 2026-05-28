# AJobFind

AI-assisted job search and outreach: scrape jobs from **Naukri** and **LinkedIn**, score your resume against listings, auto-apply where possible, and manually finish only the jobs that fail.

---

## Tech stack

| Layer | Technology |
|--------|------------|
| **Monorepo** | [pnpm](https://pnpm.io/) workspaces |
| **Frontend** | [Next.js 14](https://nextjs.org/) (App Router), [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/) |
| **UI** | [Tailwind CSS](https://tailwindcss.com/), [Recharts](https://recharts.org/), [Lucide React](https://lucide.dev/) |
| **Backend** | [Node.js 20+](https://nodejs.org/), [Express](https://expressjs.com/), [TypeScript](https://www.typescriptlang.org/) |
| **Database** | [PostgreSQL](https://www.postgresql.org/), [Prisma ORM](https://www.prisma.io/) |
| **Queue / cache** | [Redis](https://redis.io/), [BullMQ](https://docs.bullmq.io/) |
| **Browser automation** | [Playwright](https://playwright.dev/) (Chromium) |
| **AI** | [OpenRouter API](https://openrouter.ai/) (match scoring, optional cover letters) |
| **Email (optional)** | [Google APIs](https://developers.google.com/gmail/api) (Gmail outreach) |
| **Validation** | [Zod](https://zod.dev/) |
| **Logging** | [Pino](https://getpino.io/) |

---

## Architecture

```mermaid
flowchart LR
  subgraph client [Browser]
    UI[Next.js Dashboard]
  end

  subgraph api [Backend API :4000]
    Express[Express]
    Prisma[Prisma]
    Bull[BullMQ Workers]
    PW[Playwright]
  end

  subgraph data [Data stores]
    PG[(PostgreSQL)]
    Redis[(Redis)]
    Disk[(Resume PDFs + sessions)]
  end

  UI -->|REST /api/v1/*| Express
  Express --> Prisma
  Express --> Bull
  Bull --> PW
  PW --> Disk
  Prisma --> PG
  Bull --> Redis
```

**Workers (started with the backend):**

- **Ingestion worker** — scrapes jobs from configured URLs into `Job` table  
- **Apply worker** — batch auto-apply and scoring jobs  

---

## Prerequisites

Install these on your machine:

| Tool | Version | Notes |
|------|---------|--------|
| [Node.js](https://nodejs.org/) | 20+ | LTS recommended |
| [pnpm](https://pnpm.io/) | 10+ | `corepack enable` then `corepack prepare pnpm@10.11.0` |
| [PostgreSQL](https://www.postgresql.org/) | 14+ | Local instance |
| [Redis](https://redis.io/) | 7+ | Local instance |
| [Git](https://git-scm.com/) | — | To clone the repo |

---

## Fork and run locally

### 1. Clone the repository

```bash
git clone <your-fork-url> aijobfind
cd aijobfind
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment

```bash
cp .env.example apps/backend/.env
```

Edit `apps/backend/.env`:

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | Yes | Redis URL (default `redis://localhost:6379`) |
| `OPENROUTER_API_KEY` | Yes* | For resume match scoring ([OpenRouter](https://openrouter.ai/)) |
| `NAUKRI_JOBS_URL` | Yes | Naukri jobs page URL |
| `LINKEDIN_JOBS_URL` | Yes | LinkedIn search URL (use `/jobs/search/?...`, not `/jobs/search-results/...`) |
| `DEFAULT_USER_ID` | Yes | Local dev user id (default `local-user`) |
| `DEFAULT_USER_EMAIL` | Yes | Shown in UI sidebar |
| `DEFAULT_USER_NAME` | Yes | Shown in UI sidebar |

\*Without `OPENROUTER_API_KEY`, scoring may fail; scraping and manual flows still work.

**Example LinkedIn URL:**

```env
LINKEDIN_JOBS_URL=https://www.linkedin.com/jobs/search/?keywords=software%20developer&location=Bengaluru&f_AL=true&distance=25
```

### 4. Database setup

Create database and user (example using `psql`):

```sql
CREATE USER aijobfind_user WITH PASSWORD 'aijobfind_pass';
CREATE DATABASE aijobfind OWNER aijobfind_user;
```

Or adjust `DATABASE_URL` in `.env` to match your local Postgres credentials.

```bash
pnpm -C apps/backend prisma:generate
pnpm -C apps/backend prisma:migrate
pnpm -C apps/backend prisma:seed
```

### 5. Install Playwright Chromium (one-time)

```bash
pnpm -C apps/backend exec playwright install chromium
```

### 6. Start Redis and PostgreSQL

Ensure both services are running locally before starting the app.

```bash
# macOS (Homebrew examples)
brew services start postgresql@14
brew services start redis
```

### 7. Start the application

**Terminal 1 — backend** (from repo root):

```bash
pnpm dev:backend
```

Backend: http://localhost:4000  
Health check: http://localhost:4000/health

**Terminal 2 — frontend** (from repo root):

```bash
pnpm dev:frontend
```

Frontend: http://localhost:3000 (or **3001** if 3000 is busy)

Open the dashboard in your browser at the URL shown in the terminal.

> **Note:** On first backend start, scheduled ingestion may enqueue jobs if cron env vars are set. To avoid surprise browser windows, set `SCRAPE_HEADLESS=true` in `.env`. To clear stuck queue jobs: `redis-cli FLUSHDB` (development only).

---

## End-to-end workflow

### Step A — One-time login for scraping / auto-apply

Playwright stores sessions under `apps/backend/storage/profiles/`.

```bash
# Naukri
curl -s -X POST http://localhost:4000/api/v1/apply/manual-login \
  -H "Content-Type: application/json" \
  -d '{"platform":"NAUKRI"}'

# LinkedIn
curl -s -X POST http://localhost:4000/api/v1/apply/manual-login \
  -H "Content-Type: application/json" \
  -d '{"platform":"LINKEDIN"}'
```

In the opened browser: log in fully (OTP/CAPTCHA if prompted). Wait until the backend logs that login was verified and `state.json` is saved under `apps/backend/storage/profiles/<platform>/`.

### Step B — Scrape jobs

```bash
curl -s -X POST http://localhost:4000/api/v1/ingestion/sync/NAUKRI
curl -s -X POST http://localhost:4000/api/v1/ingestion/sync/LINKEDIN
```

Check status:

```bash
curl -s http://localhost:4000/api/v1/ingestion/health
```

Look for `jobsIngested > 0` on recent `LINKEDIN` / `NAUKRI` runs.

### Step C — Upload resume (PDF)

```bash
curl -s -X POST http://localhost:4000/api/v1/resumes/parse \
  -F "file=@/absolute/path/to/your_resume.pdf"
```

### Step D — Dashboard: jobs, fit scores, apply

1. Open the frontend → **Jobs** tab.  
2. Click **Compute fit scores** (scores all Naukri/LinkedIn jobs; does not apply).  
3. Wait ~30–60s, refresh the page.  
4. Click **Auto apply all matches** to score + auto-apply jobs above your threshold (runs in background).  
5. Rows with status **APPLIED** hide the Apply button.  
6. Failed auto-apply rows show **Manual apply** (opens the job URL).

---

## Project structure

```
aijobfind/
├── apps/
│   ├── backend/                 # Express API, Prisma, Playwright, BullMQ workers
│   │   ├── prisma/              # Schema + migrations + seed
│   │   ├── src/
│   │   │   ├── modules/           # Feature modules (jobs, apply, ingestion, resumes, …)
│   │   ├── core/                  # Config, DB, middleware, logger
│   │   └── infra/                 # Queues, scheduler
│   └── storage/                 # Runtime: profiles, uploads, screenshots (gitignored)
│   └── frontend/                # Next.js dashboard
├── .env.example                 # Env template (copy to apps/backend/.env)
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

---

## API overview (v1)

| Area | Endpoints |
|------|-----------|
| Health | `GET /health` |
| Jobs | `GET /api/v1/jobs` |
| Applications | `GET /api/v1/applications`, `PATCH /api/v1/applications/:id/status` |
| Resume | `POST /api/v1/resumes/parse` (multipart `file`) |
| Ingestion | `POST /api/v1/ingestion/sync/:source`, `GET /api/v1/ingestion/health` |
| Apply | `POST /api/v1/apply/manual-login`, `POST /api/v1/apply`, `POST /api/v1/apply/batch/enqueue`, `GET /api/v1/apply/history` |
| Recruiter discovery | `POST /api/v1/recruiter-discovery/*` (optional) |
| AI | `POST /api/v1/ai/match-score` (optional) |

---

## Troubleshooting

| Issue | What to do |
|-------|------------|
| `EADDRINUSE` on port 4000 | `lsof -nP -iTCP:4000 -sTCP:LISTEN` then `kill -9 <PID>` |
| Prisma client export errors | `pnpm -C apps/backend exec prisma generate` |
| Playwright “Executable doesn’t exist” | `pnpm -C apps/backend exec playwright install chromium` |
| LinkedIn `jobsIngested: 0` | Use `/jobs/search/?...` URL; run manual login; check screenshot in `storage/screenshots/` |
| Frontend shows no LinkedIn jobs | Run **Compute fit scores**; ensure backend is on port 4000 and frontend proxies correctly (try port 3001) |
| `socket hang up` on batch apply | Use **Auto apply all matches** in UI (uses `/apply/batch/enqueue`, not long HTTP) |
| Redis queue stuck / auto-scrape on start | `redis-cli FLUSHDB` (dev only) or disable cron in `.env` |

---

## Contributing

1. Create a branch from `main`.  
2. Make changes in `apps/backend` and/or `apps/frontend`.  
3. Run `pnpm typecheck` and test locally.  
4. Open a pull request with a short description of behavior changes.

---

## License

Private project — see repository owner for license terms.
