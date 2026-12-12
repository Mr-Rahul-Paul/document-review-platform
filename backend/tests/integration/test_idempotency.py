"""Integration tests for idempotent submission handling (Task 4)."""

from concurrent.futures import ThreadPoolExecutor
import threading
from uuid import uuid4

import pytest

from conftest import auth_headers, submit

pytestmark = pytest.mark.integration


def test_same_idempotency_key_returns_existing_record(client, token_a):
    key = str(uuid4())
    title = f"Duplicate check {uuid4()}"

    first = submit(client, token_a, title=title, idempotency_key=key)
    second = submit(client, token_a, title=title, idempotency_key=key)

    assert first.status_code == 201
    assert second.status_code == 200

    created_id = first.json()["id"]
    assert second.json()["id"] == created_id

    submissions = client.get("/submissions", headers=auth_headers(token_a)).json()
    matching_ids = [row["id"] for row in submissions if row["id"] == created_id]
    assert len(matching_ids) == 1


def test_same_data_with_new_key_creates_new_record(client, token_a):
    title = f"Intentional repeat {uuid4()}"

    first = submit(client, token_a, title=title, idempotency_key=str(uuid4()))
    second = submit(client, token_a, title=title, idempotency_key=str(uuid4()))

    assert first.status_code == 201
    assert second.status_code == 201
    assert first.json()["id"] != second.json()["id"]


def test_concurrent_same_key_creates_only_one_record(client, token_a):
    key = str(uuid4())
    title = f"Concurrent submit {uuid4()}"
    num_threads = 10
    barrier = threading.Barrier(num_threads, timeout=10)

    def send_once():
        barrier.wait()
        return submit(client, token_a, title=title, idempotency_key=key)

    with ThreadPoolExecutor(max_workers=num_threads) as pool:
        futures = [pool.submit(send_once) for _ in range(num_threads)]
        responses = [future.result() for future in futures]

    statuses = [response.status_code for response in responses]
    assert statuses.count(201) == 1
    assert statuses.count(200) == num_threads - 1

    returned_ids = {response.json()["id"] for response in responses}
    assert len(returned_ids) == 1
    created_id = returned_ids.pop()

    submissions = client.get("/submissions", headers=auth_headers(token_a)).json()
    matching_ids = [row["id"] for row in submissions if row["id"] == created_id]
    assert len(matching_ids) == 1


def test_same_key_with_different_data_returns_409(client, token_a):
    """Reusing a key for different details is rejected; the original record is unchanged."""
    key = str(uuid4())
    original_title = f"Before edit {uuid4()}"

    first = submit(client, token_a, title=original_title, idempotency_key=key)
    edited = submit(client, token_a, title=f"After edit {uuid4()}", idempotency_key=key)

    assert first.status_code == 201
    assert edited.status_code == 409

    submissions = client.get("/submissions", headers=auth_headers(token_a)).json()
    created = [row for row in submissions if row["id"] == first.json()["id"]]
    assert len(created) == 1
    assert created[0]["title"] == original_title
