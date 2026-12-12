"""FastAPI app: setup (CORS) and all API endpoints.

    GET  /health        is the backend running?
    POST /submit        validate, decide the status, save (409 if a key is reused for different data)
    GET  /submissions   the logged-in user's submissions

Each endpoint stays short; the real work lives in auth.py, rules.py and db.py.
"""

from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware

from app import db
from app.auth import CurrentUser, get_current_user
from app.config import settings
from app.rules import decide_status
from app.schema import Submission, SubmissionRequest

app = FastAPI(title="Document Review API")

# Only the frontend's address may call this API from a browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/submit", response_model=Submission, status_code=201)
def submit(
    submission: SubmissionRequest,  # FastAPI validates this: bad data gets a 422
    response: Response,
    user: CurrentUser = Depends(get_current_user),  # no valid token gets a 401
):
    status = decide_status(submission)

    try:
        saved, created = db.save_submission(user, submission, status)
    except db.KeyReusedWithDifferentData:
        raise HTTPException(
            status_code=409,
            detail="This form was already submitted with different details. "
            "Submit again to save it as a new submission.",
        )

    if not created:
        response.status_code = 200  # same attempt sent again, not a new record

    return saved


@app.get("/submissions", response_model=list[Submission])
def my_submissions(user: CurrentUser = Depends(get_current_user)):
    # The user comes from the token, so there is no way to ask for someone else's.
    return db.list_submissions(user)
