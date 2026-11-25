# TrueChart: Architecture

Companion docs: [idea.md](./idea.md), [plan.md](./plan.md), [tools.md](./tools.md).

## 1. Overview

TrueChart has two halves that talk through files, not a live API:

| Half | Language | Job |
|---|---|---|
| **Factory** (`factory/`) | Python | Generates data, tasks, runs agents in a sandbox, runs oracles, writes JSON reports |
| **Dashboard** (`src/`) | Next.js (TypeScript) | Reads the reports and shows the funnel, results, attribution and a task explorer |

Keeping the factory in Python (pandas, matplotlib, pytest) and the UI in Next.js means each side uses the tool it's best at. The JSON files in `data/` and `reports/` are the contract between them.

## 2. System diagram

```
                        ┌──────────────────────────────────────────┐
   seed ───────────────>│ 1. Dataset generator   (factory/dataset)  │
                        └───────────────┬──────────────────────────┘
                                        │ dataset.parquet + truth.json
                                        ▼
   demo repo ──────────>┌──────────────────────────────────────────┐
   (factory/demo_repo)  │ 2. Task generator      (factory/tasks)    │
                        │   requirement + trap + reference patch    │
                        │   + visible tests + hidden tests          │
                        └───────────────┬──────────────────────────┘
                                        │ task.json
                                        ▼
                        ┌──────────────────────────────────────────┐
                        │ 3. Validation gates    (factory/gates)    │
                        │   G1..G9, funnel, dedupe                  │
                        └───────────────┬──────────────────────────┘
                                        │ accepted tasks only
                                        ▼
                        ┌──────────────────────────────────────────┐
                        │ 4. Sandbox runner      (factory/sandbox)  │
                        │   Docker, no network, timeouts            │
                        │   coding agent edits repo                 │
                        └───────────────┬──────────────────────────┘
                                        │ patched repo
                                        ▼
                        ┌──────────────────────────────────────────┐
                        │ 5. Execute + render                       │
                        │   run code -> figure object + PNG         │
                        └───────┬───────────────────┬──────────────┘
                                │                   │
                                ▼                   ▼
                  ┌──────────────────────┐ ┌──────────────────────┐
                  │ 6a. Code oracle      │ │ 6b. Reading oracle   │
                  │  plotted series vs   │ │  vision model answers│
                  │  truth; design rules │ │  vs dataset answers  │
                  └──────────┬───────────┘ └──────────┬───────────┘
                             └────────────┬───────────┘
                                          ▼
                        ┌──────────────────────────────────────────┐
                        │ 7. Attribution + metrics (factory/report) │
                        │   wrote wrong / designed misleadingly /   │
                        │   read wrong; decision flip; Wilson CIs   │
                        └───────────────┬──────────────────────────┘
                                        │ reports/*.json
                                        ▼
                        ┌──────────────────────────────────────────┐
                        │ 8. Dashboard (Next.js, src/)              │
                        │   funnel, results, attribution, explorer  │
                        └──────────────────────────────────────────┘
```

## 3. Components

### 3.1 Dataset generator
- Input: integer seed.
- Output: a synthetic business dataset (orders, line items, refunds, regions, currencies, timestamps with timezones) and `truth.json` with every ground-truth aggregation.
- Deterministic: the same seed always gives byte-identical output and the same hash.
- Traps need the data to contain the awkward cases, so the generator plants them on purpose: unequal group sizes, midnight boundary orders, refunds, nulls, mixed currencies.

### 3.2 Demo repo
- A small dashboard codebase (pandas + matplotlib) with an existing test suite.
- It exposes a function the agent must extend, such as `build_chart(df, spec) -> Figure`.
- Agents edit this repo inside the sandbox. Existing tests act as regression tests (gate G3).

### 3.3 Task generator
- Combines a **requirement template**, a **trap**, a **chart type** and a dataset seed.
- Produces a reference patch, visible tests and hidden tests.
- Hidden tests encode the trap check, so an agent cannot pass by reading the visible tests alone.

### 3.4 Validation gates
| Gate | Check |
|---|---|
| G1 | Reference patch passes all tests |
| G2 | Trap-injected patch fails the hidden tests |
| G3 | Existing repo tests still pass |
| G4 | 5 identical runs (flake check) |
| G5 | Same seed gives the same dataset, task and image hashes |
| G6 | Spec sufficiency: tests need nothing the description and repo don't provide |
| G7 | Mutation check: injected bugs in the reference are caught |
| G8 | Dedupe by canonical task hash and behaviour signature |
| G9 | Human audit sample |

Every rejection records the gate and the reason, which feeds the funnel report.

### 3.5 Sandbox runner
- Docker container per attempt: no network, CPU and memory limits, wall-clock timeout, read-only everything except the repo working directory.
- The agent adapter layer wraps each provider behind one interface: `solve(task, repo_path) -> patch`.
- Two fake agents ship with the system: a **perfect agent** (applies the reference patch) and a **do-nothing agent**. They validate the harness for free.

