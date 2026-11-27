"""Trap registry.

A trap is a plausible mistake an agent could make. Data traps change how the numbers are computed;
design traps keep the numbers right and change how the chart is drawn.
`compute` takes the orders DataFrame and returns the same shape as the reference `compute`.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

import pandas as pd

from . import data_traps


@dataclass(frozen=True)
class Trap:
    name: str
    kind: str  # "data" or "design"
    description: str
    compute: Callable[[pd.DataFrame], pd.DataFrame] | None = None
    chart_type: str = "line"  # chart type used to exercise the trap
    zero_baseline: bool = True  # False = the trap truncates the axis


TRAPS: dict[str, Trap] = {
    "utc_month": Trap(
        "utc_month", "data",
        "Buckets orders by UTC month instead of store-local month",
        data_traps.utc_month,
    ),
    "null_refund_dropped": Trap(
        "null_refund_dropped", "data",
        "amount - refund_amount without fillna: rows with a missing refund become NaN and vanish",
        data_traps.null_refund_dropped,
    ),
    "no_fx": Trap(
        "no_fx", "data",
        "Adds USD and INR amounts without converting currency",
        data_traps.no_fx,
    ),
    "cancelled_included": Trap(
        "cancelled_included", "data",
        "Forgets the status == completed filter",
        data_traps.cancelled_included,
    ),
    "truncated_axis": Trap(
        "truncated_axis", "design",
        "Numbers are correct but the bar chart y-axis does not start at zero",
        None,
        chart_type="grouped_bar",
        zero_baseline=False,
    ),
}
