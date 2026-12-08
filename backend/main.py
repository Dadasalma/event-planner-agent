from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI
from pydantic import BaseModel, Field
from ai.agent import run_event_planner_agent

app = FastAPI(
    title="Event Planner AI Agent API",
    description="Intelligent assistant for event budget estimation and vendor recommendation",
    version="0.1.0",
)


class EventPlanRequest(BaseModel):
    event_type: str = Field(..., example="Tech Summit")
    city: str = Field(..., example="Haifa")
    guest_capacity: int = Field(..., example=250)
    season: str = Field(default="Spring", example="Fall")
    client_industry: str = Field(default="Technology", example="Retail")
    catering_style: str = Field(default="Buffet", example="Plated Fine Dining")
    av_complexity: int = Field(default=2, ge=1, le=5, example=3)
    max_budget_usd: float | None = Field(default=None, example=65000.0)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/plan")
def create_event_plan(payload: EventPlanRequest) -> dict:
    return run_event_planner_agent(payload.model_dump())

from ai.spatial_optimizer import compute_spatial_layout
from backend.vision_reality import VisionImagineRequest, build_vision_reality


@app.post("/vision/imagine")
def vision_imagine(payload: VisionImagineRequest) -> dict:
    plan_payload = {
        "event_type": payload.event_type,
        "city": payload.city,
        "guest_capacity": payload.guest_capacity,
        "season": payload.season,
        "client_industry": payload.client_industry,
        "catering_style": payload.catering_style,
        "av_complexity": payload.av_complexity,
        "max_budget_usd": payload.max_budget_usd,
    }
    plan_result = run_event_planner_agent(plan_payload)
    spatial_layout = compute_spatial_layout(
        guest_capacity=payload.guest_capacity,
        catering_style=payload.catering_style,
        av_complexity=payload.av_complexity,
        city=payload.city,
        event_type=payload.event_type,
    )
    if plan_result.get("status") == "completed":
        plan_result["spatial_layout"] = spatial_layout
        breakdown = (plan_result.get("budget_analysis") or {}).get("category_breakdown_usd")
        if isinstance(breakdown, dict):
            plan_result["effective_breakdown_usd"] = dict(breakdown)
    vision_result = build_vision_reality(plan_result, payload, spatial_layout=spatial_layout)
    return {
        "plan": plan_result,
        "vision": vision_result,
    }
app.mount("/static", StaticFiles(directory="frontend"), name="static")


@app.get("/")
def root():
    return FileResponse("frontend/index.html")
