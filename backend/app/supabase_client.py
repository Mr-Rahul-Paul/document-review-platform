"""The one place Supabase clients are created."""

from supabase import Client, create_client

from app.config import settings


def anon_client() -> Client:
    """A client with no user attached. Used only to check who a token belongs to."""
    return create_client(settings.supabase_url, settings.supabase_publishable_key)


def user_client(access_token: str) -> Client:
    """A client that acts as the user who owns this token.

    Postgres sees the user's token, so Row Level Security applies to every query.
    """
    client = anon_client()
    client.postgrest.auth(access_token)
    return client
