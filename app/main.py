from typing import Any, Dict
from fastapi import FastAPI
from app.vision_reality import VisionImagineRequest, build_vision_reality

app = FastAPI(title="AURA Event Planner API")


def run_event_plan(req: Any) -> Dict[str, Any]:
    return {
        "status": "completed",
        "event_summary": {
            "event_type": req.event_type,
            "city": req.city,
            "guest_capacity": req.guest_capacity,
            "season": req.season,
            "catering_style": req.catering_style,
            "av_complexity": req.av_complexity,
        },
        "budget_analysis": {"estimated_total_usd": 68400},
        "effective_breakdown_usd": {},
        "recommended_vendors": {},
        "what_if_scenarios": [],
        "ai_insights": {},
        "run_of_show": [],
        "vendor_rfp_drafts": [],
        "latency_seconds": 0.04,
        "tools_called": ["vision_reality"],
    }


@app.post("/vision/imagine")
def imagine_event_vision(req: VisionImagineRequest) -> Dict[str, Any]:
    plan_result = run_event_plan(req)
    return {
        "vision": build_vision_reality(plan_result, req),
        "plan": plan_result,
    }