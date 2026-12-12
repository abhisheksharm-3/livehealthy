# /// script
# requires-python = ">=3.11,<3.12"
# dependencies = ["scikit-learn==1.2.2", "numpy<2", "pandas<3", "joblib"]
# ///
"""Export the trained forest and survey data for the static site.

Run from the repo root with `uv run model/export.py`. Writes:
  src/lib/model/forest.json  every tree as flat arrays, plus the scaler
  src/data/survey.json       height, weight and category rank of each survey row, for the charts
  model/parity.json          inputs and sklearn's answers, which the parity test replays in TypeScript
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from joblib import load

ROOT = Path(__file__).resolve().parent.parent
MODEL = ROOT / "model"

LABEL_CODES = {
    "Normal_Weight": 2, "Overweight_Level_I": 3, "Overweight_Level_II": 4, "Obesity_Type_I": 5,
    "Insufficient_Weight": 6, "Obesity_Type_II": 7, "Obesity_Type_III": 8,
}
ANSWER_CODES = {
    "Gender": {"Female": 2, "Male": 3},
    "family_history_with_overweight": {"no": 2, "yes": 3},
    "FAVC": {"no": 2, "yes": 3},
    "SMOKE": {"no": 2, "yes": 3},
    "SCC": {"no": 2, "yes": 3},
    "CAEC": {"no": 2, "Sometimes": 3, "Frequently": 4, "Always": 5},
    "CALC": {"no": 2, "Sometimes": 3, "Frequently": 4, "Always": 5},
    "MTRANS": {"Automobile": 2, "Motorbike": 3, "Bike": 4, "Public_Transportation": 5, "Walking": 6},
}
RANK_BY_CODE = {6: 0, 2: 1, 3: 2, 4: 3, 5: 4, 7: 5, 8: 6}
RANDOM_INPUTS = 400


def encoded_survey(features: list[str]) -> tuple[pd.DataFrame, np.ndarray]:
    """The survey with every answer coded the way the model was trained, columns in the scaler's order."""
    df = pd.read_csv(MODEL / "survey.csv")
    for column, codes in ANSWER_CODES.items():
        df[column] = df[column].map(codes)
    labels = df["NObeyesdad"].map(LABEL_CODES).to_numpy()
    return df[features].astype("float64"), labels


def export_tree(estimator) -> dict:
    """One tree as parallel arrays: feature (-1 at a leaf), threshold, right child, and the leaf's class index or probabilities.

    The left child is always the next node in sklearn's depth-first layout, so it is not stored; the assert guards that.
    """
    tree = estimator.tree_
    leaf_values = []
    for node in range(tree.node_count):
        if tree.children_left[node] != -1:
            leaf_values.append(-1)
            continue
        counts = tree.value[node][0]
        proba = counts / counts.sum()
        pure = int(np.argmax(proba)) if proba.max() == 1.0 else None
        leaf_values.append(pure if pure is not None else [float(p) for p in proba])
    internal = tree.children_left != -1
    assert all(tree.children_left[n] == n + 1 for n in np.flatnonzero(internal)), "left child is not the next node"
    return {
        "f": [int(f) if leaf else -1 for f, leaf in zip(tree.feature, internal)],
        "t": [float(t) if leaf else 0 for t, leaf in zip(tree.threshold, internal)],
        "r": tree.children_right.tolist(),
        "v": leaf_values,
    }


def random_inputs(survey: pd.DataFrame, count: int) -> np.ndarray:
    """Inputs drawn uniformly inside each feature's observed range, to test the forest off the training rows."""
    rng = np.random.default_rng(7)
    low, high = survey.min().to_numpy(), survey.max().to_numpy()
    return rng.uniform(low, high, size=(count, len(low)))


def main() -> None:
    forest, scaler = load(MODEL / "forest.joblib"), load(MODEL / "scaler.joblib")
    features = list(scaler.feature_names_in_)
    survey, labels = encoded_survey(features)

    forest_json = {
        "features": features,
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "classes": [int(c) for c in forest.classes_],
        "trees": [export_tree(e) for e in forest.estimators_],
    }
    (ROOT / "src/lib/model").mkdir(parents=True, exist_ok=True)
    (ROOT / "src/lib/model/forest.json").write_text(json.dumps(forest_json, separators=(",", ":")))

    points = [[round(h * 100), round(w), RANK_BY_CODE[int(c)]] for h, w, c in zip(survey["Height"], survey["Weight"], labels)]
    (ROOT / "src/data").mkdir(parents=True, exist_ok=True)
    (ROOT / "src/data/survey.json").write_text(json.dumps(points, separators=(",", ":")))

    inputs = np.vstack([survey.to_numpy(), random_inputs(survey, RANDOM_INPUTS)])
    expected = forest.predict(scaler.transform(pd.DataFrame(inputs, columns=features)))
    parity = {"features": features, "inputs": inputs.tolist(), "expected": [int(c) for c in expected]}
    (MODEL / "parity.json").write_text(json.dumps(parity, separators=(",", ":")))

    print(f"{len(forest.estimators_)} trees, {sum(e.tree_.node_count for e in forest.estimators_)} nodes, {len(inputs)} parity rows")


if __name__ == "__main__":
    main()
