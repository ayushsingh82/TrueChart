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
    log_scale: bool = False  # True = the trap switches to an unlabelled log y-axis
    breaks: str = ""  # design traps: the design check (code_oracle.check_design) the trap must fail
    rule: str = ""  # text in BUSINESS_RULES.md that tells an agent how to avoid the trap (gate G6)


TRAPS: dict[str, Trap] = {
    "utc_month": Trap(
        "utc_month", "data",
        "Buckets orders by UTC month instead of store-local month",
        data_traps.utc_month,
        rule='store-local',
    ),
    "null_refund_dropped": Trap(
        "null_refund_dropped", "data",
        "amount - refund_amount without fillna: rows with a missing refund become NaN and vanish",
        data_traps.null_refund_dropped,
        rule='missing (`NaN`) `refund_amount` means there was no refund',
    ),
    "no_fx": Trap(
        "no_fx", "data",
        "Adds USD and INR amounts without converting currency",
        data_traps.no_fx,
        rule='FX_TO_INR',
    ),
    "cancelled_included": Trap(
        "cancelled_included", "data",
        "Forgets the status == completed filter",
        data_traps.cancelled_included,
        rule='Only completed orders count',
    ),
    "truncated_axis": Trap(
        "truncated_axis", "design",
        "Numbers are correct but the bar chart y-axis does not start at zero",
        None,
        chart_type="grouped_bar",
        zero_baseline=False,
        breaks="zero_baseline",
        rule='Bar charts start at zero',
    ),
    "gross_not_net": Trap(
        "gross_not_net", "data",
        "Plots gross amount and ignores refunds entirely",
        data_traps.gross_not_net,
        rule='Net revenue = `amount - refund_amount`',
    ),
    "log_axis_unlabelled": Trap(
        "log_axis_unlabelled", "design",
        "Numbers are correct but the y-axis is log scale and the label does not say so",
        None,
        chart_type="line",
        log_scale=True,
        breaks="log_axis_labelled",
        rule='log scale',
    ),
}
