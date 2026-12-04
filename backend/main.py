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
