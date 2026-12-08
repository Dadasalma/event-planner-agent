from __future__ import annotations

import math
from typing import Any


def compute_spatial_layout(
    guest_capacity: int,
    catering_style: str = "Plated Fine Dining",
    av_complexity: int = 3,
    city: str = "Haifa",
    event_type: str = "Corporate Gala",
) -> dict[str, Any]:
    """Compute a deterministic, illustrative spatial layout from validated event parameters."""
    guests = max(1, int(guest_capacity))
    av_tier = max(1, min(5, int(av_complexity)))
    style = (catering_style or "Plated Fine Dining").strip()

    if style == "Plated Fine Dining":
        seats_per_table = 10
        table_count = math.ceil(guests / seats_per_table)
        layout_mode = "round_tables"
        sqm_per_guest = 1.35
    elif style == "Cocktail Reception":
        seats_per_table = 8
        table_count = max(4, math.ceil(guests / 25))
        layout_mode = "cocktail_islands"
        sqm_per_guest = 0.95
    elif style == "Food Stations":
        seats_per_table = 8
        table_count = max(6, math.ceil(guests / 18))
        layout_mode = "food_stations"
        sqm_per_guest = 1.45
    else:
        seats_per_table = 10
        table_count = math.ceil(guests / seats_per_table)
        layout_mode = "banquet_tables"
        sqm_per_guest = 1.25

    stage_width_m = round(8.0 + av_tier * 3.0 + min(12.0, guests / 150.0), 1)
    stage_depth_m = round(4.5 + av_tier * 1.2, 1)
    stage_area_sqm = round(stage_width_m * stage_depth_m, 1)

    has_dance_floor = event_type in {"Wedding Reception", "Corporate Gala", "Product Launch", "Networking Mixer"}
    dance_floor_sqm = round(min(180.0, max(24.0, guests * 0.14)), 1) if has_dance_floor else 0.0
    catering_zone_sqm = round(max(30.0, guests * 0.22), 1)
    seating_area_sqm = round(guests * sqm_per_guest, 1)
    total_estimated_hall_sqm = round(seating_area_sqm + stage_area_sqm + dance_floor_sqm + catering_zone_sqm, 1)

    return {
        "is_illustrative_simulation": True,
        "disclaimer": (
            "Illustrative spatial layout derived from capacity and production rules—not a verified "
            "architectural floorplan or confirmed venue blueprint."
        ),
        "city_context": city,
        "layout_mode": layout_mode,
        "seats_per_table": seats_per_table,
        "table_count": table_count,
        "guest_capacity": guests,
        "stage": {
            "enabled": True,
            "av_tier": av_tier,
            "width_m": stage_width_m,
            "depth_m": stage_depth_m,
            "area_sqm": stage_area_sqm,
        },
        "zones_sqm": {
            "seating": seating_area_sqm,
            "stage": stage_area_sqm,
            "dance_floor": dance_floor_sqm,
            "catering_and_circulation": catering_zone_sqm,
            "estimated_total_hall": total_estimated_hall_sqm,
        },
    }