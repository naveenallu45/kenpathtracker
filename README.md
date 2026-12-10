# Kenpath — Blood Glucose Tracker

A small MERN-style web app (React + Node/Express + **PostgreSQL**) where a diabetes patient records up to **4 blood glucose readings per day** and views daily / month-to-date / monthly reports.

Built as the take-home assignment for **Junior Full Stack Developer – JavaScript & AI** at Kenpath.


## Features

### Required
- Sign up / log in (JWT) with passwords hashed via **bcrypt**
- Users only see their own readings
- Add / view / edit / delete readings (date, time slot, value in mg/dl)
- Validation with the exact error messages from the brief
- Daily, month-to-date and previous-month reports (highest, lowest, average to 1 decimal, count + empty states)

### Bonus (included)
- Pagination on `GET /api/readings?page=1&limit=20`
- Month-to-date line chart (Recharts)
- `docker-compose.yml` for PostgreSQL, Redis, and the API
- React Testing Library tests for the reading form
- **Redis** report caching (cleared when a reading is created/updated/deleted)
- **BullMQ** daily reminder job for patients with fewer than 4 readings
- **Doctor role** — assign patients and view their reports
- **Dashboard** — today’s progress, 7-day stats, streak + smart insights
- **Smart insights** — plain-language sugar patterns + “what you can do”
- **Diet tips for balance** — simple food ideas with everyday examples
- **Kenpath Coach** — context-aware AI chat over readings, diet tips, and doctor advice (local engine; optional OpenAI)
- **Clinical analytics** — time-in-range, estimated HbA1c, health score, 28-day heatmap, week comparison
- **Medicine check-ins** — daily taken/missed logging that feeds adherence into the health score
- **Visit-ready summary PDF** — talking points for clinic visits (patient + doctor)
- **Doctor care plans** — medicines, diet, habits, and a note sent to the patient Home screen
- **In-app notifications** — reminders + when a doctor shares new advice
- **Profile & goals** — name, password change, personal glucose targets
- **Reading notes** — optional context on each reading (meals, stress, etc.)
- **PDF + CSV export** for reports / readings
- **Glucose status badges** (low / in range / elevated / high)
- Toast confirmations for save / update / delete

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React (Vite), React Router, Recharts |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Cache / jobs | Redis + BullMQ |
| Auth | JWT + bcrypt |

## Project structure

```
kenpath/
├── client/                 # React (Vite) frontend
│   ├── public/
│   ├── src/
│   │   ├── api/            # HTTP client + API helpers
│   │   ├── components/     # Shared UI
│   │   ├── context/        # Auth context
│   │   ├── pages/          # Route screens
│   │   ├── styles/
│   │   └── test/
│   ├── .env.example
│   └── vite.config.js
├── server/                 # Express API
│   ├── src/
│   │   ├── config/         # DB + Redis
│   │   ├── controllers/
│   │   ├── db/             # migrate + seed
│   │   ├── jobs/           # BullMQ reminders
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/       # report builder + cache
│   │   └── utils/
│   ├── tests/
│   ├── Dockerfile
│   └── .env.example
├── docker-compose.yml
├── .env.example
└── README.md
```

## Prerequisites

- Node.js 18+ (tested with Node 20/24)
- Docker (recommended for PostgreSQL + Redis) **or** local Postgres 14+ and Redis 7+

## Quick start

### 1. Clone and install

```bash
git clone <your-repo-url>
cd kenpath
npm install --prefix server
npm install --prefix client
```

### 2. Environment

```bash
cp .env.example server/.env
# edit JWT_SECRET if you like
```

### 3. Start PostgreSQL + Redis

With Docker (recommended):

```bash
docker compose up -d db redis
```

- Postgres: host port **5433** (`DATABASE_URL=...@localhost:5433/sweety`)
- Redis: host port **6379** (`REDIS_URL=redis://localhost:6379`)

### 4. Migrate and seed

```bash
npm run db:migrate --prefix server
npm run db:seed --prefix server
```

Demo accounts (password for all: `Demo1234`):

| Role | Name | Email | Notes |
| --- | --- | --- | --- |
| Patient | Priya Sharma | `priya.sharma@kenpath.app` | Sep–Oct 2026 sample readings |
| Patient | Arjun Mehta | `arjun.mehta@kenpath.app` | Few readings — triggers reminder job |
| Doctor | Dr. Ananya Reddy | `ananya.reddy@kenpath.app` | Already assigned both patients |

