"""Reference solution for the task "add a monthly_revenue_by_region chart".

For now this lives as plain functions so the oracles can be tested against it. It is turned into a
unified diff against demo_repo/dashboard/charts.py when the task generator is built.
"""

from __future__ import annotations

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.figure import Figure

from factory.config import FX_TO_INR, LOCAL_TZ, MONTHS, REGIONS


def compute(df: pd.DataFrame) -> pd.DataFrame:
    """Correct monthly net revenue per region in INR (rows MONTHS, columns REGIONS)."""
    d = df[df["status"] == "completed"].copy()
    d["month"] = d["ts_utc"].dt.tz_convert(LOCAL_TZ).dt.strftime("%Y-%m")
    d["rev"] = (d["amount"] - d["refund_amount"].fillna(0.0)) * d["currency"].map(FX_TO_INR)
    table = d.groupby(["month", "region"])["rev"].sum().unstack("region")
    return table.reindex(index=MONTHS, columns=REGIONS, fill_value=0.0).fillna(0.0)


def render(
    data: pd.DataFrame, chart_type: str = "line", *, zero_baseline: bool = True, log_scale: bool = False
) -> Figure:
    """Draw `data` (rows = months, columns = regions). chart_type: "line" or "grouped_bar"."""
    fig, ax = plt.subplots(figsize=(10, 6), dpi=100)
    x = np.arange(len(data.index))
    columns = list(data.columns)

    if chart_type == "line":
        for region in columns:
            ax.plot(x, data[region].to_numpy(), marker="o", label=region)
    elif chart_type == "grouped_bar":
        width = 0.8 / len(columns)
        for i, region in enumerate(columns):
            offset = (i - (len(columns) - 1) / 2) * width
            ax.bar(x + offset, data[region].to_numpy(), width=width, label=region)
    else:
        raise ValueError(f"unknown chart_type: {chart_type!r}")

    ax.set_xticks(x)
    ax.set_xticklabels(list(data.index))
    ax.set_xlabel("Month (store local time)")
    ax.set_ylabel("Net revenue (INR)")
    ax.set_title("Monthly net revenue by region")
    ax.legend()

    if log_scale:
        ax.set_yscale("log")
    elif zero_baseline:
        ax.set_ylim(bottom=0)
    else:
        ax.set_ylim(bottom=float(data.to_numpy().min()) * 0.9)
    return fig


def build(df: pd.DataFrame, spec: dict) -> Figure:
    return render(compute(df), spec.get("chart_type", "line"))
