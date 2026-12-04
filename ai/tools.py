import json
from pathlib import Path
from typing import Any
import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

DATA_DIR = Path("data/raw")
MODEL_PATH = Path("ai/budget_model.joblib")

FEATURE_COLS = [
    "event_type",
    "client_industry",
    "city",
    "season",
    "guest_capacity",
    "catering_style",
    "av_complexity",
]
TARGET_COL = "actual_spend_usd"

_events_df: pd.DataFrame | None = None
_vendors_df: pd.DataFrame | None = None
_budget_model: Pipeline | None = None


def get_dataframes() -> tuple[pd.DataFrame, pd.DataFrame]:
    """Load and cache events and vendors DataFrames with parsed JSON lists."""
    global _events_df, _vendors_df
    if _events_df is None:
        _events_df = pd.read_csv(DATA_DIR / "dataset_a_events.csv")
    if _vendors_df is None:
        df_v = pd.read_csv(DATA_DIR / "dataset_b_vendors.csv")
        for col in ["coverage_cities", "seasonal_availability", "specializations"]:
            df_v[col] = df_v[col].apply(json.loads)
        _vendors_df = df_v
    return _events_df, _vendors_df


def get_budget_model() -> Pipeline:
    """Train (or load cached) Random Forest regressor without post-event leakage."""
    global _budget_model
    if _budget_model is not None:
        return _budget_model

    if MODEL_PATH.exists():
        _budget_model = joblib.load(MODEL_PATH)
        return _budget_model

    df_events, _ = get_dataframes()
    X = df_events[FEATURE_COLS]
    y = df_events[TARGET_COL]

    cat_cols = ["event_type", "client_industry", "city", "season", "catering_style"]
    num_cols = ["guest_capacity", "av_complexity"]

    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
            ("num", "passthrough", num_cols),
        ]
    )

    pipeline = Pipeline(
        steps=[
            ("prep", preprocessor),
            ("rf", RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)),
        ]
    )
    pipeline.fit(X, y)
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, MODEL_PATH)
    _budget_model = pipeline
    return _budget_model


def estimate_budget(
    event_type: str,
    city: str,
    guest_capacity: int,
    season: str = "Spring",
    client_industry: str = "Technology",
    catering_style: str = "Buffet",
    av_complexity: int = 2,
) -> dict[str, Any]:
    """Tool 1: Predict total event spend and allocate budget across the 7 vendor categories."""
    model = get_budget_model()
    _, df_vendors = get_dataframes()

    input_row = pd.DataFrame(
        [
            {
                "event_type": event_type,
                "client_industry": client_industry,
                "city": city,
                "season": season,
                "guest_capacity": guest_capacity,
                "catering_style": catering_style,
                "av_complexity": av_complexity,
            }
        ]
    )

    predicted_total = round(float(model.predict(input_row)[0]), 2)

    categories = sorted(df_vendors["category"].unique().tolist())
    # Realistic proportional allocation across the 7 categories in dataset_b
    default_weights = {
        "Venue": 0.32,
        "Catering": 0.28,
        "Audio Visual": 0.14,
        "Entertainment": 0.10,
        "Decor & Floral": 0.07,
        "Photography & Video": 0.05,
        "Staffing & Security": 0.04,
    }
    weights = {cat: default_weights.get(cat, round(1.0 / len(categories), 3)) for cat in categories}
    weight_sum = sum(weights.values())
    breakdown = {
        cat: round(predicted_total * (w / weight_sum), 2) for cat, w in weights.items()
    }

    return {
        "estimated_total_usd": predicted_total,
        "category_breakdown_usd": breakdown,
        "features_used": input_row.iloc[0].to_dict(),
    }


def search_vendors(
    city: str,
    guest_capacity: int,
    category_budgets: dict[str, float],
    season: str = "Spring",
    top_k: int = 1,
) -> dict[str, list[dict[str, Any]]]:
    """Tool 2: Filter and rank real vendors per category by city, capacity, season, and budget."""
    _, df_vendors = get_dataframes()

    # Filter by city coverage, guest capacity bounds, and seasonal availability
    mask = (
        df_vendors["coverage_cities"].apply(lambda cities: city in cities)
        & (df_vendors["guest_capacity_min"] <= guest_capacity)
        & (df_vendors["guest_capacity_max"] >= guest_capacity)
        & df_vendors["seasonal_availability"].apply(lambda seasons: season in seasons)
    )
    eligible = df_vendors[mask].copy()

    recommendations: dict[str, list[dict[str, Any]]] = {}

    for category, allocated_budget in category_budgets.items():
        cat_pool = eligible[
            (eligible["category"] == category)
            & (eligible["day_rate_min_usd"] <= allocated_budget)
        ].copy()

        if cat_pool.empty:
            recommendations[category] = []
            continue

        # Composite score combining avg_rating (0-5) and sla_compliance_rate (0-1)
        cat_pool["score"] = (cat_pool["avg_rating"] / 5.0) * 0.7 + cat_pool["sla_compliance_rate"] * 0.3
        top_matches = cat_pool.sort_values(by="score", ascending=False).head(top_k)

        recommendations[category] = [
            {
                "vendor_id": row["vendor_id"],
                "vendor_name": row["vendor_name"],
                "subcategory": row["subcategory"],
                "day_rate_range_usd": [int(row["day_rate_min_usd"]), int(row["day_rate_max_usd"])],
                "avg_rating": float(row["avg_rating"]),
                "sla_compliance_rate": float(row["sla_compliance_rate"]),
                "score": round(float(row["score"]), 3),
            }
            for _, row in top_matches.iterrows()
        ]

    return recommendations


if __name__ == "__main__":
    budget_res = estimate_budget(event_type="Tech Summit", city="Haifa", guest_capacity=250, season="Fall")
    print("Budget Estimate:", json.dumps(budget_res, indent=2))
    vendors_res = search_vendors(
        city="Haifa",
        guest_capacity=250,
        category_budgets=budget_res["category_breakdown_usd"],
        season="Fall",
    )
    print("Top Vendors:", json.dumps(vendors_res, indent=2))
