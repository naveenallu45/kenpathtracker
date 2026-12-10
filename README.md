# Kenpath — Blood Glucose Tracker

A MERN-style web app (**React + Node/Express + PostgreSQL**) where a diabetes patient records up to **4 blood glucose readings per day** and views daily / month-to-date / monthly reports.

Take-home for **Junior Full Stack Developer – JavaScript & AI** at Kenpath.

**Repository:** https://github.com/naveenallu45/kenpathtracker

---

## Submission checklist

| Requirement | Status |
| --- | --- |
| Public GitHub repo with regular commits | Yes — incremental commits on `main` |
| README: install, DB setup, run server/client/tests | This file |
| `.env.example` with every variable (no secrets) | Root + `server/` + `client/` |
| Seed script with demo user + sample readings | `npm run db:seed --prefix server` |
| Screenshots of the app | [`docs/screenshots/`](./docs/screenshots/) |
| Notes: assumptions + what I’d improve | [Notes](#notes) below |

---

## Features

### Required
- Sign up / log in (JWT) with passwords hashed via **bcrypt**
- Users only see their own readings
- Add / view / edit / delete readings (date, time slot, value in mg/dl)
- Validation with the exact error messages from the brief
- Daily, month-to-date and previous-month reports (highest, lowest, average to 1 decimal, count + empty states)

### Bonus & extras
- Pagination on readings, Recharts MTD chart, Docker Compose
- Redis report caching + BullMQ daily reminders
- Doctor role — assign patients, view reports, send care plans
- Dashboard, smart insights, diet tips, notifications, profile/goals
- Kenpath Coach (context-aware chat), clinical analytics (TIR / est. HbA1c / heatmap)
- Medicine check-ins, visit-ready PDF, reading notes, CSV/PDF export

---

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React (Vite), React Router, Recharts, Framer Motion |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Cache / jobs | Redis + BullMQ |
| Auth | JWT + bcrypt |

---

## Prerequisites

- **Node.js 18+** (tested with Node 20/24)
- **Docker** (recommended for PostgreSQL + Redis) **or** local Postgres 14+ and Redis 7+
- Git

---

## How to install

```bash
git clone https://github.com/naveenallu45/kenpathtracker.git
cd kenpathtracker

npm install --prefix server
npm install --prefix client
```

---

## How to set up the database

### 1. Copy environment files (no real secrets)

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
# Optional: also see root .env.example for the full variable list
```

Edit `JWT_SECRET` in `server/.env` if you want (demo value is fine for local use).

### 2. Start PostgreSQL + Redis

```bash
docker compose up -d db redis
```

| Service | Host port | Notes |
| --- | --- | --- |
| Postgres | **5433** | Avoids conflict with a local Postgres on 5432 |
| Redis | **6379** | Cache + BullMQ |

Default `DATABASE_URL` in `.env.example`:

`postgresql://sweety:sweety@localhost:5433/sweety`

### 3. Migrate schema + seed demo data

```bash
npm run db:migrate --prefix server
npm run db:seed --prefix server
```

The seed creates demo users, sample readings (historical + recent), a doctor–patient assignment, care plan, notifications, medicine logs, and starter Coach messages.

**Demo accounts** (password for all: `Demo1234`):

| Role | Name | Email | Notes |
| --- | --- | --- | --- |
| Patient | Priya Sharma | `priya.sharma@kenpath.app` | Full sample readings + care plan |
| Patient | Arjun Mehta | `arjun.mehta@kenpath.app` | Sparse readings (reminders) |
| Doctor | Dr. Ananya Reddy | `ananya.reddy@kenpath.app` | Both patients assigned |

For classic reports from the brief, pick date **15 Oct 2026**.

---

## How to run the server

```bash
npm run dev --prefix server
# API → http://localhost:5001
# Health → http://localhost:5001/api/health
```

Production-style:

```bash
npm start --prefix server
```

Optional: API in Docker as well:

```bash
docker compose up --build
```

---

## How to run the client

```bash
npm run dev --prefix client
# App → http://localhost:5173
```

Vite proxies `/api` to `http://localhost:5001` when `VITE_API_URL` is empty (recommended for local demos).

Login shortcuts on the login page fill **Priya Sharma** or **Dr. Ananya Reddy**.

---

## How to run tests

```bash
# Server (validation / auth helpers)
npm test --prefix server

# Client (ReadingForm — React Testing Library + Vitest)
npm test --prefix client

# Both (from repo root)
npm test
```

---

## Environment variables

Every variable needed is listed below (also in [`.env.example`](./.env.example), [`server/.env.example`](./server/.env.example), [`client/.env.example`](./client/.env.example)). **No real secrets** are committed.

### Server (`server/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | Yes | API port (default `5001`) |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | Yes | Redis for report cache + BullMQ |
| `JWT_SECRET` | Yes | Secret for signing JWTs |
| `NODE_ENV` | Yes | `development` / `production` / `test` |
| `CLIENT_URL` | Yes | CORS origin for the React app |
| `DISABLE_JOBS` | No | `true` skips starting the BullMQ worker |
| `OPENAI_API_KEY` | No | Optional richer Kenpath Coach answers |
| `OPENAI_MODEL` | No | OpenAI model (default `gpt-4o-mini`) |

### Client (`client/.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | No | Absolute API base URL; leave empty to use the Vite `/api` proxy |

---

## Screenshots

Captured from the running local app (`docs/screenshots/`):

| Screen | Preview |
| --- | --- |
| Login | ![Login](./docs/screenshots/01-login.png) |
| Patient home / dashboard | ![Dashboard](./docs/screenshots/02-dashboard.png) |
| Clinical analytics | ![Analytics](./docs/screenshots/03-analytics.png) |
| Kenpath Coach | ![Coach](./docs/screenshots/04-coach.png) |
| Readings CRUD | ![Readings](./docs/screenshots/05-readings.png) |
| Reports (15 Oct 2026) | ![Reports](./docs/screenshots/06-reports.png) |
| Doctor patients + care | ![Doctor](./docs/screenshots/07-doctor-patients.png) |

### Suggested 2–3 minute screen recording

1. Login as **Priya Sharma** → Home (progress, doctor advice, insights)
2. Add / edit a reading + show a validation message
3. Reports for **15 Oct 2026**
4. Analytics (health score, heatmap, visit PDF)
5. Ask Kenpath Coach a question
6. Log in as **Dr. Ananya Reddy** → patient snapshot + care plan

> **Screen recording:** _optional — add a Loom / QuickTime link here before emailing if you want video in addition to the screenshots above_

---

## Project structure

```
kenpath/
├── client/                 # React (Vite) frontend
│   ├── public/
│   ├── src/
│   ├── .env.example
│   └── vite.config.js
├── server/                 # Express API
│   ├── src/db/             # migrate.js + seed.js
│   ├── tests/
│   └── .env.example
├── docs/screenshots/       # UI screenshots for the submission
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## API overview (core)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | No | Register patient |
| POST | `/api/auth/login` | No | Log in |
| GET | `/api/readings?page=&limit=` | Yes | List readings |
| POST/PUT/DELETE | `/api/readings` | Yes | CRUD readings |
| GET | `/api/reports?date=` | Patient | Daily + MTD + monthly |
| GET | `/api/dashboard` | Patient | Today + streak |
| GET | `/api/analytics` | Patient | TIR, HbA1c est., heatmap |
| POST | `/api/coach/ask` | Patient | Kenpath Coach |
| GET/POST | `/api/medications` | Patient | Medicine check-ins |
| GET/POST | `/api/doctor/patients` | Doctor | Assign / list patients |
| PUT | `/api/doctor/patients/:id/care-plan` | Doctor | Medicines / diet advice |

### Time slots

- `morning` — Morning (fasting)
- `after_breakfast` — After breakfast
- `after_lunch` — After lunch
- `after_dinner` — After dinner

### Validation messages (from the brief)

| Rule | Example message |
| --- | --- |
| Value required | Please enter a glucose value. |
| Whole number 40–600 | Value must be between 40 and 600 mg/dl. |
| One reading per slot per day | You already have an After lunch reading for this date. |
| Max 4 per day | You can add only 4 readings per day. |
| No future dates | Date cannot be in the future. |

---

## Notes

### Assumptions
- Reading dates are calendar `DATE` values (`YYYY-MM-DD`). “Future” is after the server’s UTC today; the client also blocks future dates with the browser’s local date.
- Report **average** = arithmetic mean, rounded to **1 decimal place**.
- **Monthly** report = the **entire previous calendar month** relative to the selected date (e.g. selected 15 Oct → 1–30 Sep).
- **Month-to-date** = 1st of the selected month through the selected date (inclusive).
- Public signup always creates a **patient**. Doctor accounts come from seed (or manual DB insert).
- Reminder “emails” are written as **in-app notifications** + server logs (no SMTP in this assignment).
- Estimated HbA1c uses the common ADAG-style approximation from average glucose — **not** a lab result.
- Kenpath Coach answers from local context by default; OpenAI is optional and never required to run the app.

### What I’d improve with more time
- Broader integration tests against Postgres + Redis in CI
- Timezone-aware “today” per user locale; date-range filters on readings
- Soft deletes / audit trail for clinical-style history
- Real email/SMS for reminders; push notifications
- Deployed staging URL, GitHub Actions CI, and Playwright E2E for the demo flow
- Stronger Coach evaluation harness (golden questions + regression checks)

---

## License

MIT — assignment portfolio piece.
