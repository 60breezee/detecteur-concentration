from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

VALID = {
    "startedAt": "2026-12-05T10:00:00.000Z",
    "endedAt": "2026-12-05T10:25:00.000Z",
    "durationSec": 1500,
    "averageScore": 78.4,
    "minScore": 12,
    "maxScore": 100,
    "focusedRatio": 0.81,
    "blinkCount": 300,
    "averageBlinkRate": 12,
    "yawnCount": 1,
    "distractionCount": 4,
    "faceAbsentSec": 30,
    "lookingAwaySec": 60,
    "eyesClosedSec": 2,
    "timeline": [{"t": 0, "score": 100}, {"t": 5, "score": 90}],
}


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["version"]


def test_create_session_ok():
    r = client.post("/api/sessions", json=VALID)
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["stored"] is False
    assert body["summary"]["averageScore"] == 78.4
    assert "receivedAt" in body
    assert body["feedback"]


def test_create_session_rejects_bad_score():
    r = client.post("/api/sessions", json={**VALID, "averageScore": 150})
    assert r.status_code == 422


def test_create_session_rejects_inverted_dates():
    r = client.post(
        "/api/sessions",
        json={**VALID, "endedAt": "2026-12-05T09:00:00.000Z"},
    )
    assert r.status_code == 422


def test_create_session_rejects_missing_field():
    data = dict(VALID)
    del data["durationSec"]
    r = client.post("/api/sessions", json=data)
    assert r.status_code == 422
