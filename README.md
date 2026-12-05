<div align="center">

# TrueChart

**Charts that pass tests can still lie.**

A coding task factory that tests whether AI agents build charts that tell the truth, verifies every plotted number against seeded ground truth, and shows where the truth leaked.

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Docker](https://img.shields.io/badge/Sandbox-Docker-2496ED?logo=docker&logoColor=white)
![Judges](https://img.shields.io/badge/LLM%20judges-0-00a651)

Built for the Innodata AI Hackathon 2026 · Coding Task Factory track

</div>

---

## Overview

AI agents now write the code behind business dashboards. Their charts can pass every test and render cleanly while still showing the wrong numbers, and teams then make decisions on a story that was never true.

TrueChart generates chart-building tasks from a real dashboard repository. Each task hides a trap that analysts hit in practice. Agents solve the tasks in a locked-down sandbox, and code oracles check every plotted value against ground truth. Each failure gets one of three labels:

| Label | Meaning | Example |
|---|---|---|
| **Wrote wrong** | The plotted numbers don't match the data | Orders with a null refund silently vanish from the sum |
| **Designed misleadingly** | The numbers are right, but the design distorts them | The y-axis starts at 90, so a 2% dip looks like a crash |
| **Read wrong** | The chart is right, but a vision model misreads it | The model says South beat North in May; it didn't |

Every verdict comes from code. No LLM judges.

## Key features

- **Task factory.** Each task has a plain requirement, a hidden trap, a reference patch, and visible plus hidden tests.
- **Seven traps.** Five data traps and two design traps, injected procedurally.
- **Code oracle.** Extracts the plotted series straight from the matplotlib figure and compares each value with ground truth. Also checks design rules: zero baseline, labelled units, labelled secondary and log axes.
- **Reading oracle.** Answers each task's questions from the chart as drawn. A vision model reader plugs in with an API key.
- **Eight validation gates.** A task enters the benchmark only if it is fair, reliable and reproducible.
- **Sandboxed execution.** A Docker judge with no network, CPU, memory and PID limits, a read-only root and a non-root user.
- **Reproducible by design.** The same seed rebuilds the same dataset and task, with matching SHA-256 hashes.
- **Dashboard.** Shows the funnel, leaderboard with Wilson 95% confidence intervals, attribution matrix, decision flips, a task explorer and a human audit.

## How it works

```
seed ─▶ dataset + ground truth ─▶ task (requirement + trap + reference + tests)
                                          │
                               validation gates (G1–G8)
                                          │
                        sandbox: coding agent edits the repo
                                          │
                     run code ─▶ figure object + rendered PNG
                            │                     │
                      code oracle           reading oracle
                   (plotted numbers,      (answers vs dataset
                     design rules)              truth)
                            └──────────┬──────────┘
                                       ▼
           attribution: wrote wrong / designed misleadingly / read wrong
                                       ▼
                               dashboard (Next.js)
```

1. **Seed.** The factory generates synthetic orders with planted edge cases: refunds, cancellations, mixed currencies and late-night timestamps. Ground truth is computed in pandas and cross-checked in SQL.
2. **Task.** Each task combines a requirement, a trap, a reference patch, visible tests and hidden answers.
3. **Sandbox.** The agent edits the demo dashboard repo. TrueChart applies its patch and renders the chart.
4. **Verify and attribute.** The oracles check the result, and each attempt gets exactly one label.

## Trap catalog

| Trap | Kind | What goes wrong |
|---|---|---|
| Null refunds dropped | Data | `amount - refund` is NaN when refund is empty, so those orders vanish |
| Cancelled orders counted | Data | Cancelled orders are summed as revenue |
| Mixed currencies | Data | USD and INR amounts are added without conversion |
| Gross, not net | Data | Refunds are ignored, so revenue is overstated |
| UTC month boundary | Data | Late-night orders land in the wrong month |
| Truncated axis | Design | The axis starts above zero, so small dips look large |
| Unlabelled log axis | Design | A log scale without a label hides big gaps |

## Validation gates

| Gate | Check |
|---|---|
| G1 | Reference solution passes the tests |
| G2 | Trap solution is caught by the oracle and still passes the visible tests |
| G3 | Existing repo tests still pass |
| G4 | Repeat runs give identical results (no flakiness) |
| G5 | The same seed rebuilds the same dataset and task hash |
| G6 | The spec states everything needed, and `BUSINESS_RULES.md` states the rule that avoids the trap |
| G7 | A differently written correct solution passes, and injected mutants are caught |
| G8 | Each task has a unique behaviour signature |
| G9 | Human audit of a sample of accepted tasks, done in the dashboard |

## Current results

The current run uses baseline agents on seeded tasks.

| Metric | Value |
|---|---|
| Tasks accepted | 48 / 48 |
| Traps | 7 (40 data tasks, 8 design tasks) |
| Seeds | 4 (42–45) |
| Agent attempts | 144 |
| Perfect agent | 100% pass (95% CI 92.6–100%) |
| Do-nothing agent | 0% pass (95% CI 0–7.4%) |
| Trap agent | 0% pass: 83% wrote wrong, 17% designed misleadingly |

The baselines confirm the oracle: a correct solution always passes, and a missing or trapped one never does. This run has no results from real models. Running a real model needs an API key (see below).

## Getting started

### Prerequisites

- Python 3.13
- Node.js 20+
- Docker (optional, for the sandboxed judge)

### Install and run

```bash
make setup          # create .venv and install Python dependencies
make demo           # generate → validate → evaluate, seeds 42–45
make test           # factory tests and demo repo tests

npm install
npm run dev         # dashboard at http://localhost:3000
```

### Sandboxed judge

```bash
make docker-image
.venv/bin/python -m factory.cli evaluate --executor docker
```

### Real agents

```bash
export ANTHROPIC_API_KEY=...
.venv/bin/python -m factory.cli evaluate \
  --agents perfect,do_nothing,trap,claude:<model> \
  --reader claude:<vision-model>
```

### CLI commands

| Command | Description |
|---|---|
| `factory.cli dataset --seed N` | Build a seeded dataset and its ground truth |
| `factory.cli generate --seeds 42,43` | Generate candidate tasks |
| `factory.cli validate` | Run gates G1–G8 and write the funnel |
| `factory.cli evaluate` | Run agents, apply the oracles and write reports |
| `factory.cli demo --seeds 42,43,44,45` | Run the full pipeline end to end |

## Dashboard

| Route | Content |
|---|---|
| `/` | Landing page with interactive "spot the trap" and "toggle the trap" demos |
| `/dashboard` | Overview: run summary, outcome mix, pass rates with confidence intervals |
| `/dashboard/funnel` | Validation funnel, results by trap, rejections |
| `/dashboard/results` | Leaderboard, attribution matrix, decision flips |
| `/dashboard/tasks` | Task explorer, filterable by trap and outcome |
| `/dashboard/tasks/[id]` | Requirement, each agent's chart, oracle checks, reading questions, patch |
| `/dashboard/audit` | Human audit (G9), saved to `reports/audit.json` |
| `/dashboard/method` | Method, gates, how to reproduce, limitations |

## Tech stack

| Layer | Tools |
|---|---|
| Factory | Python 3.13, pandas, NumPy, DuckDB, matplotlib, pytest, Pydantic, Typer, Rich |
| Sandbox | Docker (`python:3.13-slim`, non-root, no network, resource limits), local subprocess executor |
| Agents | Anthropic Python SDK adapter; baseline agents: perfect, trap and do-nothing |
| Dashboard | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Tooling | ruff, ESLint, Make |

## Project structure

```
factory/          Python: dataset, tasks, gates, sandbox, oracles, reports, CLI
  demo_repo/      dashboard repo that agents edit
factory_tests/    tests for the factory and the oracles
src/              Next.js dashboard (App Router)
data/             generated datasets and tasks
reports/          funnel.json, results.json, audit.json
runs/             per-run attempts and manifests
docker/           judge container (judge.Dockerfile)
docs/             design documents
```

## Documentation

| Document | Contents |
|---|---|
| [`docs/idea.md`](./docs/idea.md) | Concept, oracles, trap catalog, gates, scope |
| [`docs/architecture.md`](./docs/architecture.md) | Components, data contracts, isolation, figure extraction |
| [`docs/tools.md`](./docs/tools.md) | The stack by layer and the decisions behind it |
| [`docs/research.md`](./docs/research.md) | Prior art and what we can honestly claim |
| [`docs/plan.md`](./docs/plan.md) | Definition of done and schedule |
| [`docs/pitch.md`](./docs/pitch.md) | Demo structure and expected questions |

## Prior work

Models are known to misread misleading charts ([Misleading ChartQA](https://arxiv.org/html/2503.18172v5)), and plotting code is benchmarked on its own ([PandasPlotBench](https://arxiv.org/html/2412.02764v2)). As far as we found, no benchmark tests the whole chain, from code to design to reading, against the same ground truth and attributes each failure to one link.

## Limitations

- The data is synthetic, so results may differ on real dashboards.
- Only matplotlib is supported for now; plotly is planned.
- Task and model counts are small, so results come with Wilson 95% intervals and aren't generalised beyond them.
- Vision reading needs a model API key. Without one, the figure reader reads plotted numbers exactly, so "read wrong" can't occur.

## License

No license has been chosen yet.
