.PHONY: run migrate stop test env

# Build and start everything. Database migrations are applied first.
run: env
	docker compose up --build

# Apply database migrations only.
migrate: env
	docker compose run --rm migrate

# Stop and remove the containers.
stop:
	docker compose down

# Run backend unit and integration tests.
test:
	cd backend && .venv/bin/python -m pytest -v

# First run: create the env files from the templates, and stop until they are filled in.
env:
	@test -f backend/.env || cp backend/.env.example backend/.env
	@test -f frontend/.env.local || cp frontend/.env.example frontend/.env.local
	@if grep -q "your-project-ref" backend/.env frontend/.env.local || grep -q "^SUPABASE_DB_URL=$$" backend/.env; then \
		echo "Fill in your Supabase values in backend/.env and frontend/.env.local, then run 'make run' again."; \
		exit 1; \
	fi
