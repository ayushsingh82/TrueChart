"""Command line entry point: dataset | generate | validate | evaluate | demo."""

from __future__ import annotations

import json
from pathlib import Path

import typer

from factory.config import DATA_DIR, DATASETS_DIR, REPORTS_DIR, RUNS_DIR, TASKS_DIR
from factory.dataset.generate import generate_dataset
from factory.dataset.truth import truth_summary
from factory.gates.gates import GateContext, validate_all
from factory.pipeline import run_attempt
from factory.report.metrics import build_funnel, build_results
from factory.sandbox.agents import fake_agents
from factory.tasks.generate import generate_tasks
from factory.tasks.store import TaskStore

app = typer.Typer(add_completion=False, help="TrueChart factory")


@app.callback()
def main() -> None:
    """TrueChart factory."""


def _seeds(text: str) -> list[int]:
    return [int(s) for s in text.split(",") if s.strip()]


@app.command()
def dataset(
    seed: int = typer.Option(42, help="Seed; the same seed always gives the same data"),
    n: int = typer.Option(4000, help="Number of orders"),
    out: Path = typer.Option(DATA_DIR / "datasets", help="Output directory"),
) -> None:
    """Generate a seeded dataset and its ground-truth summary."""
    bundle = generate_dataset(seed, n)
    out.mkdir(parents=True, exist_ok=True)
    data_path = out / f"orders_seed{seed}.parquet"
    truth_path = out / f"truth_seed{seed}.json"
    bundle.df.to_parquet(data_path)
    truth = {"seed": seed, "sha256": bundle.sha256, **truth_summary(bundle.df)}
    truth_path.write_text(json.dumps(truth, indent=2))
    typer.echo(f"{len(bundle.df)} orders, sha256 {bundle.sha256[:12]}")
    typer.echo(f"wrote {data_path}")
    typer.echo(f"wrote {truth_path}")


@app.command()
def generate(
    seeds: str = typer.Option("42", help="Comma-separated seeds"),
    tasks_dir: Path = typer.Option(TASKS_DIR, help="Task store directory"),
) -> None:
    """Generate tasks (patches, visible tests, hidden answers) for every trap and chart type."""
    tasks = generate_tasks(TaskStore(tasks_dir), _seeds(seeds))
    typer.echo(f"generated {len(tasks)} tasks in {tasks_dir}")


@app.command()
def validate(
    tasks_dir: Path = typer.Option(TASKS_DIR, help="Task store directory"),
    flake_runs: int = typer.Option(5, help="Repeat runs for gate G4"),
    reports_dir: Path = typer.Option(REPORTS_DIR, help="Where funnel.json is written"),
) -> None:
    """Run the validation gates, write the funnel report and the accepted-task index."""
    store = TaskStore(tasks_dir)
    tasks = store.all()
    ctx = GateContext(store, dataset_dir=DATASETS_DIR, flake_runs=flake_runs)
    validations = validate_all(tasks, ctx)
    funnel = build_funnel(tasks, validations)
    reports_dir.mkdir(parents=True, exist_ok=True)
    (reports_dir / "funnel.json").write_text(json.dumps(funnel, indent=2))
    store.write_index([t for t in tasks if t.accepted], "accepted.jsonl")

    for stage in funnel["stages"]:
        typer.echo(f"{stage['gate']:3} {stage['name']:<52} {stage['passed']}/{stage['entered']}")
    typer.echo(f"accepted {funnel['accepted']}/{funnel['generated']}")
    for r in funnel["rejections"]:
        typer.echo(f"  rejected {r['task_id']} at {r['gate']}: {r['reason']}")


@app.command()
def evaluate(
    agents: str = typer.Option(
        "perfect,do_nothing,trap", help="Comma-separated: perfect, do_nothing, trap, claude:<model>"
    ),
    tasks_dir: Path = typer.Option(TASKS_DIR, help="Task store directory"),
    reports_dir: Path = typer.Option(REPORTS_DIR, help="Where results.json is written"),
    run_id: str = typer.Option("fake", help="Folder name under runs/ for patches and charts"),
    reader: str = typer.Option(
        "figure", help="Reading oracle: figure (free, reads plotted numbers), claude[:<model>], or none"
    ),
    executor: str = typer.Option("local", help="Where agent code runs: local or docker (judge image)"),
) -> None:
    """Run agents on the accepted tasks and write per-agent, per-trap results."""
    store = TaskStore(tasks_dir)
    tasks = [t for t in store.all() if t.accepted]
    if not tasks:
        raise typer.BadParameter("no accepted tasks; run `validate` first")
    available = fake_agents(store)
    for a in agents.split(","):
        if a.startswith("claude:"):  # real agent, e.g. claude:claude-sonnet-5-5 (needs ANTHROPIC_API_KEY)
            from factory.sandbox.llm_agent import LLMAgent

            available[a] = LLMAgent(model=a.split(":", 1)[1], name=a)
    unknown = [a for a in agents.split(",") if a not in available]
    if unknown:
        raise typer.BadParameter(f"unknown agents {unknown}; available: {sorted(available)}")

    from factory.oracles.reading import make_reader
    from factory.sandbox.executor import make_executor

    chart_reader = make_reader(reader)
    runner = make_executor(executor)
    keep = RUNS_DIR / run_id
    attempts = []
    for name in agents.split(","):
        for task in tasks:
            attempts.append(
                run_attempt(
                    task, available[name], store, keep_dir=keep, reader=chart_reader, executor=runner
                ).attempt
            )

    results = build_results(attempts)
    reports_dir.mkdir(parents=True, exist_ok=True)
    (reports_dir / "results.json").write_text(json.dumps(results, indent=2))
    keep.mkdir(parents=True, exist_ok=True)
    (keep / "attempts.jsonl").write_text("".join(a.model_dump_json() + "\n" for a in attempts))
    for agent, summary in results.items():
        typer.echo(f"{agent:<12} n={summary['overall']['n']} labels={summary['overall']['labels']}")


@app.command()
def demo(seeds: str = typer.Option("42"), flake_runs: int = typer.Option(5)) -> None:
    """generate -> validate -> evaluate with the fake agents, from a seed."""
    generate(seeds=seeds, tasks_dir=TASKS_DIR)
    validate(tasks_dir=TASKS_DIR, flake_runs=flake_runs, reports_dir=REPORTS_DIR)
    evaluate(
        agents="perfect,do_nothing,trap",
        tasks_dir=TASKS_DIR,
        reports_dir=REPORTS_DIR,
        run_id="fake",
        reader="figure",
        executor="local",
    )


if __name__ == "__main__":
    app()
