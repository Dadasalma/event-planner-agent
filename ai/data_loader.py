import json
from pathlib import Path
import pandas as pd
from huggingface_hub import hf_hub_download

REPO_ID = "eliel2003/events"
REVISION = "9aeb3f0"
FILES = ["dataset_a_events.csv", "dataset_b_vendors.csv"]
RAW_DIR = Path("data/raw")


def download_datasets(force: bool = False) -> dict[str, Path]:
    """Download CSV files from Hugging Face and cache them in data/raw/."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    local_paths = {}

    for filename in FILES:
        dest_path = RAW_DIR / filename
        if dest_path.exists() and not force:
            print(f"[CACHE] {filename} already exists at {dest_path}")
        else:
            print(f"[DOWNLOAD] Fetching {filename} from {REPO_ID}@{REVISION}...")
            cached_file = hf_hub_download(
                repo_id=REPO_ID,
                filename=filename,
                repo_type="dataset",
                revision=REVISION,
            )
            df_tmp = pd.read_csv(cached_file)
            df_tmp.to_csv(dest_path, index=False)
            print(f"[SAVED] {dest_path} ({len(df_tmp)} rows)")
        local_paths[filename] = dest_path

    return local_paths


def detect_json_columns(df: pd.DataFrame) -> list[str]:
    """Identify object columns that contain JSON objects or arrays."""
    json_cols = []
    for col in df.select_dtypes(include=["object", "string"]).columns:
        sample = df[col].dropna().astype(str).head(5)
        if any(s.strip().startswith(("{", "[")) for s in sample):
            try:
                json.loads(sample.iloc[0])
                json_cols.append(col)
            except (json.JSONDecodeError, IndexError):
                pass
    return json_cols


def inspect_dataframe(name: str, df: pd.DataFrame) -> None:
    """Print schema, missing values, duplicates, and sample records."""
    print("\n" + "=" * 65)
    print(f"AUDIT REPORT: {name}")
    print("=" * 65)
    print(f"Shape: {df.shape[0]} rows x {df.shape[1]} columns")
    print(f"Exact duplicate rows: {df.duplicated().sum()}")

    json_cols = detect_json_columns(df)
    print(f"Detected JSON columns: {json_cols if json_cols else 'None'}")

    print("\n--- Columns, Types & Missing Values ---")
    summary = pd.DataFrame(
        {
            "dtype": df.dtypes.astype(str),
            "non_null": df.notnull().sum(),
            "null_count": df.isnull().sum(),
            "null_pct": (df.isnull().mean() * 100).round(2),
            "unique_vals": df.nunique(dropna=True),
        }
    )
    print(summary.to_string())

    print("\n--- First 2 Rows (Preview) ---")
    print(df.head(2).T.to_string())


def main() -> None:
    paths = download_datasets(force=False)
    df_events = pd.read_csv(paths["dataset_a_events.csv"])
    df_vendors = pd.read_csv(paths["dataset_b_vendors.csv"])

    inspect_dataframe("dataset_a_events.csv", df_events)
    inspect_dataframe("dataset_b_vendors.csv", df_vendors)


if __name__ == "__main__":
    main()
