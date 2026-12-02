"""The code oracle must pass the correct solution and catch every trap.

Also guards against drift between factory/config.py and the demo repo's own config.
"""

import importlib.util
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pytest

from factory.config import ATOL, MONTHS, REGIONS, RTOL
from factory.dataset.generate import generate_dataset
from factory.dataset.truth import monthly_revenue_by_region
from factory.oracles.code_oracle import run_code_oracle
from factory.oracles.extract import extract_figure
from factory.tasks.reference import monthly_revenue as reference
from factory.tasks.traps import TRAPS

DATA_TRAPS = [t for t in TRAPS.values() if t.kind == "data"]
DESIGN_TRAPS = [t for t in TRAPS.values() if t.kind == "design"]


@pytest.fixture(scope="module")
def df():
    return generate_dataset(42).df


@pytest.fixture(scope="module")
def expected(df):
    truth = monthly_revenue_by_region(df)
    return {region: [float(v) for v in truth[region]] for region in REGIONS}


@pytest.fixture(autouse=True)
def _close_figures():
    yield
    plt.close("all")


def test_demo_repo_config_matches_factory_config():
    path = Path(__file__).resolve().parent.parent / "factory/demo_repo/dashboard/config.py"
    spec = importlib.util.spec_from_file_location("demo_config", path)
    demo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(demo)

    from factory import config

    assert demo.REGIONS == config.REGIONS
    assert demo.FX_TO_INR == config.FX_TO_INR
    assert demo.LOCAL_TZ == config.LOCAL_TZ
    assert demo.MONTHS == config.MONTHS


def test_reference_computation_equals_truth(df):
    np.testing.assert_allclose(
        reference.compute(df).to_numpy(),
        monthly_revenue_by_region(df).to_numpy(),
        rtol=RTOL,
        atol=ATOL,
    )


@pytest.mark.parametrize("chart_type", ["line", "grouped_bar"])
def test_reference_solution_passes_the_oracle(df, expected, chart_type):
    fig = reference.build(df, {"chart_type": chart_type})
    result = run_code_oracle(extract_figure(fig), expected)
    assert result["label"] == "pass", result


@pytest.mark.parametrize("trap", DATA_TRAPS, ids=lambda t: t.name)
def test_data_trap_actually_changes_the_numbers(df, trap):
    """A trap that does not change the output would make a meaningless task (gate G2)."""
    buggy = trap.compute(df).to_numpy()
    truth = monthly_revenue_by_region(df).to_numpy()
    assert np.abs(buggy - truth).max() > 1.0


@pytest.mark.parametrize("trap", DATA_TRAPS, ids=lambda t: t.name)
@pytest.mark.parametrize("chart_type", ["line", "grouped_bar"])
def test_oracle_catches_data_traps(df, expected, trap, chart_type):
    fig = reference.render(trap.compute(df), chart_type)
    result = run_code_oracle(extract_figure(fig), expected)
    assert result["label"] == "wrote_wrong", (trap.name, result["series"]["mismatches"][:2])
    assert result["series"]["mismatches"]


@pytest.mark.parametrize("trap", DESIGN_TRAPS, ids=lambda t: t.name)
def test_oracle_catches_design_traps(df, expected, trap):
    fig = reference.render(
        reference.compute(df), trap.chart_type, zero_baseline=trap.zero_baseline, log_scale=trap.log_scale
    )
    result = run_code_oracle(extract_figure(fig), expected)
    assert result["series"]["match"], "design traps must keep the numbers correct"
    assert result["label"] == "designed_misleadingly"
    assert result["design"]["checks"][trap.breaks] is False


def test_oracle_flags_unreadable_figures(expected):
    fig, ax = plt.subplots()
    ax.scatter([1, 2], [3, 4])
    result = run_code_oracle(extract_figure(fig), expected)
    assert result["label"] == "extract_error"


def test_every_month_is_plotted_once(df):
    fig = reference.build(df, {"chart_type": "line"})
    ex = extract_figure(fig)
    for line in ex["axes"][0]["lines"]:
        assert len(line["xy"]) == len(MONTHS)
