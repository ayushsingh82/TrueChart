"""Validation gates. A task is accepted only if it passes every gate; each rejection records why.

G1  reference patch: oracle says "pass" and visible tests pass
G2  trap patch: visible tests still pass, but the oracle gives the task's expected failure label
G3  existing repo tests still pass after the reference patch
G4  flake check: N identical runs give byte-identical figure data and PNG
G5  determinism: dataset and task rebuilt from the seed match the stored hashes and files
G8  dedupe: no two tasks share a behaviour signature (reference + trap output)
"""

from __future__ import annotations

import tempfile
from dataclasses import dataclass, field
from pathlib import Path

from factory.config import DATASETS_DIR
from factory.dataset.generate import generate_dataset
from factory.pipeline import AttemptRecord, ensure_dataset, prepare_base, run_attempt
from factory.sandbox.agents import PerfectAgent, TrapAgent
from factory.sandbox.executor import Executor, LocalExecutor
from factory.sandbox.workspace import apply_patch
from factory.schemas import Task
from factory.tasks.generate import build_task
from factory.tasks.store import TaskStore

GATE_NAMES = {
    "G1": "reference patch passes",
    "G2": "trap patch caught by oracle, passes visible tests",
    "G3": "existing repo tests still pass",
    "G4": "repeat runs identical (flake)",
    "G5": "same seed rebuilds identical task",
    "G8": "unique behaviour signature",
}


@dataclass
class GateResult:
    gate: str
    passed: bool
    reason: str = ""


@dataclass
class Validation:
    task_id: str
    results: list[GateResult] = field(default_factory=list)
    signature: str = ""

    @property
    def accepted(self) -> bool:
        return all(r.passed for r in self.results)

    @property
    def failed_gate(self) -> GateResult | None:
        return next((r for r in self.results if not r.passed), None)


@dataclass
class GateContext:
    store: TaskStore
    executor: Executor = field(default_factory=LocalExecutor)
    dataset_dir: Path = DATASETS_DIR
    flake_runs: int = 5


def g1(task: Task, perfect: AttemptRecord) -> GateResult:
    a = perfect.attempt
    if a.label != "pass":
        return GateResult(
            "G1", False, f"reference patch labelled {a.label}: {a.code_oracle.get('error', '')}"
        )
    if not a.meta["visible_tests_passed"]:
        return GateResult("G1", False, f"visible tests fail on the reference: {perfect.visible.summary}")
    return GateResult("G1", True)


def g2(task: Task, trap: AttemptRecord) -> GateResult:
    a = trap.attempt
    if not a.meta.get("visible_tests_passed"):
        return GateResult("G2", False, "trap patch fails the visible tests, so it is not a silent bug")
    if a.label != task.expected_label:
        return GateResult("G2", False, f"trap patch labelled {a.label}, expected {task.expected_label}")
    return GateResult("G2", True)


def g3(perfect: AttemptRecord) -> GateResult:
    if not perfect.attempt.meta.get("regression_tests_passed"):
        return GateResult("G3", False, f"regression tests fail: {perfect.regression.summary}")
    return GateResult("G3", True)


def g4(task: Task, ctx: GateContext) -> GateResult:
    with tempfile.TemporaryDirectory(prefix="tc_flake_") as tmp:
        work = Path(tmp) / "work"
        prepare_base(task, ctx.store, work)
        apply_patch(work, ctx.store.read(task.id, task.reference_patch))
        dataset = ensure_dataset(task.seed, ctx.dataset_dir)
        seen = set()
        for i in range(ctx.flake_runs):
            run = ctx.executor.run_chart(work, dataset, task.spec, Path(tmp) / f"out{i}")
            if run.status != "ok":
                return GateResult("G4", False, f"run {i} failed: {run.status} {run.error}")
            seen.add((run.extract_sha, run.png_sha))
    if len(seen) != 1:
        return GateResult("G4", False, f"{len(seen)} distinct outputs in {ctx.flake_runs} runs")
    return GateResult("G4", True)


def g5(task: Task, ctx: GateContext) -> GateResult:
    if generate_dataset(task.seed).sha256 != task.hashes.get("dataset"):
        return GateResult("G5", False, "dataset hash differs when regenerated from the seed")
    rebuilt, assets = build_task(task.seed, task.trap, task.chart_type)
    if rebuilt.hashes != task.hashes:
        return GateResult("G5", False, "task hash differs when rebuilt from the seed")
    for name, text in assets.items():
        if ctx.store.read(task.id, name) != text:
            return GateResult("G5", False, f"stored file {name} differs from a fresh build")
    return GateResult("G5", True)


def validate_task(task: Task, ctx: GateContext) -> Validation:
    """Run gates in order and stop at the first failure (the funnel counts who got how far)."""
    v = Validation(task.id)
    perfect = run_attempt(
        task, PerfectAgent(ctx.store), ctx.store, executor=ctx.executor, dataset_dir=ctx.dataset_dir
    )
    v.results.append(g1(task, perfect))
    if not v.accepted:
        return v

    trap = run_attempt(
        task, TrapAgent(ctx.store), ctx.store, executor=ctx.executor, dataset_dir=ctx.dataset_dir
    )
    v.results.append(g2(task, trap))
    if not v.accepted:
        return v
    v.signature = f"{perfect.attempt.meta['extract_sha']}:{trap.attempt.meta['extract_sha']}"

    for result in (g3(perfect), g4(task, ctx), g5(task, ctx)):
        v.results.append(result)
        if not result.passed:
            break
    return v


def dedupe(validations: list[Validation]) -> None:
    """G8: the first task with a given behaviour signature stays; later ones are rejected."""
    seen: dict[str, str] = {}
    for v in validations:
        if not v.accepted:
            continue
        if v.signature in seen:
            v.results.append(GateResult("G8", False, f"same behaviour as {seen[v.signature]}"))
        else:
            seen[v.signature] = v.task_id
            v.results.append(GateResult("G8", True))


def validate_all(tasks: list[Task], ctx: GateContext) -> list[Validation]:
    validations = [validate_task(t, ctx) for t in tasks]
    dedupe(validations)
    for task, v in zip(tasks, validations, strict=True):
        task.gates = {r.gate: ("pass" if r.passed else "fail") for r in v.results}
        task.accepted = v.accepted
        ctx.store.save_task(task)
    return validations
