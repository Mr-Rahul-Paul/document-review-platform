"""Who is calling?

Reads the `Authorization: Bearer <access_token>` header and asks Supabase
which user owns that token. Any endpoint that needs a logged-in user adds:

    user: CurrentUser = Depends(get_current_user)
"""

from dataclasses import dataclass

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase_auth.errors import AuthError

from app.supabase_client import anon_client

# auto_error=False so we can return our own clear 401 message when the header is missing.
bearer_scheme = HTTPBearer(auto_error=False)
supabase = anon_client()

INVALID_SESSION = "Your session is invalid or has expired. Sign in again."


@dataclass
class CurrentUser:
    """The logged-in user. The id always comes from the verified token, never from the client."""

    id: str
    access_token: str  # passed on to the database so Row Level Security applies


def unauthorized(message: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=message,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> CurrentUser:
    if credentials is None:
        raise unauthorized("Sign in to continue.")

    access_token = credentials.credentials

    # Supabase checks the token's signature and expiry, and returns its owner.
    try:
        response = supabase.auth.get_user(access_token)
    except AuthError:
        raise unauthorized(INVALID_SESSION)

    if response is None or response.user is None:
        raise unauthorized(INVALID_SESSION)

    return CurrentUser(id=response.user.id, access_token=access_token)
