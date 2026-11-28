"""
NariSafe Bangladesh — Safety Trend Analysis Scaffold (Python / Pandas / Scikit-learn)
-----------------------------------------------------------------------------------
Important Principle:
This module supports area-level trend indicator research using historical and
environmental features. It does NOT predict individual crimes or claim any
area is 100% safe or unsafe.
"""

from __future__ import annotations

import json
import sys
from typing import Dict, List


def compute_rule_score(feature_row: Dict[str, float]) -> Dict[str, object]:
    """
    Mirrors the transparent v1.0 rule-based baseline used by the Node.js API.
    """
    evidence_count = int(feature_row.get("evidence_sources_count", 0))
    if evidence_count < 3:
        return {
            "concern_category": "Insufficient Data",
            "rule_score": None,
            "evidence_quality": "low",
        }

    score = 35.0
    score += min(25.0, feature_row.get("district_reported_incidents", 0.0) / 6.0)
    score += min(18.0, feature_row.get("verified_incidents_count", 0.0) * 8.0)
    score += min(10.0, feature_row.get("news_signals_count", 0.0) * 4.0)
    score += feature_row.get("lighting_adjustment", 0.0)
    score += -10.0 if feature_row.get("nearby_emergency_count", 0.0) > 0 else 5.0
    avail = feature_row.get("network_availability_pct", -1.0)
    score += -8.0 if avail >= 95.0 else (-2.0 if avail >= 0.0 else 4.0)

    bounded = round(max(0.0, min(100.0, score)), 2)
    if bounded < 38:
        category = "Lower Reported Concern"
    elif bounded <= 60:
        category = "Moderate Reported Concern"
    else:
        category = "Higher Reported Concern"

    return {
        "concern_category": category,
        "rule_score": bounded,
        "evidence_quality": "medium" if evidence_count >= 5 else "low",
    }


def build_ml_feature_matrix(records: List[Dict[str, float]]):
    """
    Prepares standardized feature vectors for future Scikit-learn trend modeling
    once verified longitudinal datasets are connected.
    """
    try:
        import pandas as pd
        from sklearn.preprocessing import StandardScaler

        df = pd.DataFrame(records)
        feature_cols = [
            "district_reported_incidents",
            "verified_incidents_count",
            "news_signals_count",
            "lighting_adjustment",
            "nearby_emergency_count",
            "network_availability_pct",
        ]
        scaler = StandardScaler()
        scaled = scaler.fit_transform(df[feature_cols].fillna(0.0))
        return {"rows": len(df), "features": feature_cols, "scaled_shape": list(scaled.shape)}
    except ImportError:
        return {
            "rows": len(records),
            "note": "Install pandas and scikit-learn from analytics/requirements.txt to enable ML pipeline execution.",
        }


def run_self_test() -> None:
    low_evidence = compute_rule_score({"evidence_sources_count": 1})
    assert low_evidence["concern_category"] == "Insufficient Data"
    assert low_evidence["rule_score"] is None

    gulshan_demo = compute_rule_score({
        "evidence_sources_count": 5,
        "district_reported_incidents": 60,
        "verified_incidents_count": 0,
        "news_signals_count": 0,
        "lighting_adjustment": -14,
        "nearby_emergency_count": 2,
        "network_availability_pct": 99.1,
    })
    assert gulshan_demo["concern_category"] == "Lower Reported Concern"

    ml_info = build_ml_feature_matrix([
        {
            "district_reported_incidents": 60,
            "verified_incidents_count": 1,
            "news_signals_count": 1,
            "lighting_adjustment": -14,
            "nearby_emergency_count": 2,
            "network_availability_pct": 99.1,
        },
        {
            "district_reported_incidents": 120,
            "verified_incidents_count": 2,
            "news_signals_count": 2,
            "lighting_adjustment": 15,
            "nearby_emergency_count": 0,
            "network_availability_pct": 88.0,
        },
    ])
    print(json.dumps({"self_test": "passed", "sample": gulshan_demo, "ml_pipeline": ml_info}, indent=2))


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        run_self_test()
    else:
        print("Use --self-test to verify rule-based scoring and ML feature matrix preparation.")
