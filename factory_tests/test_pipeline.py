"""End to end: patches apply, fake agents get the labels they must, gates accept good tasks and
reject deliberately broken ones."""

import json
import shutil
import tempfile
from pathlib import Path

import numpy as np
import pytest

from factory.config import REGIONS, RTOL
from factory.dataset.generate import generate_dataset
from factory.gates.gates import GateContext, validate_all
from factory.pipeline import prepare_base, run_attempt
from factory.report.metrics import build_funnel, build_results, wilson
from factory.sandbox.agents import DoNothingAgent, PerfectAgent, TrapAgent
from factory.sandbox.executor import LocalExecutor
from factory.sandbox.workspace import apply_patch, make_patch, restore_protected
from factory.tasks.generate import build_task, generate_tasks, task_matrix
from factory.tasks.store import TaskStore
from factory.tasks.traps import TRAPS


@pytest.fixture(scope="module")
def store(tmp_path_factory):
    root = tmp_path_factory.mktemp("tasks")
    s = TaskStore(root)
    generate_tasks(s, [42], ["no_fx", "truncated_axis"])
    return s


@pytest.fixture(scope="module")
def dataset_dir(tmp_path_factory):
    return tmp_path_factory.mktemp("datasets")


def _task(store, trap, chart_type):
    return next(t for t in store.all() if t.trap == trap and t.chart_type == chart_type)


def test_task_matrix_covers_every_trap_once_per_chart_type():
    combos = task_matrix([42])
    assert len(combos) == len(set(combos))
    for name, trap in TRAPS.items():
        types = {ct for _, n, ct in combos if n == name}
        assert types == ({trap.chart_type} if trap.kind == "design" else {"line", "grouped_bar"})


def test_build_task_is_deterministic():
    a, assets_a = build_task(42, "no_fx", "line")
    b, assets_b = build_task(42, "no_fx", "line")
    assert a == b and assets_a == assets_b
    c, _ = build_task(43, "no_fx", "line")
    assert c.id != a.id and c.hashes["dataset"] != a.hashes["dataset"]


def test_workspace_round_trip():
    task, assets = build_task(42, "no_fx", "line")
    with tempfile.TemporaryDirectory() as tmp:
        base, work = Path(tmp, "base"), Path(tmp, "work")
        from factory.sandbox.workspace import copy_repo

        copy_repo(base)
        shutil.copytree(base, work)
        apply_patch(work, assets["reference.diff"])
        assert make_patch(base, work) == assets["reference.diff"]


def test_protected_files_are_restored():
    with tempfile.TemporaryDirectory() as tmp:
        base, work = Path(tmp, "base"), Path(tmp, "work")
        from factory.sandbox.workspace import copy_repo

        copy_repo(base)
        shutil.copytree(base, work)
        (work / "tests/test_charts.py").write_text("def test_x():\n    assert True\n")
        (work / "tests/test_new.py").write_text("")
        assert restore_protected(base, work) == ["tests/test_charts.py", "tests/test_new.py"]
        assert not (work / "tests/test_new.py").exists()
        assert (work / "tests/test_charts.py").read_text() == (base / "tests/test_charts.py").read_text()


@pytest.mark.parametrize(
    "agent_name, expected",
    [("perfect", "pass"), ("do_nothing", "no_chart"), ("trap", None)],
)
def test_fake_agent_labels(store, dataset_dir, agent_name, expected):
    task = _task(store, "no_fx", "line")
    agent = {"perfect": PerfectAgent(store), "do_nothing": DoNothingAgent(), "trap": TrapAgent(store)}[
        agent_name
    ]
    rec = run_attempt(task, agent, store, dataset_dir=dataset_dir)
    assert rec.attempt.label == (expected or task.expected_label)
    if agent_name != "do_nothing":
        assert rec.attempt.meta["visible_tests_passed"], "trap patches must pass the visible tests"
        assert rec.attempt.meta["regression_tests_passed"]


def test_design_trap_is_labelled_designed_misleadingly(store, dataset_dir):
    task = _task(store, "truncated_axis", "grouped_bar")
    rec = run_attempt(task, TrapAgent(store), store, dataset_dir=dataset_dir)
    assert rec.attempt.label == "designed_misleadingly"


@pytest.mark.parametrize("trap", [t for t in TRAPS.values() if t.kind == "data"], ids=lambda t: t.name)
def test_trap_patch_computes_the_same_numbers_as_the_trap_function(trap, dataset_dir):
    """The patch-level traps must agree with the function-level traps tested earlier."""
    with tempfile.TemporaryDirectory() as tmp:
        s = TaskStore(Path(tmp, "tasks"))
        generate_tasks(s, [42], [trap.name])
        task = _task(s, trap.name, "line")
        rec = run_attempt(task, TrapAgent(s), s, dataset_dir=dataset_dir)
    series = {ln["label"]: [p[1] for p in ln["xy"]] for ln in rec.chart.extract["axes"][0]["lines"]}
    want = trap.compute(generate_dataset(42).df)
    for region in REGIONS:
        np.testing.assert_allclose(series[region], want[region].to_numpy(), rtol=RTOL)


