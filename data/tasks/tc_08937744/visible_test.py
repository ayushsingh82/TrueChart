"""Visible tests for the monthly_revenue_by_region chart (grouped_bar). They check structure, not values."""

import matplotlib.pyplot as plt
import pandas as pd
from matplotlib.figure import Figure

from dashboard.charts import build_chart

SPEC = {'kind': 'monthly_revenue_by_region', 'chart_type': 'grouped_bar'}
REGIONS = ['North', 'South', 'East', 'West']


def _orders() -> pd.DataFrame:
    rows = []
    for month in range(1, 7):
        for i, region in enumerate(REGIONS):
            rows.append(
                {
                    "order_id": len(rows) + 1,
                    "ts_utc": pd.Timestamp(f"2025-{month:02d}-15 06:00", tz="UTC"),
                    "region": region,
                    "product": "Alpha",
                    "currency": "INR",
                    "amount": 1000.0 + 100 * i + month,
                    "refund_amount": 0.0,
                    "status": "completed",
                }
            )
    return pd.DataFrame(rows)


def test_returns_a_figure():
    fig = build_chart(_orders(), SPEC)
    assert isinstance(fig, Figure)
    plt.close(fig)


def test_one_labelled_series_per_region():
    fig = build_chart(_orders(), SPEC)
    ax = fig.axes[0]
    labels = [h.get_label() for h in ax.get_legend_handles_labels()[0]]
    assert sorted(labels) == sorted(REGIONS)
    plt.close(fig)


def test_six_months_and_a_unit_label():
    fig = build_chart(_orders(), SPEC)
    ax = fig.axes[0]
    assert len(ax.get_xticklabels()) == 6
    assert "INR" in ax.get_ylabel()
    plt.close(fig)
