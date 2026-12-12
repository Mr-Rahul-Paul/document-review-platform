"""Database access for the submissions table.

Every query runs with the logged-in user's token, so Supabase Row Level
Security limits it to that user's rows. Reads also filter by user_id
explicitly, so the backend never relies on RLS alone.
"""

from postgrest.exceptions import APIError

from app.auth import CurrentUser
from app.schema import Status, SubmissionRequest
from app.supabase_client import user_client

TABLE = "submissions"

# Postgres error code for "this row breaks a UNIQUE constraint".
UNIQUE_VIOLATION = "23505"


class KeyReusedWithDifferentData(Exception):
    """The idempotency key was already used for a submission with different data."""


def save_submission(
    user: CurrentUser, submission: SubmissionRequest, status: Status
) -> tuple[dict, bool]:
    """Save a submission and return (row, created).

    If this idempotency key was already used, nothing new is saved:
    the original row is returned with created=False. If the key was used for
    different data, KeyReusedWithDifferentData is raised.
    """
    client = user_client(user.access_token)

    # user_id is not set here: the database fills it in from the token.
    row = {
        **submission.model_dump(mode="json"),
        "status": status.value,
        "request_hash": submission.content_hash(),
    }

    try:
        result = client.table(TABLE).insert(row).execute()
        return result.data[0], True
    except APIError as error:
        # Any error other than "key already used" is a real failure.
        if error.code != UNIQUE_VIOLATION:
            raise

    # Same attempt sent again (a retry or a double click): return the first row.
    result = (
        client.table(TABLE)
        .select("*")
        .eq("user_id", user.id)
        .eq("idempotency_key", row["idempotency_key"])
        .single()
        .execute()
    )
    original = result.data

    # Same key but the data changed (e.g. the user edited the form after a timeout).
    if original["request_hash"] != row["request_hash"]:
        raise KeyReusedWithDifferentData()

    return original, False


def list_submissions(user: CurrentUser) -> list[dict]:
    """The user's submissions, newest first."""
    result = (
        user_client(user.access_token)
        .table(TABLE)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data
