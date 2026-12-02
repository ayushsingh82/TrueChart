"""Validation gates. A task is accepted only if it passes every gate; each rejection records why.

G1  reference patch: oracle says "pass" and visible tests pass
G2  trap patch: visible tests still pass, but the oracle gives the task's expected failure label
G3  existing repo tests still pass after the reference patch
G4  flake check: N identical runs give byte-identical figure data and PNG
G5  determinism: dataset and task rebuilt from the seed match the stored hashes and files
G6  spec sufficiency: the requirement names everything the tests call, and BUSINESS_RULES.md states
    the rule that avoids the trap (an agent could get it right from what it is given)
G7  oracle check: an alternative correct implementation (written differently from the reference)
    passes, and small injected bugs in the reference (scaled series, swapped labels, shifted months,
    truncated or log axis) are all caught
G8  dedupe: no two tasks share a behaviour signature (reference + trap output)
"""

from __future__ import annotations

import tempfile
from dataclasses import dataclass, field
from pathlib import Path

from factory.config import DATASETS_DIR, DEMO_REPO
from factory.dataset.generate import generate_dataset
from factory.pipeline import AttemptRecord, ensure_dataset, label_from, prepare_base, run_attempt
from factory.sandbox.agents import PerfectAgent, TrapAgent
from factory.sandbox.executor import Executor, LocalExecutor
from factory.sandbox.workspace import apply_patch
from factory.schemas import Task
from factory.tasks.generate import KIND, build_task
from factory.tasks.solutions import CHARTS_PATH, solution_source
from factory.tasks.store import TaskStore

GATE_NAMES = {
    "G1": "reference patch passes",
    "G2": "trap patch caught by oracle, passes visible tests",
    "G3": "existing repo tests still pass",
    "G4": "repeat runs identical (flake)",
    "G5": "same seed rebuilds identical task",
    "G6": "spec states everything needed",
    "G7": "alternative solution passes, mutants caught",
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


def g6(task: Task) -> GateResult:
    from factory.tasks.traps import TRAPS

    req = task.requirement
    needed = ["build_chart", CHARTS_PATH, KIND, task.chart_type, "BUSINESS_RULES.md"]
    missing = [n for n in needed if n not in req]
    if missing:
        return GateResult("G6", False, f"requirement does not mention {missing}")
    rules = (DEMO_REPO / "BUSINESS_RULES.md").read_text()
    if "INR" not in rules:  # the visible test asks for an INR label
        return GateResult("G6", False, "BUSINESS_RULES.md does not state the INR unit")
    rule = TRAPS[task.trap].rule
    if not rule or rule not in rules:
        return GateResult("G6", False, f"no stated rule tells an agent how to avoid {task.trap}")
    return GateResult("G6", True)


_ANCHOR = "    table = table.reindex(index=MONTHS, columns=REGIONS, fill_value=0.0).fillna(0.0)\n"
_ZERO = "    ax.set_ylim(bottom=0)\n"

# name -> (find, replace) applied to the reference charts.py. Each must change what the oracle sees.
MUTATIONS: dict[str, tuple[str, str]] = {
    "scale_one_region": (_ANCHOR, _ANCHOR + "    table[REGIONS[0]] = table[REGIONS[0]] * 1.02\n"),
    "swap_labels": (_ANCHOR, _ANCHOR + "    table.columns = list(reversed(REGIONS))\n"),
    "shift_months": (_ANCHOR, _ANCHOR + "    table = table.shift(1).fillna(0.0)\n"),
    "log_axis": (_ZERO, '    ax.set_yscale("log")\n'),
}
# A second correct way to compute the same table (pivot_table, Series.sub with fill_value, replace).
_REF_BLOCK_START = '    d = df[df["status"] == "completed"].copy()\n'
ALTERNATIVE = (
    '    rows = df.loc[df["status"].eq("completed")]\n'
    '    local = rows["ts_utc"].dt.tz_convert(LOCAL_TZ)\n'
    '    net = rows["amount"].sub(rows["refund_amount"], fill_value=0.0)\n'
    '    inr = net * rows["currency"].map(lambda c: FX_TO_INR[c])\n'
    '    frame = pd.DataFrame({"month": local.dt.strftime("%Y-%m"), "region": rows["region"], "rev": inr})\n'
    '    table = pd.pivot_table(frame, index="month", columns="region", values="rev", aggfunc="sum")\n'
    "    table = table.reindex(index=MONTHS, columns=REGIONS).fillna(0.0)\n"
)


def alternative_source(reference: str) -> str:
    """Replace the reference's computation block (from the status filter to the reindex) with ALTERNATIVE."""
    start = reference.index(_REF_BLOCK_START)
    end = reference.index(_ANCHOR) + len(_ANCHOR)
    return reference[:start] + ALTERNATIVE + reference[end:]


BAR_MUTATIONS = {"truncate_axis": (_ZERO, "    ax.set_ylim(bottom=float(table.to_numpy().min()) * 0.5)\n")}


def g7(task: Task, ctx: GateContext) -> GateResult:
    expected = ctx.store.hidden(task.id)["expected"]
    # Mutate only the function the task adds; the base file has its own charts with similar lines.
    full = solution_source(None)
    cut = full.index("def _monthly_revenue_by_region")
    head, reference = full[:cut], full[cut:]
    mutations = {**MUTATIONS, **(BAR_MUTATIONS if task.chart_type == "grouped_bar" else {})}
    dataset = ensure_dataset(task.seed, ctx.dataset_dir)
    survived = []
    with tempfile.TemporaryDirectory(prefix="tc_mut_") as tmp:
        work = Path(tmp) / "work"
        prepare_base(task, ctx.store, work)
        (work / CHARTS_PATH).write_text(head + alternative_source(reference))
        run = ctx.executor.run_chart(work, dataset, task.spec, Path(tmp) / "out_alternative")
        label, _ = label_from(run, expected)
        if label != "pass":
            return GateResult("G7", False, f"a correct alternative implementation was labelled {label}")
        for name, (find, repl) in mutations.items():
            if reference.count(find) != 1:
                return GateResult("G7", False, f"mutation {name} has no unique anchor in the reference")
            (work / CHARTS_PATH).write_text(head + reference.replace(find, repl))
            run = ctx.executor.run_chart(work, dataset, task.spec, Path(tmp) / f"out_{name}")
            label, _ = label_from(run, expected)
            if label == "pass":
                survived.append(name)
    if survived:
        return GateResult("G7", False, f"oracle missed mutations: {survived}")
    return GateResult("G7", True)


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

    for gate in (lambda: g3(perfect), lambda: g4(task, ctx), lambda: g5(task, ctx),
                 lambda: g6(task), lambda: g7(task, ctx)):
        result = gate()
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
