import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.optimisation.queue_manager import store

client = TestClient(app)
EVENT = {"event_id": "e1", "tracking_id": "t1", "estimated_quantity": 10, "confidence": 0.9}


@pytest.fixture(autouse=True)
def clean(monkeypatch):
    store.reset()
    monkeypatch.setenv("STAFF_PASSWORD", "test-staff")
    monkeypatch.setenv("ADMIN_PASSWORD", "test-admin")


def auth(role):
    body = {"username": role, "password": f"test-{role}"}
    token = client.post("/api/v1/auth/login", json=body).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_duplicate_event_is_not_booked_twice():
    first = client.post("/api/v1/events/arrivals", json=EVENT).json()
    second = client.post("/api/v1/events/arrivals", json=EVENT).json()
    assert first == second and len(store.visits) == 1


def test_display_hides_private_data():
    client.post("/api/v1/events/arrivals", json=EVENT)
    assert set(client.get("/api/v1/display").json()) == {"state", "counter", "version"}


def test_bill_can_start_and_complete():
    visit = client.post("/api/v1/events/arrivals", json=EVENT).json()["visit_id"]
    assert client.post(f"/api/v1/billing/{visit}/start", headers=auth("staff")).status_code == 200
    assert client.post(f"/api/v1/billing/{visit}/complete", headers=auth("staff")).status_code == 200


def test_negative_quantity_rejected():
    assert client.post("/api/v1/events/arrivals", json={**EVENT, "estimated_quantity": -1}).status_code == 422


def test_staff_data_needs_login():
    assert client.get("/api/v1/counters").status_code == 401


def test_only_admin_can_close_a_counter():
    url, body = "/api/v1/counters/counter-1/status", {"is_open": False}
    assert client.patch(url, json=body, headers=auth("staff")).status_code == 403
    assert client.patch(url, json=body, headers=auth("admin")).status_code == 200


def test_wrong_password_is_rejected():
    body = {"username": "admin", "password": "nope"}
    assert client.post("/api/v1/auth/login", json=body).status_code == 401
