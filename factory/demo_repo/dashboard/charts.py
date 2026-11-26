"""Chart builders. `build_chart(df, spec)` must return a matplotlib Figure.

Supported kinds:
  * "orders_by_region"          completed orders per region (bar)

Not implemented yet (this is what the benchmark tasks ask agents to add):
  * "monthly_revenue_by_region"
"""

from __future__ import annotations

import matplotlib.pyplot as plt
import pandas as pd
from matplotlib.figure import Figure

from .config import REGIONS


def build_chart(df: pd.DataFrame, spec: dict) -> Figure:
    kind = spec.get("kind")
    if kind == "orders_by_region":
        return _orders_by_region(df)
    raise NotImplementedError(f"Unknown chart kind: {kind!r}")


def _orders_by_region(df: pd.DataFrame) -> Figure:
    counts = df[df["status"] == "completed"].groupby("region").size()
    counts = counts.reindex(REGIONS, fill_value=0)

    fig, ax = plt.subplots(figsize=(8, 5), dpi=100)
    ax.bar(list(counts.index), list(counts.values), label="Completed orders")
    ax.set_ylim(bottom=0)
    ax.set_xlabel("Region")
    ax.set_ylabel("Completed orders (count)")
    ax.set_title("Completed orders by region")
    return fig
