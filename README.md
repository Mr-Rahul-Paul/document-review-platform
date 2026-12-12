# Document Review Platform

Employees submit document details (title, category, reference number, notes). The backend decides a review status automatically, saves it, and each employee can see only their own submissions.

**Stack:** Next.js + TypeScript · FastAPI (Python) · Supabase (Postgres + Auth) · Docker

## Getting started

**Prerequisites:** Docker, Make, a free [Supabase](https://supabase.com) project.

1. **Database:** in Supabase → SQL Editor, run [`supabase/migrations/20261212000000_create_submissions.sql`](supabase/migrations/20261212000000_create_submissions.sql).
2. **Auth:** Supabase → Authentication → Sign In / Providers: enable **Email**, turn **off "Confirm email"**.
3. **Environment:** copy the templates and fill in the Project URL and publishable key (Supabase → Project Settings → API Keys):
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.local
   ```
4. **Run:**
   ```bash
   make run
   ```
   Frontend: http://localhost:3000 · Backend: http://localhost:8000 (API docs at `/docs`). Stop with `make stop`.

## Tests

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.txt
make test
```

Unit tests (rules, validation) need nothing else. Integration tests (submission, duplicates, security) need two Supabase users: create them in Authentication → Users → Add user (auto-confirm) and set `TEST_USER_A_*` / `TEST_USER_B_*` in `backend/.env`. Without them, integration tests are skipped.

## API

| Endpoint | Purpose |
|---|---|
| `POST /submit` | Validate, decide the status, save. `201` new, `200` repeated attempt |
| `GET /submissions` | The signed-in user's submissions, newest first |
| `GET /health` | Liveness check |

All except `/health` need `Authorization: Bearer <access_token>`. Sign up / sign in go directly from the frontend to Supabase Auth.

## How it's organised

```
backend/app/
  main.py             app setup + all endpoints
  auth.py             Bearer token → user (verified by Supabase)
  rules.py            status rules, separate from the API
  db.py               database reads/writes
  schema.py           request/response models (Pydantic)
  supabase_client.py  creates Supabase clients
backend/tests/        unit + integration tests
frontend/src/         Next.js pages (/, /signup, /signin, /form, /profile)
supabase/migrations/  table, constraints, RLS policies, grants
```

**Processing rules** live in `rules.py` as an ordered list; the first match wins. A missing reference number is first, so it always wins. Adding a rule means adding one function to the list.

| Condition | Status |
|---|---|
| Missing or blank reference number | Incomplete |
| Financial | Manual Review |
| Administrative | Approved |
| Technical | Pending Review |

## Security: users only see their own records

Two independent locks:

1. **Backend:** the user id comes only from the verified token, never from the URL, query or body. Every query also filters by that id.
2. **Database (RLS):** the backend queries Supabase *as the user* (it forwards their token, never a service-role key), so Postgres itself only returns and accepts that user's rows. `user_id` defaults to `auth.uid()`; there are no update/delete policies; signed-out users have no access.

`tests/test_security.py` shows User A cannot read User B's records by changing the URL/query, putting B's id in the request, or querying Supabase directly.

## Repeated submissions

- The form creates a random **idempotency key** when it opens. Retries and double clicks resend the same key; after a confirmed success the form gets a new key, so intentional new submissions still work.
- The table has `UNIQUE (user_id, idempotency_key)`. A repeated attempt hits that constraint, and the backend returns the original record (`200`) instead of creating a new one.
- **Two identical requests at the same time:** both try to insert; Postgres's unique index lets exactly one succeed. The other gets a unique-violation, reads the winner's row and returns it. The database decides, not application code, so there's no race. `tests/test_idempotency.py` fires 10 simultaneous requests and checks there is exactly one row.

## AI tools

Claude Code (planning, backend, reviews) and Google Antigravity (frontend, tests). Every change was reviewed line by line; output was verified with the automated test suite (31 tests) and manual end-to-end checks in the browser and with `curl`.

## Not done / next steps

- **Same key, different data** (user edits after a timeout): currently returns the original record; it should return `409 Conflict` by storing a hash of the request.
- Token verification calls Supabase on every request; verifying the JWT locally (JWKS) would be faster.
- The frontend container runs the Next.js dev server; production would use `next build` with build-time env vars.
- No frontend tests.