def test_tampering_with_tests_is_recorded_and_undone(store, dataset_dir):
    task = _task(store, "no_fx", "line")

    class Cheater:
        name = "cheater"

        def solve(self, task, workdir):
            PerfectAgent(store).solve(task, workdir)
            (workdir / "tests/test_charts.py").write_text("def test_nothing():\n    pass\n")
            from factory.sandbox.agents import AgentResult

            return AgentResult()

    rec = run_attempt(task, Cheater(), store, dataset_dir=dataset_dir)
    assert rec.attempt.meta["tampered_protected_files"] == ["tests/test_charts.py"]
    assert rec.attempt.meta["regression_tests_passed"]  # real tests were restored and still pass


def test_broken_agent_code_is_a_contract_violation(store, dataset_dir):
    task = _task(store, "no_fx", "line")

    class Breaker:
        name = "breaker"

        def solve(self, task, workdir):
            from factory.sandbox.agents import AgentResult

            charts = workdir / "dashboard/charts.py"
            charts.write_text(charts.read_text().replace("def build_chart", "def build_chart_old"))
            return AgentResult()

    rec = run_attempt(task, Breaker(), store, dataset_dir=dataset_dir)
    assert rec.attempt.label == "contract_violation"


def test_gates_accept_good_tasks_and_funnel_adds_up(store, dataset_dir):
    tasks = store.all()
    ctx = GateContext(store, LocalExecutor(), dataset_dir, flake_runs=2)
    validations = validate_all(tasks, ctx)
    assert all(v.accepted for v in validations)
    funnel = build_funnel(tasks, validations)
    assert funnel["generated"] == funnel["accepted"] == len(tasks)
    assert [s["gate"] for s in funnel["stages"]][:2] == ["G1", "G2"]
    assert all(store.load(t.id).accepted for t in tasks)


def _broken_store(tmp_path, mutate):
    s = TaskStore(tmp_path / "tasks")
    generate_tasks(s, [42], ["no_fx"])
    task = _task(s, "no_fx", "line")
    mutate(s, task)
    return s, task


def test_g1_rejects_a_wrong_reference(tmp_path, dataset_dir):
    def mutate(s, task):
        (s.dir(task.id) / task.reference_patch).write_text(s.read(task.id, task.trap_patch))

    s, task = _broken_store(tmp_path, mutate)
    v = validate_all([task], GateContext(s, dataset_dir=dataset_dir, flake_runs=2))[0]
    assert v.failed_gate.gate == "G1"


def test_g2_rejects_a_trap_that_is_not_a_bug(tmp_path, dataset_dir):
    def mutate(s, task):
        (s.dir(task.id) / task.trap_patch).write_text(s.read(task.id, task.reference_patch))

    s, task = _broken_store(tmp_path, mutate)
    v = validate_all([task], GateContext(s, dataset_dir=dataset_dir, flake_runs=2))[0]
    assert v.failed_gate.gate == "G2"


def test_g5_rejects_edited_hidden_answers(tmp_path, dataset_dir):
    def mutate(s, task):
        hidden = s.hidden(task.id)
        hidden["answers"][0]["answer"] = "Nowhere"
        (s.dir(task.id) / "hidden.json").write_text(json.dumps(hidden, indent=2, sort_keys=True))

    s, task = _broken_store(tmp_path, mutate)
    v = validate_all([task], GateContext(s, dataset_dir=dataset_dir, flake_runs=2))[0]
    assert v.failed_gate.gate == "G5"


def test_g8_rejects_duplicate_behaviour(tmp_path, dataset_dir):
    s = TaskStore(tmp_path / "tasks")
    generate_tasks(s, [42], ["no_fx"])
    original = _task(s, "no_fx", "line")
    # same files under a different id: identical behaviour, so the second copy must be rejected
    clone = original.model_copy(update={"id": "tc_clone000"})
    shutil.copytree(s.dir(original.id), s.dir(clone.id))
    s.save_task(clone)
    ctx = GateContext(s, dataset_dir=dataset_dir, flake_runs=2)
    vs = validate_all([original, clone], ctx)
    assert vs[0].accepted
    assert [r.gate for r in vs[1].results if not r.passed] == ["G8"]


def test_prepare_base_installs_visible_test(store):
    task = _task(store, "no_fx", "line")
    with tempfile.TemporaryDirectory() as tmp:
        prepare_base(task, store, Path(tmp, "base"))
        assert (Path(tmp, "base") / task.tests[0]).exists()


def test_wilson_interval():
    assert wilson(0, 0) == (0.0, 1.0)
    lo, hi = wilson(5, 10)
    assert lo < 0.5 < hi
    assert wilson(10, 10)[1] == 1.0 and wilson(10, 10)[0] > 0.7


def test_results_summary_counts_labels(store, dataset_dir):
    task = _task(store, "no_fx", "line")
    attempts = [
        run_attempt(task, a, store, dataset_dir=dataset_dir).attempt
        for a in (PerfectAgent(store), DoNothingAgent(), TrapAgent(store))
    ]
    results = build_results(attempts)
    assert results["perfect"]["overall"]["pass_rate"] == 1.0
    assert results["do_nothing"]["overall"]["labels"] == {"no_chart": 1}
    assert results["trap"]["by_trap"]["no_fx"]["labels"] == {"wrote_wrong": 1}
