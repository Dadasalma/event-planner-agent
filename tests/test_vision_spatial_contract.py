from pathlib import Path
from fastapi.testclient import TestClient
from ai.spatial_optimizer import compute_spatial_layout
from backend.main import app

client = TestClient(app)


def test_step2_scenario_a_corporate_gala_haifa_1000():
    payload = {
        "event_type": "Corporate Gala",
        "city": "Haifa",
        "guest_capacity": 1000,
        "season": "Summer",
        "client_industry": "Healthcare",
        "catering_style": "Plated Fine Dining",
        "av_complexity": 3,
    }
    res = client.post("/vision/imagine", json=payload)
    assert res.status_code == 200
    body = res.json()

    plan = body["plan"]
    vision = body["vision"]
    assert plan["status"] == "completed"
    assert vision["status"] == "completed"

    expected_spatial = compute_spatial_layout(
        guest_capacity=1000,
        catering_style="Plated Fine Dining",
        av_complexity=3,
        city="Haifa",
        event_type="Corporate Gala",
    )
    assert plan["spatial_layout"] == expected_spatial
    assert vision["spatial_layout"] == expected_spatial
    assert expected_spatial["is_illustrative_simulation"] is True
    assert expected_spatial["table_count"] == 100
    assert expected_spatial["seats_per_table"] == 10
    assert expected_spatial["guest_capacity"] == 1000
    assert expected_spatial["zones_sqm"]["estimated_total_hall"] == 1902.0

    est_total = plan["budget_analysis"]["estimated_total_usd"]
    assert est_total > 0
    breakdown = plan["effective_breakdown_usd"]
    assert len(breakdown) == 7
    assert abs(sum(breakdown.values()) - est_total) < 1.0
    assert isinstance(plan["recommended_vendors"], dict)


def test_step3_scenario_b_what_if_1500_guests():
    base_payload = {
        "event_type": "Corporate Gala",
        "city": "Haifa",
        "guest_capacity": 1000,
        "season": "Summer",
        "client_industry": "Healthcare",
        "catering_style": "Plated Fine Dining",
        "av_complexity": 3,
    }
    res_a = client.post("/vision/imagine", json=base_payload).json()
    res_b = client.post("/vision/imagine", json={**base_payload, "guest_capacity": 1500}).json()

    plan_a, plan_b = res_a["plan"], res_b["plan"]
    spatial_a, spatial_b = plan_a["spatial_layout"], plan_b["spatial_layout"]

    assert spatial_b["table_count"] == 150
    assert spatial_b["guest_capacity"] == 1500
    assert spatial_b["zones_sqm"]["estimated_total_hall"] > spatial_a["zones_sqm"]["estimated_total_hall"]
    assert plan_b["budget_analysis"]["estimated_total_usd"] != plan_a["budget_analysis"]["estimated_total_usd"]


def test_step4_guardrails_escalation_and_abstention():
    bad_city = client.post(
        "/vision/imagine",
        json={"event_type": "Corporate Gala", "city": "Casablanca", "guest_capacity": 1000},
    ).json()
    assert bad_city["plan"]["status"] == "abstained"
    assert bad_city["plan"]["requires_human_validation"] is True

    over_cap = client.post(
        "/vision/imagine",
        json={"event_type": "Corporate Gala", "city": "Haifa", "guest_capacity": 8500},
    ).json()
    assert over_cap["plan"]["status"] == "escalated"
    assert over_cap["plan"]["requires_human_validation"] is True


def test_step5_frontend_backend_single_source_consistency():
    app_js = Path("frontend/app.js").read_text(encoding="utf-8")
    index_html = Path("frontend/index.html").read_text(encoding="utf-8")
    assert "state.visionData.spatial_layout" in app_js
    assert "layout.table_count" in app_js
    assert 'city: "Haifa", guests: 1000' in app_js
    assert 'value="1000"' in index_html