from __future__ import annotations

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class VisionImagineRequest(BaseModel):
    prompt: Optional[str] = None
    event_type: str = "Corporate Gala"
    city: str = "Haifa"
    guest_capacity: int = Field(default=220, ge=1)
    season: str = "Winter"
    client_industry: str = "Healthcare"
    catering_style: str = "Plated Fine Dining"
    av_complexity: int = Field(default=3, ge=1, le=5)
    max_budget_usd: Optional[float] = None


SEASON_LIGHTING = {
    "Spring": {
        "light_mood": "Crisp coastal daylight softening into warm golden-hour amber",
        "palette_notes": "Sunlit limestone, botanical sage, warm linen, and soft brass",
        "kelvin": "4200K -> 3000K",
    },
    "Summer": {
        "light_mood": "High-clarity Mediterranean twilight with architectural uplighting",
        "palette_notes": "Terracotta stone, deep cobalt dusk, warm sand, and crisp white",
        "kelvin": "5000K -> 2700K",
    },
    "Fall": {
        "light_mood": "Directional gallery spotlights cutting through warm amber shadow",
        "palette_notes": "Burnished copper, smoked oak, slate charcoal, and raw parchment",
        "kelvin": "3400K -> 2500K",
    },
    "Winter": {
        "light_mood": "Dramatic chiaroscuro candlelight paired with sculpted architectural beams",
        "palette_notes": "Obsidian shadow, molten gold, bone ivory, and deep crimson",
        "kelvin": "2700K -> 2200K",
    },
}

CATERING_STAGING = {
    "Plated Fine Dining": {
        "floor_geometry": "banquet_rounds",
        "table_note": "Seated linen-draped rounds with synchronized course service and architectural centerpieces",
        "hospitality_pace": "Choreographed multi-course dining with sommelier and table-side pacing",
    },
    "Cocktail Reception": {
        "floor_geometry": "cocktail_islands",
        "table_note": "Sculptural high-top conversation islands and floating culinary pass stations",
        "hospitality_pace": "Fluid standing social flow with curated small-plate circuits",
    },
    "Buffet": {
        "floor_geometry": "mixed_lounge",
        "table_note": "Long architectural culinary gallery tables flanked by communal banquet seating",
        "hospitality_pace": "Abundant self-paced service designed for rapid guest circulation",
    },
    "Food Stations": {
        "floor_geometry": "bazaar_zones",
        "table_note": "Four distinct chef-manned tasting pavilions anchored around a central lounge",
        "hospitality_pace": "Interactive chef-to-guest culinary discovery across themed zones",
    },
}

WORLD_GALLERY = {
    "Wedding Reception": {
        "hero": "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=85",
        "table": "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=900&q=80",
        "light": "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=80",
        "title_prefix": "Botanical & Candlelit Wedding Architecture",
    },
    "Corporate Gala": {
        "hero": "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=85",
        "table": "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80",
        "light": "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80",
        "title_prefix": "Black-Tie Ceremonial Gala Production",
    },
    "Tech Summit": {
        "hero": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=85",
        "table": "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=900&q=80",
        "light": "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=80",
        "title_prefix": "Architectural Keynote & Dialogue Auditorium",
    },
    "Trade Show": {
        "hero": "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1400&q=85",
        "table": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
        "light": "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=80",
        "title_prefix": "Multi-Zone Pavilion & Stage Experience",
    },
    "Product Launch": {
        "hero": "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1400&q=85",
        "table": "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=80",
        "light": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80",
        "title_prefix": "Sensory Reveal & Experiential Salon",
    },
    "Networking Mixer": {
        "hero": "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1400&q=85",
        "table": "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=900&q=80",
        "light": "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=900&q=80",
        "title_prefix": "Intimate Gallery Lounge & Conversation Islands",
    },
}


