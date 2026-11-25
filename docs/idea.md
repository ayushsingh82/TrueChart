# Innodata AI Hackathon: TrueChart

**Working title:** TrueChart: where does the truth leak between data and decision?
**Event:** Innodata AI Hackathon 2026 (Hack2skill), Grand Finale in New Delhi, 20 Dec 2026
**Deadline:** 6 Dec 2026, 11:59 PM IST (aim to submit the afternoon of 6 Dec)
**Prize pool:** ₹10L (1st ₹5L, 2nd ₹3L, 3rd ₹2L)
**Team size:** 1-4
**Tracks:** Coding Task Factory (primary) + Visual Task Factory (validation layer). See "Track strategy" below.

---

## 1. One-line pitch

> Before you let AI build and read your business charts, TrueChart tells you exactly where it will lie to you.

## 2. The real problem (the story)

Priya works in finance. Every Monday she asks an AI agent: *"Update our sales dashboard with last week's revenue by region."*

The agent edits the repo. The chart renders and looks fine, so she sends it on. Her boss asks a second AI to summarize the dashboard for the board.

Two failures, neither visible:

1. **The agent wrote it wrong.** It averaged daily averages instead of computing the weighted total, so busy days count the same as quiet ones.
2. **The chart designs it misleadingly.** The y-axis starts at 90, so a 2% dip looks like a crash. The summarizing AI reads it and writes "revenue collapsed in the North".

The board decides on a false story. "Tests pass" and "chart renders" were both true the whole time.

**The gap:** nobody tests the whole chain *prompt -> code -> chart -> reading -> decision* against known ground truth. Public benchmarks test one side at a time, and none of them test against *your* codebase.

## 3. What we build

A **reusable factory** that:

1. Takes an existing analytics/dashboard codebase (Python: pandas + matplotlib/plotly).
2. Generates a seeded synthetic business dataset, so the true answers are known and reproducible.
3. Generates coding tasks ("add chart X") with a **hidden trap**, a reference solution and tests.
4. Lets AI coding agents attempt each task in a sandbox.
5. Renders the resulting chart and has vision models answer questions about it.
6. Verifies everything with **code oracles, not LLM judges**.
7. Labels every failure as one of: **wrote wrong / designed misleadingly / read wrong**.

## 4. Track strategy (how we show both tracks)

The hackathon lists two separate challenges. Our framing:

| Statement requirement | How TrueChart satisfies it |
|---|---|
| **Coding:** pipeline that generates tasks from an existing codebase | Tasks come from a dashboard repo: requirement + trap + reference patch |
| **Coding:** reference implementations and tests validate each task | Each task has a reference solution, visible tests and hidden tests; run in Docker |
| **Coding:** evidence of different, reliable, repeatable challenges | Seeded datasets, validation funnel, 5x flake check, uniqueness stats |
| **Visual:** synthetic images and visual questions | Charts rendered from known data; questions generated from the dataset |
| **Visual:** independently verified answers | Answers come from the dataset, never from an LLM |
| **Visual:** reveals where multimodal AI succeeds or struggles | Per-trap failure map and the three-way attribution |

**Primary submission:** Coding Task Factory, with chart reading used as a second, independent verification layer.
**Pitch line for the Visual track:** the same pipeline also works as a Visual Task Factory, since each rendered chart is a synthetic image with verified Q&A.

**ACTION:** email support@hack2skill.com (or ask at the 2 Dec AMA): *"Can a single submission address both challenges, or must we pick one?"* Do this early. If one track only, submit under Coding.

## 5. The two oracles (how answers are verified)

| Oracle | How it works | Catches |
|---|---|---|
| **Code oracle** | Open the finished figure object, extract the plotted series (line data, bar heights) and compare with the ground-truth aggregation from the dataset. Run design-rule checks: zero baseline on bar charts, labelled units, no unlabelled dual axis. | Wrote wrong; designed misleadingly |
| **Reading oracle** | Send the rendered PNG to a vision model with questions ("Which region is highest?", "Did Q3 rise or fall?"). Compare to the dataset's answer. | Read wrong |
| **Decision-flip metric** | Check whether an error would change the conclusion (top region, up vs down). | Errors that matter |

No human labels. No LLM judges.

