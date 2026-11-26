"""Loading order data for the dashboard."""

from __future__ import annotations

from pathlib import Path

import pandas as pd


def load_orders(path: str | Path) -> pd.DataFrame:
    """Read the orders table. `ts_utc` is timezone-aware UTC."""
    return pd.read_parquet(path)