### 3.6 Execute and render
- Run the patched repo's `build_chart` on the task dataset inside the sandbox.
- Save the figure's data (pickled figure or an extracted JSON of artists) and a PNG at a fixed size and DPI.

### 3.7 Code oracle
- Extracts plotted series from the matplotlib figure: line `get_xydata()`, bar `patches` heights, axis limits, scale, labels.
- Compares with `truth.json` within a defined tolerance.
- Runs **design checks**: zero baseline on bar charts, axis labels with units, no unlabelled secondary axis, log axis labelled.

### 3.8 Reading oracle
- Question generator derives questions from the dataset (highest region, rose or fell, difference, ranking).
- Vision model gets the PNG and the question and must answer in a constrained format.
- Scored by exact match against the dataset answer.
- The **decision-flip** metric marks wrong answers that change the conclusion (top item, direction of change).

### 3.9 Attribution

| Condition | Label |
|---|---|
| Plotted series do not match truth | **Wrote wrong** |
| Series match, design check fails | **Designed misleadingly** |
| Series and design correct, vision answer wrong | **Read wrong** |
| All correct | **Pass** |

If both the series and the reading are wrong, record both flags so we don't hide cascading failures.

### 3.10 Metrics and reports
- Pass rate and failure bucket per trap and per model.
- Wilson 95% confidence intervals.
- Cost and latency per model.
- Output: `reports/funnel.json`, `reports/results.json`, `reports/attribution.json`.

### 3.11 Dashboard (Next.js)

| Page | Shows |
|---|---|
| `/` | Summary: tasks generated, validated, model scores |
| `/funnel` | Gate-by-gate funnel with rejection reasons |
| `/results` | Per-model, per-trap tables with confidence intervals |
| `/attribution` | The three-bucket chart per trap |
| `/tasks/[id]` | **Task explorer**: code diff, rendered chart, truth vs model answer, oracle output |
| `/run` | (optional) trigger a small demo run and watch it |

The dashboard reads the JSON files at build or request time. It makes no model calls, so it can be deployed as a static site.

## 4. Data contracts

### Task
```json
{
  "id": "tc_000123",
  "seed": 42,
  "trap": "mean_of_means",
  "chart_type": "grouped_bar",
  "requirement": "Add a chart comparing regional revenue across two quarters.",
  "reference_patch": "patches/tc_000123.diff",
  "tests": ["tests/test_series.py"],
  "hidden_tests": ["hidden/test_trap.py"],
  "questions": [{"q": "Which region has the highest Q2 revenue?", "answer": "North"}],
  "hashes": {"dataset": "…", "task": "…"},
  "gates": {"G1": "pass", "G2": "pass", "G3": "pass", "G4": "pass", "G5": "pass"}
}
```

### Attempt result
```json
{
  "task_id": "tc_000123",
  "agent": "model-name",
  "vision_model": "model-name",
  "code_oracle": {"series_match": false, "design_checks": {"zero_baseline": true}},
  "reading_oracle": {"correct": false, "decision_flip": true},
  "label": "wrote_wrong",
  "cost_usd": 0.0,
  "latency_s": 0.0
}
```

## 5. Repo layout

```
truechart/
├── docs/                      idea.md  plan.md  architecture.md  tools.md
├── factory/                   Python package
│   ├── dataset/               seeded generator, truth functions
│   ├── demo_repo/             the dashboard repo agents edit (+ its tests)
│   ├── tasks/                 traps, templates, reference patches
│   ├── gates/                 G1..G9, funnel
│   ├── sandbox/               Docker runner, agent adapters, fake agents
│   ├── oracles/               code oracle, reading oracle, questions
│   ├── report/                attribution, metrics, CIs
│   └── cli.py                 generate | validate | evaluate | report
├── data/
│   ├── tasks/                 task JSONL, patches, images
│   └── cache/                 cached model responses
├── reports/                   funnel.json  results.json  attribution.json  audit.md
├── src/                       Next.js app (App Router, TypeScript, Tailwind)
│   └── app/                   pages listed in section 3.11
├── Dockerfile                 sandbox image
├── Makefile                   make demo | make test
└── README.md
```

## 6. Determinism and reproducibility

| Source of nondeterminism | Control |
|---|---|
| Random data | Seeded generator; dataset hash recorded |
| Library versions | Pinned in `requirements.txt` and the Dockerfile |
| Rendering differences | Fixed backend, DPI, fonts and figure size; image hash recorded |
| Model outputs | Temperature 0, cached by (model, prompt hash, image hash); note that providers may still vary |
| Timestamps / timezones | Fixed in the dataset; no wall-clock dependence in tests |

## 7. Security and safety

- Agent-written code runs only inside Docker with no network access and resource limits.
- API keys stay out of the sandbox and out of the repo (`.env`, git-ignored).
- The dataset is fully synthetic; no real customer data is used.