## 6. Failure attribution (the headline output)

| Bucket | Meaning | Example |
|---|---|---|
| **Wrote wrong** | The plotted numbers don't match the truth | Mean of means: North shows 91 instead of 98 |
| **Designed misleadingly** | Numbers are right, but the design distorts them | Axis starts at 95, so a 2% dip looks like a crash |
| **Read wrong** | Chart is correct, but the vision model misreads it | Says South > North when North is bigger |

Final report format (illustrative numbers only, real results come from runs):

| Trap | Wrote wrong | Designed misleadingly | Read wrong |
|---|---|---|---|
| Mean of means | x% | x% | x% |
| Truncated axis | x% | x% | x% |
| Mixed currencies | x% | x% | x% |

The hypothesis is that the failure bucket depends on the trap, and the data may or may not support that. Report whatever comes out.

## 7. Trap catalog (variation)

| Trap | Why an AI might fall in | Detected by |
|---|---|---|
| Mean of means | Averaging group averages with unequal sizes | Series vs weighted aggregation |
| Truncated axis | Default or "pretty" axis starts above zero | Axis baseline check |
| Timezone / month boundary | Order at 23:50 on 31 Jan lands in the wrong month | Series vs correct bucketing |
| Refunds and nulls | Refunds ignored; NaNs break or skew the sum | Series vs truth |
| Mixed currencies | ₹ and $ added together | Series vs converted truth |
| Dual axis | Two scales imply false correlation | Design check (unlabelled dual axis) |
| Log vs linear | Unlabelled log axis | Axis scale and label check |
| Percent vs absolute | Share chart where raw values were asked for | Series type check |

**Variation space:** trap x dataset seed x chart type x requirement wording x region/product count. Dedupe by canonical task hash and report the unique rate.

## 8. Validation gates (accept a task only if all pass)

| Gate | Check |
|---|---|
| G1 | Reference solution passes the tests |
| G2 | Trap-injected solution fails the tests (the task is meaningful) |
| G3 | Existing repo tests still pass |
| G4 | Run 5 times with identical results (no flakiness) |
| G5 | Same seed produces the same dataset and the same task hash |
| G6 | Spec sufficiency: every symbol/behaviour the tests need is stated in the description or exists in the repo |
| G7 | Mutation check: injected bugs in the reference are caught by the tests |
| G8 | Dedupe: no two tasks test the same behaviour |
| G9 | Human audit of ~30 random tasks, report agreement |

Show a **funnel**: candidates generated -> passed G1 -> G2 -> ... -> kept.

## 9. Architecture

```
seed ──> dataset generator ──> ground truth (aggregations, answers)
                │
repo ──> task generator ──> task = {requirement, trap, reference patch, tests}
                │
                ▼
        sandbox (Docker, no network) ──> coding agent edits repo
                │
                ▼
          run code ──> figure object + rendered PNG
                │                    │
        code oracle              vision model ──> reading oracle
                └────────┬──────────┘
                         ▼
              failure attribution + metrics ──> report / dashboard
```

**Stack:** Python (generator, oracles, harness), pandas + matplotlib/plotly, Docker for sandboxing, a provider adapter layer for coding agents and vision models, a small React dashboard.

## 10. Task record (schema)

```json
{
  "id": "tc_000123",
  "seed": 42,
  "repo": "demo-dashboard",
  "requirement": "Add a chart comparing regional revenue across two quarters.",
  "trap": "mean_of_means",
  "chart_type": "grouped_bar",
  "reference_patch": "patches/tc_000123.diff",
  "tests": ["tests/test_series.py", "tests/test_design.py"],
  "hidden_tests": ["hidden/test_trap.py"],
  "questions": [
    {"q": "Which region has the highest Q2 revenue?", "answer": "North"}
  ],
  "difficulty": "medium"
}
```

## 11. Evaluation and metrics

- **Models:** 2-3 coding agents/models and 2-3 vision models (confirm which API keys are available).
- **Settings:** temperature 0, constrained answer format, fixed prompts.
- **Metrics:** pass rate per trap, failure bucket per trap, decision-flip rate, 95% confidence intervals, cost and latency.
- **Headline finding to look for:** whether the failure bucket depends on the trap.
- **Optional:** compare model rankings on our repo vs a public benchmark.

