"""Ground truth. Every answer the oracles use comes from here.

Business rules (same text as demo_repo/BUSINESS_RULES.md):
  * only orders with status == "completed" count
  * net revenue = amount - refund_amount, where a missing refund_amount means no refund
  * revenue is reported in INR using FX_TO_INR
  * months are store-local (LOCAL_TZ), not UTC

Each aggregation exists twice, once in pandas and once in SQL (DuckDB). Tests require them to agree,
so a bug in one implementation cannot silently become "the truth".
"""

from __future__ import annotations

import duckdb
import pandas as pd

from factory.config import FX_TO_INR, LOCAL_TZ, MONTHS, REGIONS


def completed(df: pd.DataFrame) -> pd.DataFrame:
    return df[df["status"] == "completed"]


def net_revenue_inr(df: pd.DataFrame) -> pd.Series:
    refund = df["refund_amount"].fillna(0.0)
    return (df["amount"] - refund) * df["currency"].map(FX_TO_INR)


def local_month(df: pd.DataFrame) -> pd.Series:
    return df["ts_utc"].dt.tz_convert(LOCAL_TZ).dt.strftime("%Y-%m")


def monthly_revenue_by_region(df: pd.DataFrame) -> pd.DataFrame:
    """Rows: MONTHS, columns: REGIONS, values: net revenue in INR."""
    d = completed(df)
    frame = pd.DataFrame(
        {"month": local_month(d), "region": d["region"], "rev": net_revenue_inr(d)}
    )
    table = frame.groupby(["month", "region"])["rev"].sum().unstack("region")
    return table.reindex(index=MONTHS, columns=REGIONS, fill_value=0.0).fillna(0.0)


def monthly_revenue_by_region_sql(df: pd.DataFrame) -> pd.DataFrame:
    con = duckdb.connect()
    con.register("orders", df)
    con.register(
        "fx",
        pd.DataFrame({"currency": list(FX_TO_INR), "rate": list(FX_TO_INR.values())}),
    )
    rows = con.execute(
        f"""
        SELECT strftime(timezone('{LOCAL_TZ}', ts_utc), '%Y-%m') AS month,
               region,
               SUM((amount - COALESCE(refund_amount, 0)) * rate) AS rev
        FROM orders JOIN fx USING (currency)
        WHERE status = 'completed'
        GROUP BY 1, 2
        """
    ).fetchdf()
    con.close()
    table = rows.pivot(index="month", columns="region", values="rev")
    return table.reindex(index=MONTHS, columns=REGIONS, fill_value=0.0).fillna(0.0)


def orders_by_region(df: pd.DataFrame) -> pd.Series:
    return completed(df).groupby("region").size().reindex(REGIONS, fill_value=0)


def truth_summary(df: pd.DataFrame) -> dict:
    monthly = monthly_revenue_by_region(df)
    return {
        "monthly_revenue_by_region": {
            region: [float(v) for v in monthly[region]] for region in REGIONS
        },
        "months": MONTHS,
        "orders_by_region": {k: int(v) for k, v in orders_by_region(df).items()},
        "top_region_overall": str(monthly.sum().idxmax()),
    }
