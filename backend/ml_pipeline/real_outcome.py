"""
A benchmark with an outcome that really happened.

The risk categories in `preprocess.py` are calculated from the features, so a model that predicts
them only finds the formula again. This asks a question that the features do not answer by
themselves: was a reported incident violent? The model sees when and where it was, and what
happened in the same police beat on earlier days. It is trained on the first days and tested on
the last two.

    python -m ml_pipeline.real_outcome
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "chicago_crime_raw.json"
RESULT = ROOT / "artifacts" / "real_outcome.json"

# "WEAPONS VIOLATION" is left out: it is about having a weapon, not about hurting somebody.
VIOLENT = {"HOMICIDE", "ASSAULT", "BATTERY", "ROBBERY", "CRIMINAL SEXUAL ASSAULT", "KIDNAPPING"}
TEST_DAYS = 2
PLACES = ["location_description", "district"]
NUMBERS = ["hour_sin", "hour_cos", "is_weekend", "latitude", "longitude", "beat_rate", "beat_count"]


def load(path: Path = RAW) -> pd.DataFrame:
    """Only columns that are known before somebody reads the report. `domestic` and `arrest` are not."""
    raw = pd.DataFrame(json.loads(path.read_text(encoding="utf-8")))
    when = pd.to_datetime(raw["date"], errors="coerce")
    frame = pd.DataFrame(
        {
            "day": when.dt.normalize(),
            "hour": when.dt.hour,
            "is_weekend": (when.dt.dayofweek >= 5).astype(float),
            "latitude": pd.to_numeric(raw["latitude"], errors="coerce"),
            "longitude": pd.to_numeric(raw["longitude"], errors="coerce"),
            "location_description": raw["location_description"].fillna("UNKNOWN"),
            "district": raw["district"].fillna("UNKNOWN"),
            "beat": raw["beat"],
            "violent": raw["primary_type"].str.upper().isin(VIOLENT).astype(int),
        }
    ).dropna()
    frame["hour_sin"] = np.sin(2 * np.pi * frame["hour"] / 24)
    frame["hour_cos"] = np.cos(2 * np.pi * frame["hour"] / 24)
    return frame


def split(frame: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """By time, because a random split would let the model learn from the future."""
    days = sorted(frame["day"].unique())
    is_test = frame["day"].isin(days[-TEST_DAYS:])
    return add_history(frame[~is_test], frame[is_test])


def add_history(train: pd.DataFrame, test: pd.DataFrame, weight: float = 20) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    How often incidents in a beat were violent before. A training row sees only the days before its
    own, because its own answer would be in the number otherwise. Small beats are pulled to the mean.
    """

    def rates(rows: pd.DataFrame, past: pd.DataFrame) -> pd.DataFrame:
        overall = past["violent"].mean() if len(past) else train["violent"].mean()
        known = past.groupby("beat")["violent"].agg(["sum", "count"])
        counts = rows["beat"].map(known["count"]).fillna(0)
        sums = rows["beat"].map(known["sum"]).fillna(0)
        return rows.assign(beat_count=counts, beat_rate=(sums + weight * overall) / (counts + weight))

    parts = [rates(rows, train[train["day"] < day]) for day, rows in train.groupby("day")]
    return pd.concat(parts), rates(test, train)


def models() -> dict[str, Any]:
    def prepare() -> Any:
        return make_column_transformer(
            (OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=20, sparse_output=False), PLACES),
            (StandardScaler(), NUMBERS),
        )

    return {
        "Logistic regression": make_pipeline(prepare(), LogisticRegression(C=0.3, max_iter=2000)),
        "Gradient boosting": make_pipeline(
            prepare(), HistGradientBoostingClassifier(learning_rate=0.05, max_iter=150, max_leaf_nodes=8, random_state=0)
        ),
        "Neural network (64, 32)": make_pipeline(
            prepare(), MLPClassifier((64, 32), alpha=1.0, early_stopping=True, max_iter=300, random_state=0)
        ),
    }


def interval(truth: np.ndarray, chance: np.ndarray, repeats: int = 1000) -> list[float]:
    """The range that holds the AUC in 95 of 100 random draws of the test rows."""
    random = np.random.default_rng(0)
    scores = []
    for _ in range(repeats):
        rows = random.integers(0, len(truth), len(truth))
        if 0 < truth[rows].sum() < len(rows):
            scores.append(roc_auc_score(truth[rows], chance[rows]))
    return [round(float(value), 3) for value in np.percentile(scores, [2.5, 97.5])]


def run() -> dict[str, Any]:
    train, test = split(load())
    truth = test["violent"].to_numpy()
    guesses = {
        "Always the average": np.full(len(test), train["violent"].mean()),
        "Average of the kind of place": test["location_description"]
        .map(train.groupby("location_description")["violent"].mean())
        .fillna(train["violent"].mean())
        .to_numpy(),
    }
    columns = PLACES + NUMBERS
    for name, model in models().items():
        guesses[name] = model.fit(train[columns], train["violent"]).predict_proba(test[columns])[:, 1]

    return {
        "question": "Was a reported incident violent, given only when and where it was?",
        "train": {"rows": len(train), "days": [str(train["day"].min().date()), str(train["day"].max().date())]},
        "test": {"rows": len(test), "days": [str(test["day"].min().date()), str(test["day"].max().date())]},
        "violent_share_of_test": round(float(truth.mean()), 3),
        "models": {
            name: {
                "roc_auc": round(float(roc_auc_score(truth, chance)), 3),
                "roc_auc_95": interval(truth, chance),
                "average_precision": round(float(average_precision_score(truth, chance)), 3),
                "brier": round(float(brier_score_loss(truth, chance)), 3),
            }
            for name, chance in guesses.items()
        },
    }


if __name__ == "__main__":
    result = run()
    RESULT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
