from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_plan_valid_event():
    payload = {
        "event_type": "Tech Summit",
        "city": "Haifa",
        "guest_capacity": 250,
        "season": "Fall",
        "client_industry": "Technology",
        "catering_style": "Buffet",
        "av_complexity": 2,
    }
    response = client.post("/plan", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "completed"
    assert body["tools_called"] == ["estimate_budget", "search_vendors"]
    assert body["requires_human_validation"] is True
    assert body["budget_analysis"]["estimated_total_usd"] > 0


def test_plan_guardrail_unknown_city():
    payload = {
        "event_type": "Tech Summit",
        "city": "UnknownCity",
        "guest_capacity": 100,
    }
    response = client.post("/plan", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "abstained"
    assert body["tools_called"] == []


def test_plan_guardrail_unrealistic_budget():
    payload = {
        "event_type": "Tech Summit",
        "city": "Haifa",
        "guest_capacity": 250,
        "max_budget_usd": 100.0,
    }
    response = client.post("/plan", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "abstained"
    assert "estimate_budget" in body["tools_called"]
