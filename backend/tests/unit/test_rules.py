"""Unit tests for the document status processing rules."""

from uuid import uuid4

import pytest

from app.rules import decide_status
from app.schema import Category, Status, SubmissionRequest


def make_submission(category: Category, reference_number: str | None) -> SubmissionRequest:
    return SubmissionRequest(
        title="Test document",
        category=category,
        reference_number=reference_number,
        idempotency_key=uuid4(),
    )


def test_financial_with_reference_is_manual_review():
    assert decide_status(make_submission(Category.FINANCIAL, "REF-1001")) == Status.MANUAL_REVIEW


def test_administrative_with_reference_is_approved():
    assert decide_status(make_submission(Category.ADMINISTRATIVE, "REF-1002")) == Status.APPROVED


def test_technical_with_reference_is_pending_review():
    assert decide_status(make_submission(Category.TECHNICAL, "REF-1003")) == Status.PENDING_REVIEW


@pytest.mark.parametrize("category", list(Category))
@pytest.mark.parametrize("reference_number", [None, "", "   "])
def test_missing_or_blank_reference_is_incomplete_for_every_category(
    category: Category,
    reference_number: str | None,
):
    assert decide_status(make_submission(category, reference_number)) == Status.INCOMPLETE


def test_missing_reference_wins_over_category():
    status = decide_status(make_submission(Category.FINANCIAL, None))
    assert status == Status.INCOMPLETE
    assert status != Status.MANUAL_REVIEW
