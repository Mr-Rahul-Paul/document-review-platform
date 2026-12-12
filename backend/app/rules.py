"""Processing rules that decide a submission's status.

Rules are checked in order and the first one that returns a status wins.
To add a rule: write a function and add it to RULES.
"""

from app.schema import Category, Status, SubmissionRequest

STATUS_BY_CATEGORY = {
    Category.FINANCIAL: Status.MANUAL_REVIEW,
    Category.ADMINISTRATIVE: Status.APPROVED,
    Category.TECHNICAL: Status.PENDING_REVIEW,
}


def missing_reference_number(submission: SubmissionRequest) -> Status | None:
    """No reference number means Incomplete, whatever the category."""
    if not submission.reference_number:
        return Status.INCOMPLETE
    return None


def status_for_category(submission: SubmissionRequest) -> Status | None:
    """Otherwise the status depends on the category."""
    return STATUS_BY_CATEGORY.get(submission.category)


# Checked top to bottom, first match wins. Order matters.
RULES = [
    missing_reference_number,
    status_for_category,
]


def decide_status(submission: SubmissionRequest) -> Status:
    """The one function the API calls: run the rules and return the status."""
    for rule in RULES:
        status = rule(submission)
        if status is not None:
            return status
    raise ValueError(f"No rule matched category {submission.category}.")
