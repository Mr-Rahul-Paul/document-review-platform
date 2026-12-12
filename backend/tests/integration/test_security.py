"""Integration tests proving authentication, user isolation, and RLS (Task 3)."""

from uuid import uuid4

from postgrest.exceptions import APIError
import pytest

from app.supabase_client import anon_client, user_client
from conftest import auth_headers, submit

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def b_submission(client, token_b):
    response = submit(client, token_b)
    assert response.status_code == 201
    return response.json()


def _valid_body() -> dict:
    return {
        "title": f"Security check {uuid4()}",
        "category": "Financial",
        "reference_number": "REF-9001",
        "idempotency_key": str(uuid4()),
    }


def test_missing_authorization_header_returns_401(client, b_submission):
    """Unauthenticated calls to POST /submit and GET /submissions are rejected with 401."""
    assert client.post("/submit", json=_valid_body()).status_code == 401
    assert client.get("/submissions").status_code == 401


def test_garbage_token_returns_401(client, b_submission):
    """Requests carrying an invalid bearer token are rejected with 401."""
    bad_headers = auth_headers("not-a-valid-jwt")
    assert client.post("/submit", json=_valid_body(), headers=bad_headers).status_code == 401
    assert client.get("/submissions", headers=bad_headers).status_code == 401


def test_user_a_only_sees_own_submissions(client, token_a, token_b, b_submission):
    """User A's submission list excludes User B's records and contains only A's."""
    a_created = submit(client, token_a)
    assert a_created.status_code == 201
    a_id = a_created.json()["id"]

    a_resp = client.get("/submissions", headers=auth_headers(token_a))
    b_resp = client.get("/submissions", headers=auth_headers(token_b))
    assert a_resp.status_code == 200
    assert b_resp.status_code == 200

    a_ids = {row["id"] for row in a_resp.json()}
    b_ids = {row["id"] for row in b_resp.json()}

    assert a_id in a_ids
    assert b_submission["id"] in b_ids
    assert b_submission["id"] not in a_ids
    assert a_ids.isdisjoint(b_ids)


def test_query_param_user_id_cannot_read_other_users_records(
    client, token_a, token_b, user_b_id, b_submission
):
    """User A can't read User B's records by passing B's id in the query string."""
    a_resp = client.get("/submissions", headers=auth_headers(token_a))
    spoofed_resp = client.get(
        f"/submissions?user_id={user_b_id}", headers=auth_headers(token_a)
    )
    b_resp = client.get("/submissions", headers=auth_headers(token_b))

    assert a_resp.status_code == 200
    assert spoofed_resp.status_code == 200
    assert b_resp.status_code == 200

    a_ids = {row["id"] for row in a_resp.json()}
    spoofed_ids = {row["id"] for row in spoofed_resp.json()}
    b_ids = {row["id"] for row in b_resp.json()}

    assert spoofed_ids == a_ids
    assert b_submission["id"] not in spoofed_ids
    assert spoofed_ids.isdisjoint(b_ids)


def test_body_user_id_cannot_create_record_for_other_user(
    client, token_a, token_b, user_b_id, b_submission
):
    """User A passing User B's id in the POST body still creates a record owned by A."""
    created_resp = submit(client, token_a, user_id=user_b_id)
    assert created_resp.status_code == 201
    created_id = created_resp.json()["id"]

    a_ids = {
        row["id"]
        for row in client.get("/submissions", headers=auth_headers(token_a)).json()
    }
    b_ids = {
        row["id"]
        for row in client.get("/submissions", headers=auth_headers(token_b)).json()
    }

    assert created_id in a_ids
    assert created_id not in b_ids


def test_rls_blocks_user_a_from_reading_user_b_rows_directly(
    token_a, user_b_id, b_submission
):
    """Supabase RLS returns no rows when User A queries User B's user_id directly."""
    result = (
        user_client(token_a)
        .table("submissions")
        .select("*")
        .eq("user_id", user_b_id)
        .execute()
    )
    assert result.data == []


def test_anon_client_cannot_read_submissions_table(b_submission):
    """Signed-out database queries using the anon client are denied access."""
    with pytest.raises(APIError):
        anon_client().table("submissions").select("*").execute()
