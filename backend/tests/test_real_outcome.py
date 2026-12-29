"""The benchmark must not see the answer. These tests change the answers and check what moves."""

import pandas as pd
import pytest

from ml_pipeline import real_outcome as benchmark


@pytest.fixture(scope="module")
def parts():
    return benchmark.split(benchmark.load())


def test_the_test_days_come_after_the_training_days(parts):
    train, test = parts
    assert train["day"].max() < test["day"].min()
    assert len(train) > 3000 and len(test) > 500


def test_nothing_that_is_known_only_afterwards_is_a_feature():
    columns = set(benchmark.PLACES + benchmark.NUMBERS)
    assert not columns & {"violent", "primary_type", "description", "arrest", "domestic", "iucr", "fbi_code"}


def test_a_row_does_not_see_its_own_answer_or_later_ones():
    frame = benchmark.load()
    before, _ = benchmark.split(frame)
    day = sorted(frame["day"].unique())[4]
    changed = frame.assign(violent=frame["violent"].where(frame["day"] < day, 1 - frame["violent"]))
    after, _ = benchmark.split(changed)
    earlier = before["day"] <= day
    # The first day has no past and falls back to the mean of all training rows.
    first = before["day"] == before["day"].min()
    pd.testing.assert_series_equal(before.loc[earlier & ~first, "beat_rate"], after.loc[earlier & ~first, "beat_rate"])


def test_the_test_answers_change_no_feature():
    frame = benchmark.load()
    _, before = benchmark.split(frame)
    last = frame["day"].isin(before["day"].unique())
    _, after = benchmark.split(frame.assign(violent=frame["violent"].where(~last, 0)))
    columns = benchmark.PLACES + benchmark.NUMBERS
    pd.testing.assert_frame_equal(before[columns], after[columns])


def test_the_old_labels_are_a_formula_of_the_features():
    """The reason for this benchmark. If this ever fails, the README has to change."""
    rows = pd.read_csv(benchmark.ROOT / "data" / "processed" / "test.csv")
    score = (
        rows["crime_density_score"] / 100 * 0.25
        + rows["violent_crime_ratio"] * 0.25
        + rows["location_vulnerability_score"] * 0.20
        + (1 - rows["lighting_level"]) * 0.15
        + (rows["emergency_response_time_min"] / 15).clip(upper=1) * 0.15
    )
    guess = pd.cut(score, [-1, 0.32, 0.48, 0.65, 9], right=False, labels=["LOW", "MEDIUM", "HIGH", "CRITICAL"])
    assert (guess.astype(str) == rows["risk_category"]).mean() > 0.99