## 12. Demo (split screen, ~3 min)

| Left | Middle | Right |
|---|---|---|
| Code diff the agent produced | The rendered chart | Ground truth vs what the vision model said |

Script:
1. Show the dashboard task and the hidden trap.
2. The agent writes code and the tests "pass" (nothing visibly wrong).
3. Reveal the chart: the axis is truncated or the numbers are off.
4. Show the vision model misreading it, with the decision-flip highlighted.
5. Show the attribution table and the funnel (how many tasks were rejected and why).
6. One command re-runs everything from a seed, giving the same result.

## 13. Deliverables checklist

- [ ] Repo with README and a one-command run (Docker)
- [ ] 30-50 validated tasks as JSONL with images and patches
- [ ] Validation funnel report
- [ ] Results report with per-trap tables and confidence intervals
- [ ] Dashboard / demo UI
- [ ] Demo video (3 min)
- [ ] Short writeup: problem, method, evidence, limitations
- [ ] Human audit results (G9)

## 14. Schedule (26 Nov -> 6 Dec)

| Date | Deliverable |
|---|---|
| 26-27 Nov | Demo dashboard repo, seeded dataset generator, ground-truth aggregations |
| 28 Nov | Task schema, 3 traps, reference patches and tests |
| 29 Nov | Code oracle (extract series from figure, design checks), gates G1-G5 |
| 30 Nov | Sandbox runner + first coding agent end to end |
| 1 Dec | Reading oracle, vision model, attribution labels |
| 2 Dec | Remaining traps (up to 8), second agent. **AMA: ask the track question.** |
| 3 Dec | Full run (30-50 tasks x models), start dashboard |
| 4 Dec | Gates G6-G9, human audit, repeatability test |
| 5 Dec | README, demo video, polish, buffer |
| 6 Dec | Submit in the afternoon |

## 15. Scope control

| Must have | If time allows | Cut first |
|---|---|---|
| 4 traps, 2 chart types, code oracle, reading oracle, 2 models, funnel, attribution table, README | 8 traps, dashboard UI, mutation check, repo-vs-public ranking comparison | Data flywheel (fine-tuning), multi-library support |

**Stretch (only if the core works by 3 Dec):** turn failure clusters into targeted training tasks and show a small model improving on held-out traps.

## 16. Judging criteria mapping

| Criterion | Weight | Our evidence |
|---|---|---|
| Working implementation | 25% | One command generates, runs, verifies and reports |
| Accuracy & validation | 25% | Two oracles, 9 gates, funnel, human audit |
| Meaningful variation | 20% | Trap x seed x chart x wording, with a measured unique rate |
| Originality & engineering | 15% | Three-way attribution across the whole prompt-to-decision chain |
| Practical impact & clarity | 15% | Clear user story (finance/BI), concrete failure table |

## 17. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Track fit (two separate challenges) | Ask organisers early; fall back to Coding with visual as a validation layer |
| Scope too large | Cut list above; 4 traps x 2 chart types is already a complete demo |
| Extracting series from figures is brittle | Standardise on one library first (matplotlib), add plotly only if time allows |
| Vision model costs | Start with ~200 questions, scale after the pipeline works; check current pricing |
| Prior work exists (task mining, chart QA benchmarks) | Be upfront; our novelty is the whole-chain test and the three-way attribution |
| Hypothesis not supported by results | Report honestly; any finding about where failures occur is still useful |

## 18. Open questions

1. Team size and who owns what (generator / oracles / harness / UI)?
2. Which model API keys are available (coding agents, vision models)?
3. Can one submission cover both tracks? (ask organisers)
4. Which demo dashboard repo do we use: our own small shop/finance app, or an open-source one?
5. Do we have a few real charts and datasets to run a sim-to-real sanity check?

## 19. Alternatives considered (fallbacks)

| Idea | Track | Why it's the fallback |
|---|---|---|
| RepoProof (private benchmark from your own repo) | Coding | Safest fit for the Coding statement |
| SpatialQA (viewpoint reasoning in 3D scenes) | Visual | Best pure-visual demo, exact answers |
| ChartStress (chart design traps) | Visual | Fastest to build |
