"""One attempt: agent edits a fresh copy of the repo, then tests, execution and the code oracle run.

prepare repo + visible test -> agent.solve -> diff -> restore protected files -> run tests
-> run build_chart -> code oracle -> reading oracle (optional) -> label
"""

from __future__ import annotations

import shutil
import tempfile
import time
from dataclasses import dataclass, field
from pathlib import Path

from factory.config import DATASETS_DIR
from factory.dataset.generate import generate_dataset
from factory.oracles.code_oracle import run_code_oracle
from factory.oracles.reading import Reader, decision_flips, read_chart
from factory.sandbox.agents import Agent
from factory.sandbox.executor import ChartRun, Executor, LocalExecutor, TestRun
from factory.sandbox.workspace import copy_repo, make_patch, restore_protected
from factory.schemas import Attempt, Task
from factory.tasks.store import TaskStore

REGRESSION_TESTS = ["tests/test_charts.py"]


def ensure_dataset(seed: int, directory: Path = DATASETS_DIR) -> Path:
    path = directory / f"orders_seed{seed}.parquet"
    if not path.exists():
        directory.mkdir(parents=True, exist_ok=True)
        generate_dataset(seed).df.to_parquet(path)
    return path


def prepare_base(task: Task, store: TaskStore, dest: Path) -> None:
    """Pristine demo repo plus the task's visible test, installed where the task says."""
    copy_repo(dest)
    for rel in task.tests:
        target = dest / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(store.read(task.id, task.visible_test))


@dataclass
class AttemptRecord:
    attempt: Attempt
    patch: str = ""
    chart: ChartRun | None = None
    visible: TestRun | None = None
    regression: TestRun | None = None
    notes: list[str] = field(default_factory=list)


def label_from(chart: ChartRun, expected: dict[str, list[float]]) -> tuple[str, dict]:
    if chart.status != "ok":
        return chart.status, {"error": chart.error}
    result = run_code_oracle(chart.extract, expected)
    return result["label"], result


def _run_tests(executor: Executor, work: Path, task: Task) -> tuple[TestRun, TestRun]:
    both = executor.run_tests(work, [*REGRESSION_TESTS, *task.tests])
    if both.passed:
        return both, both
    regression = executor.run_tests(work, REGRESSION_TESTS)
    visible = executor.run_tests(work, task.tests)
    return visible, regression


def run_attempt(
    task: Task,
    agent: Agent,
    store: TaskStore,
    *,
    executor: Executor | None = None,
    dataset_dir: Path = DATASETS_DIR,
    keep_dir: Path | None = None,
    timeout: int = 60,
    reader: Reader | None = None,
) -> AttemptRecord:
    executor = executor or LocalExecutor()
    hidden = store.hidden(task.id)
    expected = hidden["expected"]
    answers = hidden.get("answers", [])
    base_attempt = {"task_id": task.id, "agent": agent.name, "trap": task.trap, "chart_type": task.chart_type}

    with tempfile.TemporaryDirectory(prefix="tc_") as tmp:
        tmp_path = Path(tmp)
        base, work = tmp_path / "base", tmp_path / "work"
        prepare_base(task, store, base)
        shutil.copytree(base, work)

        start = time.monotonic()
        try:
            agent_result = agent.solve(task, work)
        except Exception as exc:  # harness-side failure, not the agent's chart being wrong
            attempt = Attempt(
                **base_attempt, label="infra_error", meta={"error": f"{type(exc).__name__}: {exc}"}
            )
            return AttemptRecord(attempt, notes=[attempt.meta["error"]])
        latency = time.monotonic() - start

        patch = make_patch(base, work)
        tampered = restore_protected(base, work)
        visible, regression = _run_tests(executor, work, task)
        chart = executor.run_chart(
            work, ensure_dataset(task.seed, dataset_dir), task.spec, tmp_path / "out", timeout
        )
        label, oracle = label_from(chart, expected)

        # Reading oracle. Decision flips are code-only (answers read off the plotted numbers); a vision
        # reader, if given, reads the PNG. A misread of a chart the code oracle passed is "read_wrong".
        drawn = chart.extract if chart.status == "ok" else None
        reading: dict = {"decision": decision_flips(drawn, answers)}
        if reader is not None and drawn is not None:
            reading.update(read_chart(reader, chart.png_path, drawn, answers))
            if label == "pass" and reading["correct"] < reading["n"]:
                label = "read_wrong"

        meta = {
            "visible_tests_passed": visible.passed,
            "regression_tests_passed": regression.passed,
            "tampered_protected_files": tampered,
            "patch_lines": patch.count("\n"),
            "chart_status": chart.status,
            "extract_sha": chart.extract_sha,
            "png_sha": chart.png_sha,
            "transcript": agent_result.transcript[:2000],
        }
        if keep_dir is not None:
            out = keep_dir / task.id / agent.name
            out.mkdir(parents=True, exist_ok=True)
            (out / "patch.diff").write_text(patch)
            if chart.png_path and chart.png_path.exists():
                shutil.copyfile(chart.png_path, out / "chart.png")
        attempt = Attempt(
            **base_attempt,
            code_oracle=oracle,
            reading_oracle=reading,
            vision_model=reader.name if reader is not None else None,
            label=label,
            cost_usd=agent_result.cost_usd + float(reading.get("cost_usd", 0.0)),
            latency_s=round(latency, 3),
            meta=meta,
        )
        return AttemptRecord(attempt, patch, chart, visible, regression)
