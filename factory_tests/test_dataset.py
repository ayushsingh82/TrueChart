import numpy as np
import pandas as pd
import pytest

from factory.config import FX_TO_INR, LOCAL_TZ, MONTHS, REGIONS
from factory.dataset.generate import generate_dataset
from factory.dataset.truth import (
    monthly_revenue_by_region,
    monthly_revenue_by_region_sql,
    orders_by_region,
)


@pytest.fixture(scope="module")
def bundle():
    return generate_dataset(42)


def test_same_seed_gives_identical_data(bundle):
    again = generate_dataset(42)
    assert again.sha256 == bundle.sha256
    pd.testing.assert_frame_equal(again.df, bundle.df)


def test_different_seed_gives_different_data(bundle):
    assert generate_dataset(43).sha256 != bundle.sha256


def test_shape_and_ids(bundle):
    df = bundle.df
    assert len(df) == 4000
    assert df["order_id"].is_monotonic_increasing
    assert df["order_id"].is_unique
    assert str(df["ts_utc"].dt.tz) == "UTC"


def test_all_orders_fall_inside_the_local_window(bundle):
    local = bundle.df["ts_utc"].dt.tz_convert(LOCAL_TZ).dt.strftime("%Y-%m")
    assert set(local) <= set(MONTHS)


def test_planted_awkward_cases_exist(bundle):
    df = bundle.df
    # unequal group sizes
    sizes = df.groupby("region").size()
    assert sizes.max() > 1.5 * sizes.min()
    # both currencies, cancelled orders, partial refunds, missing refunds
    assert set(df["currency"]) == set(FX_TO_INR)
    assert (df["status"] == "cancelled").any()
    assert (df["refund_amount"] > 0).any()
    assert df["refund_amount"].isna().any()
    # orders whose UTC month differs from the local month (the timezone trap needs these)
    utc_month = df["ts_utc"].dt.strftime("%Y-%m")
    local_month = df["ts_utc"].dt.tz_convert(LOCAL_TZ).dt.strftime("%Y-%m")
    assert (utc_month != local_month).sum() >= 10


def test_every_region_and_month_has_revenue(bundle):
    monthly = monthly_revenue_by_region(bundle.df)
    assert list(monthly.index) == MONTHS
    assert list(monthly.columns) == REGIONS
    assert (monthly.to_numpy() > 0).all()


def test_pandas_truth_matches_sql_truth(bundle):
    """Two independent implementations must agree, otherwise the 'truth' is not trustworthy."""
    a = monthly_revenue_by_region(bundle.df)
    b = monthly_revenue_by_region_sql(bundle.df)
    np.testing.assert_allclose(a.to_numpy(), b.to_numpy(), rtol=1e-9)


def test_order_counts_exclude_cancelled(bundle):
    counts = orders_by_region(bundle.df)
    assert counts.sum() == (bundle.df["status"] == "completed").sum()
