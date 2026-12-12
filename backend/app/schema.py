"""The shapes of data going in and out of the API."""

import hashlib
import json
from datetime import datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, field_validator


class Category(str, Enum):
    FINANCIAL = "Financial"
    ADMINISTRATIVE = "Administrative"
    TECHNICAL = "Technical"


class Status(str, Enum):
    INCOMPLETE = "Incomplete"
    MANUAL_REVIEW = "Manual Review"
    APPROVED = "Approved"
    PENDING_REVIEW = "Pending Review"


class SubmissionRequest(BaseModel):
    """What the frontend sends to POST /submit."""

    title: str
    category: Category
    reference_number: str | None = None
    notes: str | None = None  # optional
    idempotency_key: UUID  # same key = same attempt, prevents double submission

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, title: str) -> str:
        # A title that is only spaces counts as missing.
        title = title.strip()
        if not title:
            raise ValueError("Document title is required.")
        return title

    @field_validator("reference_number", "notes")
    @classmethod
    def blank_means_missing(cls, value: str | None) -> str | None:
        # "   " becomes None, so a blank reference number triggers the Incomplete rule.
        if value is None:
            return None
        return value.strip() or None

    def content_hash(self) -> str:
        """Fingerprint of the form data (not the key), to spot a key reused for different data."""
        content = self.model_dump(mode="json", exclude={"idempotency_key"})
        return hashlib.sha256(json.dumps(content, sort_keys=True).encode()).hexdigest()


class Submission(BaseModel):
    """A saved submission, as sent back to the frontend."""

    id: UUID
    title: str
    category: Category
    reference_number: str | None
    notes: str | None
    status: Status
    created_at: datetime
