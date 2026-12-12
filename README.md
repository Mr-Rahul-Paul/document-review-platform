# Document Review Platform

Employees submit document details (title, category, reference number, notes). The backend decides a review status automatically, saves it, and each employee can only ever see their own submissions.

**Stack:** Next.js + TypeScript · FastAPI (Python) · Supabase (Postgres + Auth) · Docker

## Getting started

**Prerequisites:** Docker, Make and a free [Supabase](https://supabase.com) project.

1. In Supabase → **Authentication → Sign In / Providers**, enable **Email** and turn off **Confirm email**.
2. Run `make run`. The first run creates `backend/.env` and `frontend/.env.local` and asks you to fill them in:

   | Value | Where to find it in Supabase |
   |---|---|
   | Project URL, publishable key | Project Settings → API Keys |
   | `SUPABASE_DB_URL` (backend only) | **Connect** → Session pooler connection string |

3. Run `make run` again. It applies the database migrations, then starts the app:
   - Frontend: http://localhost:3000
   - Backend: http://localhost:8000 (API docs at `/docs`)

| Command | What it does |
|---|---|
| `make run` | Apply new migrations, then build and start the app |
| `make migrate` | Apply new migrations only |
| `make stop` | Stop the containers |
| `make test` | Run the backend tests |

## Tests

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.txt
make test
```

Unit tests (rules, validation) run on their own. Integration tests (submission, duplicates, security) need two Supabase users: create them in **Authentication → Users → Add user** (auto-confirm) and set `TEST_USER_A_*` / `TEST_USER_B_*` in `backend/.env`. Without them, integration tests are skipped.

## How it's organised

```
backend/app/
  main.py             app setup and all endpoints
  auth.py             Bearer token → user (verified by Supabase)
  rules.py            status rules, separate from the API
  db.py               database reads and writes
  schema.py           request and response models
  supabase_client.py  creates Supabase clients
backend/tests/        unit and integration tests
frontend/src/         Next.js pages: /, /signup, /signin, /form, /profile
supabase/migrations/  table, constraints, RLS policies, grants
```

| Endpoint | Purpose |
|---|---|
| `POST /submit` | Validate, decide the status, save |
| `GET /submissions` | The signed-in user's submissions, newest first |
| `GET /health` | Liveness check |

**Processing rules** are an ordered list in `rules.py`; the first match wins. Adding a rule means adding one function to the list.

| Condition | Status |
|---|---|
| Missing or blank reference number (always wins) | Incomplete |
| Financial | Manual Review |
| Administrative | Approved |
| Technical | Pending Review |

## Database and migrations

The schema lives in `supabase/migrations/`. `make run` applies it with the Supabase CLI (`supabase db push`), which records applied migrations in `supabase_migrations.schema_migrations`, so each one runs exactly once and later starts skip it. A schema change is a new timestamped file in that folder.

## Security: users only see their own records

Two independent locks:

1. **Backend:** the user id comes only from the verified token, never from the URL, query or body. Every query also filters by that id.
2. **Database (RLS):** the backend queries Supabase *as the user* (it forwards their token, never a service-role key), so Postgres only returns and accepts that user's rows. `user_id` defaults to `auth.uid()`, there are no update or delete policies, and signed-out users have no access.

`tests/test_security.py` shows User A cannot read User B's records by changing the URL or query, putting B's id in the request, or querying Supabase directly.

## Repeated submissions

- **Idempotency key:** the form creates a random key when it opens. Retries and double clicks resend the same key; after a confirmed success the form gets a new one, so intentional new submissions still work.
- **One row per attempt:** the table has `UNIQUE (user_id, idempotency_key)`. A repeated attempt hits that constraint and the backend returns the original record (`200`) instead of creating a new one.
- **Same key, different data** (the form was edited after a timeout): each row stores a hash of its form data. A repeated key with a different hash gets `409 Conflict` and the original is kept; the form then gets a new key, so submitting again saves the edit as a new submission.
- **Two identical requests at the same time:** both try to insert, and Postgres's unique index lets exactly one succeed. The other gets a unique violation, reads the winner's row and returns it. The database decides, not application code, so there is no race. `tests/test_idempotency.py` fires 10 simultaneous requests and checks there is exactly one row.

## AI tools

Claude Code (planning, backend, reviews) and Google Antigravity (frontend, tests). Every change was reviewed line by line and verified with the automated test suite and manual end-to-end checks in the browser and with `curl`.
