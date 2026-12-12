.PHONY: run stop test

# Build and start the backend and frontend containers.
run:
	docker compose up --build

# Stop and remove the containers.
stop:
	docker compose down

# Run backend unit and integration tests.
test:
	cd backend && .venv/bin/python -m pytest -v
