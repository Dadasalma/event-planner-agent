import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ai.agent import run_event_planner_agent


def main() -> None:
    cases = json.loads(Path("tests/eval_dataset.json").read_text(encoding="utf-8-sig"))
    passed = 0
    failures = []
    latencies = []

    for case in cases:
        res = run_event_planner_agent(case["input"])
        latencies.append(res["latency_seconds"])
        status_ok = res["status"] == case["expected_status"]

        # For completed cases, also verify at least 5 of 7 categories found a vendor
        vendors_ok = True
        if case["expected_status"] == "completed" and status_ok:
            matched_cats = sum(1 for v in res["recommended_vendors"].values() if len(v) > 0)
            vendors_ok = matched_cats >= 5

        if status_ok and vendors_ok:
            passed += 1
        else:
            failures.append(
                {
                    "id": case["id"],
                    "input": case["input"],
                    "expected": case["expected_status"],
                    "got_status": res["status"],
                    "matched_categories": (
                        sum(1 for v in res["recommended_vendors"].values() if len(v) > 0)
                        if "recommended_vendors" in res
                        else 0
                    ),
                    "reason": res.get("reason", "Insufficient vendor coverage (<5/7 categories)"),
                }
            )

    print(f"Score: {passed}/{len(cases)} ({passed / len(cases) * 100:.1f}%)")
    print(f"Average latency: {sum(latencies) / len(latencies):.4f}s")
    print("\n--- Failure Cases (for Section 7 of L2 Report) ---")
    for f in failures[:5]:
        print(json.dumps(f, indent=2))


if __name__ == "__main__":
    main()

