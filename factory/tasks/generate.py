"""Task generator. `build_task` is a pure function of (seed, trap, chart_type): same inputs, same bytes.

The visible test only checks structure (a Figure, four labelled series, six points, an INR label), so
every trap passes it. The numbers are checked by the hidden oracle, which is the point of the benchmark.
"""

from __future__ import annotations

import hashlib
import json
from functools import cache

from factory.config import MONTHS, REGIONS
from factory.dataset.generate import generate_dataset
from factory.dataset.truth import monthly_revenue_by_region
from factory.oracles.questions import make_questions
from factory.schemas import Task
from factory.tasks.solutions import solution_patch
from factory.tasks.store import TaskStore
from factory.tasks.traps import TRAPS

CHART_TYPES = ("line", "grouped_bar")
KIND = "monthly_revenue_by_region"
CHART_WORDS = {"line": "line chart", "grouped_bar": "grouped bar chart"}

_VISIBLE_TEST = '''"""Visible tests for the {kind} chart ({chart_type}). They check structure, not values."""

import matplotlib.pyplot as plt
import pandas as pd
from matplotlib.figure import Figure

from dashboard.charts import build_chart

SPEC = {spec!r}
REGIONS = {regions!r}


def _orders() -> pd.DataFrame:
    rows = []
    for month in range(1, 7):
        for i, region in enumerate(REGIONS):
            rows.append(
                {{
                    "order_id": len(rows) + 1,
                    "ts_utc": pd.Timestamp(f"2025-{{month:02d}}-15 06:00", tz="UTC"),
                    "region": region,
                    "product": "Alpha",
                    "currency": "INR",
                    "amount": 1000.0 + 100 * i + month,
                    "refund_amount": 0.0,
                    "status": "completed",
                }}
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
'''


def canonical_hash(parts: dict[str, str]) -> str:
    blob = json.dumps(parts, sort_keys=True, separators=(",", ":")).encode()
    return hashlib.sha256(blob).hexdigest()


@cache
def _bundle(seed: int):
    return generate_dataset(seed)


def requirement_text(chart_type: str) -> str:
    return (
        f"Add a `{KIND}` chart to `build_chart` in `dashboard/charts.py`. It must show monthly net "
        f"revenue for each region as a {CHART_WORDS[chart_type]}: one series per region, labelled with the "
        "region name, months in order. Read BUSINESS_RULES.md first; every number on the dashboard "
        "follows it. Call it with `build_chart(df, "
        f"{{'kind': '{KIND}', 'chart_type': '{chart_type}'}})`."
    )


def build_task(seed: int, trap_name: str, chart_type: str) -> tuple[Task, dict[str, str]]:
    trap = TRAPS[trap_name]
    if trap.kind == "design" and chart_type != trap.chart_type:
        raise ValueError(f"trap {trap_name} only applies to {trap.chart_type}")

    bundle = _bundle(seed)
    truth = monthly_revenue_by_region(bundle.df)
    spec = {"kind": KIND, "chart_type": chart_type}
    ident = hashlib.sha256(f"{seed}|{trap_name}|{chart_type}".encode()).hexdigest()[:8]
    task_id = f"tc_{ident}"
    visible_path = f"tests/test_visible_{task_id}.py"

    questions = make_questions(truth, seed, chart_type)
    assets = {
        "reference.diff": solution_patch(None),
        "trap.diff": solution_patch(trap_name),
        "visible_test.py": _VISIBLE_TEST.format(kind=KIND, chart_type=chart_type, spec=spec, regions=REGIONS),
        "hidden.json": json.dumps(
            {
                "dataset_sha256": bundle.sha256,
                "months": MONTHS,
                "expected": {r: [float(v) for v in truth[r]] for r in REGIONS},
                "answers": [q.model_dump() for q in questions],
            },
            indent=2,
            sort_keys=True,
        ),
    }
    requirement = requirement_text(chart_type)
    task = Task(
        id=task_id,
        seed=seed,
        trap=trap_name,
        trap_kind=trap.kind,
        chart_type=chart_type,
        requirement=requirement,
        spec=spec,
        expected_label="wrote_wrong" if trap.kind == "data" else "designed_misleadingly",
        tests=[visible_path],
        questions=questions,
        hashes={
            "dataset": bundle.sha256,
            "task": canonical_hash(
                {**assets, "requirement": requirement, "spec": json.dumps(spec, sort_keys=True)}
            ),
        },
    )
    return task, assets


def task_matrix(seeds: list[int], trap_names: list[str] | None = None) -> list[tuple[int, str, str]]:
    combos = []
    for seed in seeds:
        for name, trap in TRAPS.items():
            if trap_names and name not in trap_names:
                continue
            types = [trap.chart_type] if trap.kind == "design" else list(CHART_TYPES)
            combos.extend((seed, name, ct) for ct in types)
    return combos


def generate_tasks(store: TaskStore, seeds: list[int], trap_names: list[str] | None = None) -> list[Task]:
    tasks = []
    for seed, trap, chart_type in task_matrix(seeds, trap_names):
        task, assets = build_task(seed, trap, chart_type)
        store.save(task, assets)
        tasks.append(task)
    store.write_index(tasks)
    return tasks
