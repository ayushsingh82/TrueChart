"""Regression tests for the dashboard (gate G3: these must pass before and after any task patch)."""

import matplotlib.pyplot as plt
import pandas as pd
import pytest
from dashboard.charts import build_chart


def _orders() -> pd.DataFrame:
    return pd.DataFrame(
        {
            "region": ["North", "North", "South", "East"],
            "status": ["completed", "cancelled", "completed", "completed"],
        }
    )


def test_orders_by_region_counts_completed_only():
    fig = build_chart(_orders(), {"kind": "orders_by_region"})
    ax = fig.axes[0]
    heights = [p.get_height() for p in ax.patches]
    assert heights == [1, 1, 1, 0]
    plt.close(fig)


def test_orders_by_region_axis_starts_at_zero_and_is_labelled():
    fig = build_chart(_orders(), {"kind": "orders_by_region"})
    ax = fig.axes[0]
    assert ax.get_ylim()[0] <= 0
    assert "count" in ax.get_ylabel().lower()
    plt.close(fig)


def test_unknown_kind_is_rejected():
    with pytest.raises(NotImplementedError):
        build_chart(_orders(), {"kind": "does_not_exist"})
