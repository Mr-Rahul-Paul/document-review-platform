"""Unit tests for request validation on POST /submit."""

from unittest.mock import patch
from uuid import uuid4

import pytest

from app.auth import CurrentUser, get_current_user
from app.main import app


@pytest.fixture
def authenticated_mock_db():
    app.dependency_overrides[get_current_user] = lambda: CurrentUser(
        id="00000000-0000-0000-0000-000000000001",
        access_token="fake-token",
    )
    with patch("app.db.save_submission") as save_mock:
        try:
            yield save_mock
        finally:
            app.dependency_overrides.clear()


def _valid_payload() -> dict:
    return {
        "title": "Monthly expense report",
        "category": "Financial",
        "reference_number": "REF-1001",
        "notes": "Department expenses",
        "idempotency_key": str(uuid4()),
    }


@pytest.mark.parametrize(
    "mutation",
    [
        pytest.param(lambda p: p.pop("title"), id="missing_title"),
        pytest.param(lambda p: p.__setitem__("title", "   "), id="blank_title"),
        pytest.param(lambda p: p.__setitem__("category", "Legal"), id="unsupported_category"),
        pytest.param(lambda p: p.pop("category"), id="missing_category"),
        pytest.param(lambda p: p.pop("idempotency_key"), id="missing_idempotency_key"),
        pytest.param(
            lambda p: p.__setitem__("idempotency_key", "not-a-uuid"),
            id="non_uuid_idempotency_key",
        ),
    ],
)
def test_invalid_submission_returns_422_without_hitting_db(
    client, authenticated_mock_db, mutation
):
    payload = _valid_payload()
    mutation(payload)

    response = client.post("/submit", json=payload)

    assert response.status_code == 422
    authenticated_mock_db.assert_not_called()
