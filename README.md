# TrueChart

**Where does the truth leak between data and decision?**

TrueChart is a task factory for the [Innodata AI Hackathon 2026](https://hack2skill.com). It generates chart-building tasks with hidden traps, lets AI agents attempt them in a sandbox, verifies the results with code (not LLM judges), and tells you which link in the chain broke: **the model wrote it wrong, designed it misleadingly, or read it wrong.**

> Status: planning and scaffold. The design is documented in [`docs/`](./docs); the factory and dashboard are not built yet. See [Status](#status).

---

## The problem

Priya works in finance. Every Monday she asks an AI agent: *"Update our sales dashboard with last week's revenue by region."*

1. **The agent writes the code wrong.** It averages daily averages instead of computing a weighted total.
2. **The chart is designed misleadingly.** The y-axis starts at 90, so a 2% dip looks like a crash.
3. **A second AI reads the chart.** It sees the squashed axis and reports "revenue collapsed in the North".

The tests pass, the chart renders, and the board decides on a false story. Nobody checks the whole chain against the real numbers.

Prior work shows that models misread misleading charts ([Misleading ChartQA](https://arxiv.org/html/2503.18172v5)) and that plotting code is benchmarked separately ([PandasPlotBench](https://arxiv.org/html/2412.02764v2)). As far as we found, no benchmark tests the whole chain on the same ground truth and attributes each failure. See [`docs/research.md`](./docs/research.md) for what exists and what we can honestly claim.

## How it works

```
seed ─> dataset + ground truth ─> task (requirement + trap + reference + tests)
                                        │
                              validation gates (funnel)
                                        │
                       sandbox: coding agent edits the repo
                                        │
                    run code ─> figure object + rendered PNG
                           │                    │
                     code oracle          reading oracle
                  (plotted numbers,     (vision model answers
                   design rules)         vs dataset truth)
                           └─────────┬──────────┘
                                     ▼
              attribution: wrote wrong / designed misleadingly / read wrong
                                     ▼
                              dashboard (Next.js)
```

| Piece | What it does |
|---|---|
| **Seeded dataset** | Synthetic business data with planted awkward cases (unequal groups, midnight boundaries, refunds, mixed currencies). Same seed, same data. |
| **Traps** | Procedural injectors: mean of means, truncated axis, timezone boundary, refunds and nulls, mixed currencies, dual axis, log vs linear, percent vs absolute |
| **Code oracle** | Extracts the plotted series from the matplotlib figure and compares with ground truth; checks design rules (zero baseline, labelled units, no unlabelled dual axis) |
| **Reading oracle** | A vision model answers questions about the rendered chart; answers come from the dataset. Run three ways: image only, image + table, table only. |
| **Attribution** | Labels each failure: *wrote wrong*, *designed misleadingly*, or *read wrong* |
| **Gates** | Reference passes, trap fails, regression tests pass, no flakiness, determinism, spec sufficiency, mutation check, dedupe, alternative valid solutions pass |
| **Dashboard** | Funnel, per-trap results with confidence intervals, attribution chart, and a task explorer (diff, chart, truth vs model) |

Every answer comes from code. No LLM judges.

## Hackathon tracks

| Challenge | How TrueChart addresses it |
|---|---|
| **Coding Task Factory** (primary) | Generates tasks from an existing codebase, each with requirements, a reference solution, and visible and hidden tests; validated by execution with evidence of variation, reliability and repeatability |
| **Visual Task Factory** | Each rendered chart is a synthetic image with questions whose verified answers come from the dataset, revealing where multimodal models struggle |

## Documentation

| Doc | Contents |
|---|---|
| [`docs/idea.md`](./docs/idea.md) | The pitch, story, oracles, trap catalog, gates, scope and risks |
| [`docs/plan.md`](./docs/plan.md) | Definition of done, workstreams, day-by-day schedule to 6 Dec, checkpoints |
| [`docs/architecture.md`](./docs/architecture.md) | Components, data contracts, two-container isolation, figure extraction, failure handling |
| [`docs/tools.md`](./docs/tools.md) | The stack by layer, with alternatives and decisions to make |
| [`docs/research.md`](./docs/research.md) | Prior art, what we can and can't claim, sources |
| [`docs/pitch.md`](./docs/pitch.md) | Demo structure, honest claims, expected questions |

## Planned layout

```
factory/    Python: dataset, tasks, gates, sandbox, oracles, reports, CLI
src/        Next.js dashboard (App Router)
data/       generated tasks, patches, images, cache
reports/    funnel.json, results.json, attribution.json, ablation.json
runs/       per-run attempts and manifests (git-ignored)
docker/     agent and judge container images
docs/       design documents
```

Dashboard routes: `/`, `/funnel`, `/results`, `/attribution`, `/ablation`, `/tasks`, `/tasks/[id]`, `/method`.

## Status

| Area | State |
|---|---|
| Design docs | Written |
| Next.js scaffold | Done (Next.js 16, React 19, TypeScript, Tailwind) |
| Dataset generator, tasks, gates | Not started |
| Sandbox and agent harness | Not started |
| Oracles and attribution | Not started |
| Dashboard pages | Not started |
| Results | None yet. No numbers are claimed anywhere in this repo. |

Schedule: 10 days from 26 Nov to the 6 Dec 2026 deadline (11:59 PM IST). See [`docs/plan.md`](./docs/plan.md).

## Running it

The pipeline commands below are the planned interface and do not exist yet:

```bash
python -m factory.cli generate --seed 42 --n 60
python -m factory.cli validate
python -m factory.cli evaluate --agents perfect,do_nothing,<models>
python -m factory.cli report
```

The dashboard scaffold runs today:

```bash
npm install
npm run dev     # http://localhost:3000
```

## Limitations (by design)

- Synthetic data only; results may differ on real dashboards.
- matplotlib first; plotly is a stretch goal.
- Results will come from a small number of tasks and models, so we report confidence intervals and do not generalise beyond them.

## License

Not yet chosen.
