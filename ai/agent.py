import time
from typing import Any
from ai.tools import estimate_budget, get_dataframes, search_vendors


def run_event_planner_agent(request: dict[str, Any]) -> dict[str, Any]:
    """Orchestrate guardrails, budget estimation tool, and vendor search tool."""
    start_time = time.perf_counter()
    tools_called: list[str] = []

    event_type = (request.get("event_type") or "").strip()
    city = (request.get("city") or "").strip()
    guest_capacity = request.get("guest_capacity")
    max_budget_usd = request.get("max_budget_usd")
    season = (request.get("season") or "Spring").strip()
    client_industry = (request.get("client_industry") or "Technology").strip()
    catering_style = (request.get("catering_style") or "Buffet").strip()
    av_complexity = int(request.get("av_complexity") or 2)

    # Guardrail 1: Missing or invalid core parameters -> Abstention / Clarification
    if not event_type or not city or guest_capacity is None or guest_capacity <= 0:
        return {
            "status": "abstained",
            "reason": "Missing or invalid required parameters (event_type, city, or positive guest_capacity).",
            "tools_called": tools_called,
            "requires_human_validation": True,
            "latency_seconds": round(time.perf_counter() - start_time, 4),
        }

    # Guardrail 2: Out-of-scope city check against covered dataset cities
    df_events, _ = get_dataframes()
    known_cities = set(df_events["city"].unique())
    if city not in known_cities:
        return {
            "status": "abstained",
            "reason": f"City '{city}' is outside the supported coverage area: {sorted(known_cities)}.",
            "tools_called": tools_called,
            "requires_human_validation": True,
            "latency_seconds": round(time.perf_counter() - start_time, 4),
        }

    # Guardrail 3: Unrealistic guest capacity
    if guest_capacity > 5000:
        return {
            "status": "escalated",
            "reason": f"Guest capacity ({guest_capacity}) exceeds standard automated threshold (5000); escalated to human planner.",
            "tools_called": tools_called,
            "requires_human_validation": True,
            "latency_seconds": round(time.perf_counter() - start_time, 4),
        }

    # Tool 1: Estimate Budget
    budget_result = estimate_budget(
        event_type=event_type,
        city=city,
        guest_capacity=guest_capacity,
        season=season,
        client_industry=client_industry,
        catering_style=catering_style,
        av_complexity=av_complexity,
    )
    tools_called.append("estimate_budget")

    # Determine effective budget (scale down category allocations if user provided a stricter cap)
    estimated_total = budget_result["estimated_total_usd"]
    effective_breakdown = budget_result["category_breakdown_usd"]
    budget_warning = None

    if max_budget_usd is not None:
        if max_budget_usd <= 0:
            return {
                "status": "abstained",
                "reason": "Provided max_budget_usd must be greater than 0.",
                "tools_called": tools_called,
                "requires_human_validation": True,
                "latency_seconds": round(time.perf_counter() - start_time, 4),
            }
        if max_budget_usd < estimated_total * 0.5:
            return {
                "status": "abstained",
                "reason": (
                    f"Provided budget (${max_budget_usd:,.2f}) is less than 50% of the estimated "
                    f"baseline cost (${estimated_total:,.2f}) for {guest_capacity} guests."
                ),
                "tools_called": tools_called,
                "requires_human_validation": True,
                "latency_seconds": round(time.perf_counter() - start_time, 4),
            }
        if max_budget_usd < estimated_total:
            ratio = max_budget_usd / estimated_total
            effective_breakdown = {k: round(v * ratio, 2) for k, v in effective_breakdown.items()}
            budget_warning = (
                f"User cap (${max_budget_usd:,.2f}) is below predicted spend (${estimated_total:,.2f}); "
                "vendor search constrained to capped allocations."
            )

    # Tool 2: Search Vendors
    vendor_recommendations = search_vendors(
        city=city,
        guest_capacity=guest_capacity,
        category_budgets=effective_breakdown,
        season=season,
        top_k=1,
    )
    tools_called.append("search_vendors")

    return {
        "status": "completed",
        "event_summary": {
            "event_type": event_type,
            "city": city,
            "season": season,
            "guest_capacity": guest_capacity,
        },
        "budget_analysis": budget_result,
        "budget_warning": budget_warning,
        "recommended_vendors": vendor_recommendations,
        "tools_called": tools_called,
        "requires_human_validation": True,
        "latency_seconds": round(time.perf_counter() - start_time, 4),
    }