## 8. Deeper design decisions (from research, see [research.md](./research.md))

### 8.1 Figure contract and extraction
- The demo repo exposes one function: `build_chart(df, spec) -> matplotlib.figure.Figure`. The agent may implement it any way it likes, but it must return a `Figure`.
- A **trusted wrapper** (ours, outside the agent's reach) imports the function, runs it on the task dataset, and writes two files: `figure.png` (fixed size, DPI and backend) and `figure_extract.json`.
- `figure_extract.json` is produced **inside the container** and holds plain data only, so the host never unpickles anything:

```json
{
  "axes": [{
    "xlabel": "Region", "ylabel": "Revenue (INR)", "title": "…",
    "xscale": "linear", "yscale": "linear", "ylim": [0, 120],
    "lines": [{"label": "North", "xy": [[1, 100], [2, 98]]}],
    "bars":  [{"label": "North", "x": 0, "height": 100}],
    "secondary_axis": false, "legend": ["North", "South"]
  }]
}
```
- Extraction uses `Line2D.get_xydata()`, `ax.patches` + `Rectangle.get_height()`, axis limits and scales, and walks `ax.get_children()` for collections (e.g. `LineCollection`), since `ax.get_lines()` misses them.
- **The extractor is tested first**: planted plots with known values, one per chart type, must round-trip exactly before any agent output is judged.

### 8.2 Two-container isolation (agent cannot see the hidden tests)
```
Container A (agent):   repo at task start  ->  agent edits  ->  patch.diff out
                       no hidden tests, no ground truth, no network
Container B (judge):   fresh repo + patch.diff + hidden tests + ground truth
                       runs wrapper -> figure.png + figure_extract.json -> oracles
```
- The agent never has access to the hidden tests or the truth file, so it cannot read them or edit them.
- Container B starts from a clean image, so an agent cannot leave behind files that affect the judge.
- The patch is applied with a strict allow-list: only files under the agent-editable folder are accepted.

### 8.3 Agent harness
- Coding models run through a bash-only agent such as **mini-swe-agent** inside Container A (it works with any model, so the comparison stays fair across providers). Alternative: Inspect AI solvers and sandboxes.
- Every run records: model, prompt hash, step count, token usage, cost, wall-clock time, final patch.
- Hard limits per attempt: max steps, max cost, wall-clock timeout.
- **Fake agents** (perfect and do-nothing) go through the identical path, so harness bugs show up for free.

### 8.4 Test design rules (fair tasks)
| Rule | Reason |
|---|---|
| Hidden tests check **outputs** (plotted series, axis state, design rules), never function names, internals or specific libraries calls | Over-specified tests reject valid solutions, a documented problem in public coding benchmarks |
| Tolerances are explicit per trap (e.g. exact for counts, 1e-6 relative for sums) | Avoid failing on float noise |
| Gate G6: anything the tests need must be in the description or the repo | Underspecified tasks |
| Gate G10: 2-3 independently written correct solutions must all pass | Catches over-specification |
| Traps are procedural code; any LLM-written wording is cached and hashed | Repeatable tasks |

### 8.5 Reading-oracle ablation (three conditions)
| Condition | Input to the vision model | What it isolates |
|---|---|---|
| A | Image only | Realistic reading |
| B | Image + the extracted data table | Whether extra data fixes it |
| C | Table only (text-only model) | The reasoning ceiling without vision |

If A fails and C succeeds, the fault is visual. If C also fails, it is a reasoning failure. This builds on a published finding that table-first answering helps on misleading charts.

### 8.6 Data and state flow
- The pipeline is **resumable**: every stage writes its output keyed by task id and attempt id, so a crash does not lose a run.
- A single `runs/<run_id>/manifest.json` records seeds, versions, hashes and the command used, which is what makes a result reproducible.
- Model responses are cached on disk by (provider, model, prompt hash, image hash) so re-runs are free and repeatable.

### 8.7 Failure handling
| Failure | Handling |
|---|---|
| Agent code crashes or times out | Label `no_chart`; counted separately from the three failure buckets |
| Function returns the wrong type | Label `contract_violation` |
| Extractor can't read a figure (unsupported artist) | Label `extract_error`; flag for review, never silently pass |
| Provider API error | Retry with backoff; mark `infra_error` and exclude from scores |

Excluded and unlabelled cases are reported, not hidden.

## 9. Extension points

| Extension | Where it plugs in |
|---|---|
| New trap | Add a module in `factory/tasks/traps/` with generator, reference patch and detector |
| New chart type | Add a spec in `demo_repo` and an extractor in the code oracle |
| New model provider | Add an adapter in `factory/sandbox/adapters/` |
| plotly support | A second extractor in the code oracle |
| Data flywheel | Feed failure clusters back into the task generator to produce targeted training tasks |
