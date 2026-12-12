.PHONY: run migrate stop test test-e2e env

# Build and start everything. Database migrations are applied first.
run: env
	docker compose up --build

# Apply database migrations only.
migrate: env
	docker compose run --rm migrate

# Stop and remove the containers.
stop:
	docker compose down

# Run backend tests (unit + integration) and frontend unit tests.
test:
	cd backend && .venv/bin/python -m pytest -v
	cd frontend && npm test

# Run browser end-to-end tests (starts the backend and frontend if they aren't running).
test-e2e:
	cd frontend && npx playwright test

# First run: create the env files from the templates, and stop until they are filled in.
env:
	@test -f backend/.env || cp backend/.env.example backend/.env
	@test -f frontend/.env.local || cp frontend/.env.example frontend/.env.local
	@if grep -q "your-project-ref" backend/.env frontend/.env.local || grep -q "^SUPABASE_DB_URL=$$" backend/.env; then \
		echo "Fill in your Supabase values in backend/.env and frontend/.env.local, then run 'make run' again."; \
		exit 1; \
	fi
