"""Shared fixtures and helpers for backend unit and integration tests."""

import os
from pathlib import Path
from uuid import uuid4

import pytest
from dotenv import load_dotenv
from fastapi.testclient import TestClient

from app.main import app
from app.supabase_client import anon_client

ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
TEST_USER_ENV_VARS = (
    "TEST_USER_A_EMAIL",
    "TEST_USER_A_PASSWORD",
    "TEST_USER_B_EMAIL",
    "TEST_USER_B_PASSWORD",
)

load_dotenv(dotenv_path=ENV_PATH, override=False)


def _missing_test_user_vars() -> list[str]:
    return [name for name in TEST_USER_ENV_VARS if not (os.getenv(name) or "").strip()]


def _sign_in(email_var: str, password_var: str):
    missing = _missing_test_user_vars()
    if missing:
        pytest.skip(
            f"Skipping integration tests: missing {', '.join(missing)} in backend/.env."
        )

    email = os.environ[email_var].strip()
    password = os.environ[password_var]
    response = anon_client().auth.sign_in_with_password(
        {"email": email, "password": password}
    )
    if response.session is None or response.user is None:
        raise RuntimeError(f"Supabase sign-in returned no session for {email_var}.")
    return response


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def submit(client: TestClient, token: str, **fields):
    """Post a valid submission with a fresh idempotency key and unique title."""
    payload = {
        "title": f"Test document {uuid4()}",
        "category": "Financial",
        "reference_number": "REF-1001",
        "notes": "Automated test submission",
        "idempotency_key": str(uuid4()),
    }
    payload.update(fields)
    return client.post("/submit", json=payload, headers=auth_headers(token))


@pytest.fixture(autouse=True)
def skip_integration_without_test_users(request: pytest.FixtureRequest):
    if request.node.get_closest_marker("integration"):
        missing = _missing_test_user_vars()
        if missing:
            pytest.skip(
                f"Skipping integration tests: missing {', '.join(missing)} in backend/.env."
            )


@pytest.fixture(scope="session")
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture(scope="session")
def _user_a_auth():
    return _sign_in("TEST_USER_A_EMAIL", "TEST_USER_A_PASSWORD")


@pytest.fixture(scope="session")
def _user_b_auth():
    return _sign_in("TEST_USER_B_EMAIL", "TEST_USER_B_PASSWORD")


@pytest.fixture(scope="session")
def token_a(_user_a_auth) -> str:
    return _user_a_auth.session.access_token


@pytest.fixture(scope="session")
def token_b(_user_b_auth) -> str:
    return _user_b_auth.session.access_token


@pytest.fixture(scope="session")
def user_a_id(_user_a_auth) -> str:
    return _user_a_auth.user.id


@pytest.fixture(scope="session")
def user_b_id(_user_b_auth) -> str:
    return _user_b_auth.user.id