Use selected date **15 Oct 2026** on reports.

### 5. Run the API and client

Terminal 1 — API:

```bash
npm run dev --prefix server
# http://localhost:5001
```

Terminal 2 — React app:

```bash
npm run dev --prefix client
# http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:5001` (macOS often occupies 5000 with AirPlay Receiver).

### Optional: run API in Docker too

```bash
docker compose up --build
```

Then still run the client locally with `npm run dev --prefix client`.

## API overview

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | No | Register |
| POST | `/api/auth/login` | No | Log in |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/readings?page=&limit=` | Yes | List readings (paginated) |
| POST | `/api/readings` | Yes | Create reading |
| PUT | `/api/readings/:id` | Yes | Update reading |
| DELETE | `/api/readings/:id` | Yes | Delete reading |
| GET | `/api/reports?date=YYYY-MM-DD` | Yes (patient) | Daily + MTD + monthly reports (Redis-cached) |
| GET | `/api/dashboard` | Yes (patient) | Today progress + week summary + streak |
| GET | `/api/doctor/patients` | Doctor | List assigned patients |
| POST | `/api/doctor/patients` | Doctor | Assign patient by email |
| GET | `/api/doctor/patients/:id/reports?date=` | Doctor | View a patient’s reports |
| POST | `/api/jobs/reminders/run` | Doctor | Queue BullMQ reminder job now |

### Time slots

- `morning` — Morning (fasting)
- `after_breakfast` — After breakfast
- `after_lunch` — After lunch
- `after_dinner` — After dinner

### Validation (server + UI)

| Rule | Example message |
| --- | --- |
| Value required | Please enter a glucose value. |
| Whole number 40–600 | Value must be between 40 and 600 mg/dl. |
| One reading per slot per day | You already have an After lunch reading for this date. |
| Max 4 per day | You can add only 4 readings per day. |
| No future dates | Date cannot be in the future. |

## Tests

```bash
# Server (unit / validation + bcrypt)
npm test --prefix server

# Client (ReadingForm with React Testing Library)
npm test --prefix client

# Both
npm test
```

## Environment variables

See [`.env.example`](./.env.example) (also mirrored in `server/.env.example`):

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `5001`) |
| `DATABASE_URL` | Postgres connection string |
| `REDIS_URL` | Redis for report cache + BullMQ |
| `JWT_SECRET` | Secret for signing JWTs |
| `NODE_ENV` | `development` / `production` / `test` |
| `CLIENT_URL` | CORS origin for the React app |
| `DISABLE_JOBS` | Set `true` to skip starting the BullMQ worker |
| `VITE_API_URL` | Optional absolute API URL for the client |

### Redis cache + BullMQ
- Report responses are cached in Redis under `reports:{userId}:{date}` (1 hour TTL) on the server — this is not shown in the UI.
- Create / update / delete reading clears that user’s report keys.
- A BullMQ repeatable job runs daily at 20:00 and logs patients with fewer than 4 readings that day.
- Doctors can also click **Run reminder job** (or `POST /api/jobs/reminders/run`) to queue a check immediately — watch the API console for `[reminder]` lines.

## Notes

### Assumptions
- Dates are stored and compared as calendar `DATE` values (`YYYY-MM-DD`). “Future” means after today’s UTC date from the server clock; the client also blocks future dates using the browser’s local date for a better UX.
- Average is arithmetic mean of values in the range, rounded to **1 decimal place**.
- **Monthly** report = the **entire previous calendar month** relative to the selected date (per the assignment example: selected 15 Oct → 1 Sep – 30 Sep).
- **Month-to-date** = 1st of the selected month through the selected date (inclusive).
- Public signup always creates a **patient**. Doctor accounts are provisioned via seed (or DB).
- Reminder “emails” are logged to the server console (no real SMTP in this assignment).

### What I’d improve with more time
- Integration tests against a real Postgres + Redis test stack
- Date-range filter on readings list; timezone-aware “today” per user locale
- Soft deletes / audit trail for clinical-style history
- Real email/SMS delivery for reminders
- Deployed staging URL + CI pipeline

## Screenshots / recording

Add screenshots or a short 2–3 minute screen recording here before submitting (login → add reading → validation error → reports for 15 Oct 2026).

## License

MIT — assignment portfolio piece.
