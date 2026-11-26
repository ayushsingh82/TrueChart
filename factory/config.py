"""Shared constants for the TrueChart factory.

The demo repo (factory/demo_repo) is a standalone codebase that agents edit, so it keeps its own
copy of the business constants in dashboard/config.py. A test (factory_tests/test_oracles_and_traps.py)
fails if the two copies drift apart.
"""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
REPORTS_DIR = ROOT / "reports"
RUNS_DIR = ROOT / "runs"
TASKS_DIR = DATA_DIR / "tasks"
DATASETS_DIR = DATA_DIR / "datasets"
DEMO_REPO = ROOT / "factory" / "demo_repo"

REGIONS = ["North", "South", "East", "West"]
PRODUCTS = ["Alpha", "Beta", "Gamma"]
CURRENCIES = ["INR", "USD"]
FX_TO_INR = {"INR": 1.0, "USD": 83.0}
LOCAL_TZ = "Asia/Kolkata"

# Local-time window: 1 Jan 2025 00:00 IST (inclusive) to 1 Jul 2025 00:00 IST (exclusive).
PERIOD_START = "2025-01-01"
PERIOD_END = "2025-07-01"
MONTHS = [f"2025-{m:02d}" for m in range(1, 7)]

# Tolerances used when comparing plotted values with ground truth.
RTOL = 1e-6
ATOL = 1e-6