def build_vision_reality(
    plan_result: Dict[str, Any],
    req: VisionImagineRequest,
    spatial_layout: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    if plan_result.get("status") != "completed":
        return {
            "status": plan_result.get("status", "abstained"),
            "reason": plan_result.get("reason", "Guardrail triggered."),
        }

    vendors = plan_result.get("recommended_vendors", {})
    venue_v = (vendors.get("Venue") or [{}])[0]
    catering_v = (vendors.get("Catering") or [{}])[0]
    av_v = (vendors.get("AV_Technology") or [{}])[0]
    photo_v = (vendors.get("Photography_Video") or [{}])[0]

    season_cfg = SEASON_LIGHTING.get(req.season, SEASON_LIGHTING["Winter"])
    cat_cfg = CATERING_STAGING.get(req.catering_style, CATERING_STAGING["Plated Fine Dining"])
    gallery = WORLD_GALLERY.get(req.event_type, WORLD_GALLERY["Corporate Gala"])

    scale_word = (
        "an intimate" if req.guest_capacity < 150
        else "a mid-scale" if req.guest_capacity < 500
        else "a grand-scale" if req.guest_capacity < 1800
        else "an arena-scale"
    )

    venue_name = venue_v.get("vendor_name", f"{req.city} Architectural Hall")
    catering_name = catering_v.get("vendor_name", "Regional Culinary Partner")
    av_name = av_v.get("vendor_name", "Stage & Lighting Partner")
    photo_name = photo_v.get("vendor_name", "Editorial Film Studio")

    table_note_suffix = ""
    if spatial_layout:
        table_note_suffix = (
            f" ({spatial_layout.get('table_count')} illustrative tables · "
            f"~{spatial_layout.get('zones_sqm', {}).get('estimated_total_hall')} m²)"
        )

    scene_title = f"{gallery['title_prefix']} in {req.city}"
    director_narrative = (
        f"Imagine {scale_word} {req.guest_capacity:,}-guest {req.event_type.lower()} unfolding in {req.city} during {req.season}. "
        f"Guests arrive into {venue_name}, anchored by {cat_cfg['table_note'].lower()}{table_note_suffix} curated by {catering_name}. "
        f"Overhead, {av_name} shapes the room with {season_cfg['light_mood'].lower()} (Tier {req.av_complexity} production rig), "
        f"while {photo_name} captures the atmosphere in documentary stillness."
    )

    spatial_zones: List[Dict[str, str]] = [
        {
            "zone": "01 · ARRIVAL & ARCHITECTURE",
            "partner": venue_name,
            "reality": f"Configured for {req.guest_capacity:,} guests in {req.city} with clear sightlines and acoustic warmth.",
        },
        {
            "zone": "02 · TABLE & HOSPITALITY",
            "partner": catering_name,
            "reality": f"{req.catering_style}: {cat_cfg['hospitality_pace']}.",
        },
        {
            "zone": "03 · LIGHT & STAGE MOMENT",
            "partner": av_name,
            "reality": f"Tier {req.av_complexity} rig · {season_cfg['light_mood']} ({season_cfg['kelvin']}).",
        },
    ]

    return {
        "status": "completed",
        "scene_title": scene_title,
        "director_narrative": director_narrative,
        "palette_notes": season_cfg["palette_notes"],
        "light_mood": season_cfg["light_mood"],
        "kelvin": season_cfg["kelvin"],
        "floor_geometry": cat_cfg["floor_geometry"],
        "spatial_layout": spatial_layout,
        "spatial_zones": spatial_zones,
        "mood_frames": [
            {"label": "THE SPACE", "url": gallery["hero"], "caption": f"{venue_name} · {req.city}"},
            {"label": "THE TABLE", "url": gallery["table"], "caption": f"{req.catering_style} · {catering_name}"},
            {"label": "THE LIGHT", "url": gallery["light"], "caption": f"Tier {req.av_complexity} · {req.season} Atmosphere"},
        ],
        "prompt_echo": req.prompt or f"{req.event_type} in {req.city} for {req.guest_capacity} guests ({req.season})",
    }