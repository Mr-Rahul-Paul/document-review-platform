"""Integration tests for POST /submit and GET /submissions."""

from uuid import uuid4

import pytest

from conftest import auth_headers, submit

pytestmark = pytest.mark.integration


def test_successful_submission(client, token_a):
    response = submit(
        client,
        token_a,
        title=f"Monthly expense report {uuid4()}",
        category="Financial",
        reference_number="REF-1001",
    )

    assert response.status_code == 201
    body = response.json()
    assert body["id"]
    assert body["status"] == "Manual Review"
    assert body["created_at"]
    assert "user_id" not in body


def test_new_submission_appears_at_top_of_list(client, token_a):
    created_response = submit(
        client,
        token_a,
        title=f"Newest report {uuid4()}",
        category="Financial",
        reference_number="REF-2002",
    )
    assert created_response.status_code == 201
    created = created_response.json()

    list_response = client.get("/submissions", headers=auth_headers(token_a))
    assert list_response.status_code == 200
    submissions = list_response.json()
    assert len(submissions) >= 1
    assert submissions[0]["id"] == created["id"]
