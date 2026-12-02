"""Buggy variants of the monthly-revenue computation. Each differs from the reference in one way."""

from __future__ import annotations

import pandas as pd

from factory.config import FX_TO_INR, LOCAL_TZ, MONTHS, REGIONS


def _finish(frame: pd.DataFrame) -> pd.DataFrame:
    table = frame.groupby(["month", "region"])["rev"].sum().unstack("region")
    return table.reindex(index=MONTHS, columns=REGIONS, fill_value=0.0).fillna(0.0)


def _local_month(df: pd.DataFrame) -> pd.Series:
    return df["ts_utc"].dt.tz_convert(LOCAL_TZ).dt.strftime("%Y-%m")


def utc_month(df: pd.DataFrame) -> pd.DataFrame:
    d = df[df["status"] == "completed"]
    rev = (d["amount"] - d["refund_amount"].fillna(0.0)) * d["currency"].map(FX_TO_INR)
    month = d["ts_utc"].dt.strftime("%Y-%m")  # UTC, not local
    return _finish(pd.DataFrame({"month": month, "region": d["region"], "rev": rev}))


def null_refund_dropped(df: pd.DataFrame) -> pd.DataFrame:
    d = df[df["status"] == "completed"]
    rev = (d["amount"] - d["refund_amount"]) * d["currency"].map(FX_TO_INR)  # NaN rows vanish in sum
    return _finish(pd.DataFrame({"month": _local_month(d), "region": d["region"], "rev": rev}))


def no_fx(df: pd.DataFrame) -> pd.DataFrame:
    d = df[df["status"] == "completed"]
    rev = d["amount"] - d["refund_amount"].fillna(0.0)  # mixes USD and INR
    return _finish(pd.DataFrame({"month": _local_month(d), "region": d["region"], "rev": rev}))


def cancelled_included(df: pd.DataFrame) -> pd.DataFrame:
    rev = (df["amount"] - df["refund_amount"].fillna(0.0)) * df["currency"].map(FX_TO_INR)
    return _finish(pd.DataFrame({"month": _local_month(df), "region": df["region"], "rev": rev}))


def gross_not_net(df: pd.DataFrame) -> pd.DataFrame:
    d = df[df["status"] == "completed"]
    rev = d["amount"] * d["currency"].map(FX_TO_INR)  # refunds ignored
    return _finish(pd.DataFrame({"month": _local_month(d), "region": d["region"], "rev": rev}))
