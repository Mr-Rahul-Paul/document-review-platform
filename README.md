# Document Review Platform

Employees submit document details (title, category, reference number, notes). The backend decides a review status automatically, saves it, and each employee can see only their own submissions.

**Stack:** Next.js + TypeScript · FastAPI (Python) · Supabase (Postgres + Auth) · Docker

## Getting started

**Prerequisites:** Docker, Make, a free [Supabase](https://supabase.com) project.

1. In Supabase → Authentication → Sign In / Providers: enable **Email** and turn **off "Confirm email"**.
2. Run:
   ```bash
   make run
   ```
   The first time, this creates `backend/.env` and `frontend/.env.local` and asks you to fill them in:

   | Value | Where to find it in Supabase |
   |---|---|
   | Project URL, publishable key | Project Settings → API Keys |
   | `SUPABASE_DB_URL` (backend only) | **Connect** → Session pooler connection string |

3. Run `make run` again. It applies the database migrations, then starts the app:
   Frontend http://localhost:3000 · Backend http://localhost:8000 (API docs at `/docs`). Stop with `make stop`.

## Tests

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.txt
make test
```

Unit tests (rules, validation) need nothing else. Integration tests (submission, duplicates, security) need two Supabase users: create them in Authentication → Users → Add user (auto-confirm) and set `TEST_USER_A_*` / `TEST_USER_B_*` in `backend/.env`. Without them, integration tests are skipped.

## Security: users only see their own records

Two independent locks:

1. **Backend:** the user id comes only from the verified token, never from the URL, query or body. Every query also filters by that id.
2. **Database (RLS):** the backend queries Supabase *as the user* (it forwards their token, never a service-role key), so Postgres itself only returns and accepts that user's rows. `user_id` defaults to `auth.uid()`; there are no update/delete policies; signed-out users have no access.

`tests/test_security.py` shows User A cannot read User B's records by changing the URL/query, putting B's id in the request, or querying Supabase directly.

## Repeated submissions

- The form creates a random **idempotency key** when it opens. Retries and double clicks resend the same key; after a confirmed success the form gets a new key, so intentional new submissions still work.
- The table has `UNIQUE (user_id, idempotency_key)`. A repeated attempt hits that constraint, and the backend returns the original record (`200`) instead of creating a new one.
- **Same key, different data** (the user edited the form after a timeout): each row stores a hash of its form data. If a repeated key comes with a different hash, the backend returns `409 Conflict` and keeps the original; the form then gets a new key, so submitting again saves the edit as a new submission.
- **Two identical requests at the same time:** both try to insert; Postgres's unique index lets exactly one succeed. The other gets a unique-violation, reads the winner's row and returns it. The database decides, not application code, so there's no race. `tests/test_idempotency.py` fires 10 simultaneous requests and checks there is exactly one row.

## AI tools

Claude Code (planning, backend, reviews) and Google Antigravity (frontend, tests). Every change was reviewed line by line; output was verified with the automated test suite and manual end-to-end checks in the browser and with `curl`.
