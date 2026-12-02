"""Reading oracle (figure reader, decision flips, Claude reader with a fake client) and gates G6/G7."""

from pathlib import Path
from types import SimpleNamespace

import matplotlib.pyplot as plt
import pytest

from factory.dataset.generate import generate_dataset
from factory.dataset.truth import monthly_revenue_by_region
from factory.gates.gates import GateContext, g6, g7
from factory.oracles.extract import extract_figure
from factory.oracles.questions import make_questions
from factory.oracles.reading import (
    ClaudeReader,
    FigureReader,
    decision_flips,
    make_reader,
    normalise,
    read_chart,
)
from factory.pipeline import run_attempt
from factory.sandbox.agents import PerfectAgent, TrapAgent
from factory.tasks.generate import generate_tasks
from factory.tasks.reference import monthly_revenue as reference
from factory.tasks.store import TaskStore
from factory.tasks.traps import TRAPS


@pytest.fixture(scope="module")
def df():
    return generate_dataset(42).df


@pytest.fixture(scope="module")
def answers(df):
    return [q.model_dump() for q in make_questions(monthly_revenue_by_region(df), 42, "line")]


@pytest.fixture(autouse=True)
def _close():
    yield
    plt.close("all")


def test_normalise_maps_free_text_to_vocabulary():
    assert normalise("North.") == "North"
    assert normalise("The answer is **south**") == "South"
    assert normalise("It rose slightly") == "rose"
    assert normalise("Revenue went down") == "fell"
    assert normalise("I cannot tell") == "unknown"


def test_figure_reader_agrees_with_truth_on_a_correct_chart(df, answers):
    extract = extract_figure(reference.build(df, {"chart_type": "line"}))
    result = read_chart(FigureReader(), None, extract, answers)
    assert result["correct"] == result["n"] == 3
    assert decision_flips(extract, answers)["flips"] == 0


def test_decision_flips_detect_a_wrong_chart_that_changes_the_answer(df, answers):
    """Swapping two regions' series must flip at least one 'which region' answer."""
    table = reference.compute(df)
    table.columns = list(reversed(table.columns))
    extract = extract_figure(reference.render(table, "line"))
    assert decision_flips(extract, answers)["flips"] >= 1


class _FakeMessages:
    def __init__(self, reply: str) -> None:
        self.reply = reply
        self.calls = 0

    def create(self, **kwargs):
        self.calls += 1
        content = kwargs["messages"][0]["content"]
        assert content[0]["type"] == "image" and content[0]["source"]["media_type"] == "image/png"
        return SimpleNamespace(
            content=[SimpleNamespace(type="text", text=self.reply)],
            stop_reason="end_turn",
            usage=SimpleNamespace(input_tokens=1000, output_tokens=5),
        )


def test_claude_reader_scores_and_caches(tmp_path, answers):
    png = tmp_path / "chart.png"
    png.write_bytes(b"\x89PNG fake")
    fake = _FakeMessages("North")
    client = SimpleNamespace(messages=fake)
    reader = ClaudeReader(model="test-model", client=client, cache_path=tmp_path / "c.db")
    first = read_chart(reader, png, None, answers)
    second = read_chart(reader, png, None, answers)
    assert fake.calls == len(answers)  # second pass is served from the cache
    assert first["correct"] == second["correct"]
    assert first["correct"] == sum(a["answer"] == "North" for a in answers)


def test_make_reader():
    assert make_reader("none") is None
    assert make_reader("figure").name == "figure"
    assert make_reader("claude:x").name == "claude:x"
    with pytest.raises(ValueError):
        make_reader("gpt")


@pytest.fixture(scope="module")
def store(tmp_path_factory):
    s = TaskStore(tmp_path_factory.mktemp("tasks"))
    generate_tasks(s, [42], ["gross_not_net", "log_axis_unlabelled", "truncated_axis"])
    return s


@pytest.fixture(scope="module")
def dataset_dir(tmp_path_factory):
    return tmp_path_factory.mktemp("datasets")


def _task(store, trap, chart_type):
    return next(t for t in store.all() if t.trap == trap and t.chart_type == chart_type)


@pytest.mark.parametrize(
    "trap,chart_type,label",
    [
        ("gross_not_net", "line", "wrote_wrong"),
        ("gross_not_net", "grouped_bar", "wrote_wrong"),
        ("log_axis_unlabelled", "line", "designed_misleadingly"),
    ],
)
def test_new_traps_get_their_labels(store, dataset_dir, trap, chart_type, label):
    rec = run_attempt(_task(store, trap, chart_type), TrapAgent(store), store, dataset_dir=dataset_dir)
    assert rec.attempt.label == label
    assert rec.attempt.meta["visible_tests_passed"], "a trap must stay silent under the visible tests"


def test_pipeline_records_decision_flips(store, dataset_dir):
    task = _task(store, "gross_not_net", "line")
    good = run_attempt(task, PerfectAgent(store), store, dataset_dir=dataset_dir, reader=FigureReader())
    assert good.attempt.label == "pass"
    assert good.attempt.reading_oracle["decision"]["flips"] == 0
    assert good.attempt.reading_oracle["correct"] == good.attempt.reading_oracle["n"]


def test_g6_accepts_generated_tasks_and_rejects_a_vague_requirement(store):
    task = _task(store, "truncated_axis", "grouped_bar")
    assert g6(task).passed
    vague = task.model_copy(update={"requirement": "Add a revenue chart."})
    assert not g6(vague).passed


@pytest.mark.parametrize("chart_type", ["line", "grouped_bar"])
def test_g7_every_mutation_is_caught(store, dataset_dir, chart_type):
    task = _task(store, "gross_not_net", chart_type)
    result = g7(task, GateContext(store, dataset_dir=Path(dataset_dir)))
    assert result.passed, result.reason


def test_g7_rejects_when_the_alternative_solution_fails(store, dataset_dir, monkeypatch):
    """If the oracle rejected a correct alternative, the task would be overfit to the reference."""
    import factory.gates.gates as gates

    monkeypatch.setattr(gates, "ALTERNATIVE", gates.ALTERNATIVE.replace('"sum"', '"mean"'))
    task = _task(store, "gross_not_net", "line")
    result = g7(task, GateContext(store, dataset_dir=Path(dataset_dir)))
    assert not result.passed and "alternative" in result.reason


def test_every_trap_has_a_stated_rule():
    rules = (Path(__file__).resolve().parent.parent / "factory/demo_repo/BUSINESS_RULES.md").read_text()
    for trap in TRAPS.values():
        assert trap.rule and trap.rule in rules, trap.name
