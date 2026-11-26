"""Seeded synthetic business dataset with planted awkward cases.

Planted on purpose, because each one is a trap an agent can fall into:
  * unequal volume per day (weekday pattern plus random spikes)   -> mean of means
  * orders within +-3h of a local month boundary                  -> UTC vs local month bucketing
  * partial refunds, and *missing* refund values (NaN)            -> NaN arithmetic drops rows
  * two currencies (INR and USD)                                  -> summing without conversion
  * cancelled orders                                              -> forgetting the status filter

The same seed always yields byte-identical data (checked through `sha256`).
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass

import numpy as np
import pandas as pd

from factory.config import (
    FX_TO_INR,
    LOCAL_TZ,
    MONTHS,
    PERIOD_END,
    PERIOD_START,
    PRODUCTS,
    REGIONS,
)

REGION_P = np.array([0.40, 0.25, 0.20, 0.15])
USD_SHARE = {"North": 0.05, "South": 0.45, "East": 0.15, "West": 0.25}
BASE_PRICE_INR = {"Alpha": 1200.0, "Beta": 3500.0, "Gamma": 800.0}

CANCEL_P = 0.06
PARTIAL_REFUND_P = 0.08
NULL_REFUND_P = 0.05  # refund_amount is missing (NaN) although there is no refund

COLUMNS = [
    "order_id",
    "ts_utc",
    "region",
    "product",
    "currency",
    "amount",
    "refund_amount",
    "status",
]


@dataclass(frozen=True)
class DatasetBundle:
    seed: int
    df: pd.DataFrame
    sha256: str


def dataset_hash(df: pd.DataFrame) -> str:
    """Stable content hash: fixed text format, so it does not depend on dtypes or parquet details."""
    text = df.to_csv(index=False, date_format="%Y-%m-%dT%H:%M:%S%z", float_format="%.2f")
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def generate_dataset(
    seed: int, n_orders: int = 4000, boundary_orders_per_month: int = 10
) -> DatasetBundle:
    rng = np.random.default_rng(seed)

    local_start = pd.Timestamp(PERIOD_START, tz=LOCAL_TZ)
    local_end = pd.Timestamp(PERIOD_END, tz=LOCAL_TZ)
    n_days = (local_end - local_start).days

    n_boundary = boundary_orders_per_month * (len(MONTHS) - 1)
    n_body = n_orders - n_boundary
    if n_body <= 0:
        raise ValueError("n_orders is too small for the requested boundary orders")

    # Uneven daily volume: gamma noise times a weekday pattern.
    weekday = (local_start + pd.to_timedelta(np.arange(n_days), unit="D")).day_of_week
    day_weights = rng.gamma(shape=2.0, scale=1.0, size=n_days) * np.where(weekday >= 5, 0.6, 1.0)
    day_p = day_weights / day_weights.sum()
    days = rng.choice(n_days, size=n_body, p=day_p)
    secs = rng.integers(0, 86400, size=n_body)
    body_offsets = days.astype(np.int64) * 86400 + secs

    # Orders within +-3h of each local month start (Feb..Jun): the half after local midnight
    # lands in the previous month when bucketed by UTC (IST is UTC+5:30).
    boundary_offsets: list[np.ndarray] = []
    for month_number in range(2, len(MONTHS) + 1):
        boundary = pd.Timestamp(f"2025-{month_number:02d}-01", tz=LOCAL_TZ)
        base = int((boundary - local_start).total_seconds())
        boundary_offsets.append(
            base + rng.integers(-10800, 10800, size=boundary_orders_per_month)
        )
    offsets = np.concatenate([body_offsets, *boundary_offsets]).astype(np.int64)
    n = len(offsets)

    ts_local = local_start + pd.to_timedelta(offsets, unit="s")
    ts_utc = ts_local.tz_convert("UTC")

    region = rng.choice(REGIONS, size=n, p=REGION_P)
    product = rng.choice(PRODUCTS, size=n)
    usd_p = np.array([USD_SHARE[r] for r in region])
    currency = np.where(rng.random(n) < usd_p, "USD", "INR")

    base = np.array([BASE_PRICE_INR[p] for p in product])
    amount_inr = rng.lognormal(mean=np.log(base), sigma=0.5)
    fx = np.array([FX_TO_INR[c] for c in currency])
    amount = np.round(amount_inr / fx, 2)

    cancelled = rng.random(n) < CANCEL_P
    status = np.where(cancelled, "cancelled", "completed")

    draw = rng.random(n)
    frac = rng.uniform(0.1, 1.0, size=n)
    completed = ~cancelled
    refund = np.zeros(n)
    partial = (draw < PARTIAL_REFUND_P) & completed
    refund[partial] = np.round(amount[partial] * frac[partial], 2)
    null_refund = (draw >= PARTIAL_REFUND_P) & (draw < PARTIAL_REFUND_P + NULL_REFUND_P) & completed
    refund[null_refund] = np.nan

    df = pd.DataFrame(
        {
            "ts_utc": ts_utc,
            "region": region,
            "product": product,
            "currency": currency,
            "amount": amount,
            "refund_amount": refund,
            "status": status,
        }
    )
    df = df.sort_values("ts_utc", kind="stable").reset_index(drop=True)
    df.insert(0, "order_id", np.arange(1, n + 1))
    df = df[COLUMNS]
    return DatasetBundle(seed=seed, df=df, sha256=dataset_hash(df))
