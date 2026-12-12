"""Unit tests for the request fingerprint used to detect a reused idempotency key."""

from uuid import uuid4

from app.schema import SubmissionRequest


def make(**fields) -> SubmissionRequest:
    data = {"title": "Report", "category": "Financial", "reference_number": "REF-1"}
    data.update(fields)
    return SubmissionRequest(idempotency_key=uuid4(), **data)


def test_same_data_gives_same_hash_even_with_different_keys():
    """The key itself is not part of the fingerprint, only the form data."""
    assert make().content_hash() == make().content_hash()


def test_changed_data_gives_different_hash():
    """Editing any field changes the fingerprint."""
    assert make().content_hash() != make(title="Edited report").content_hash()


def test_blank_and_missing_reference_give_same_hash():
    """Values are compared after cleanup, so "   " and no reference count as the same."""
    assert make(reference_number="   ").content_hash() == make(reference_number=None).content_hash()
