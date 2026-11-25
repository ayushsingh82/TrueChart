# TrueChart: Build Plan

Companion docs: [idea.md](./idea.md) (the pitch and rationale), [architecture.md](./architecture.md), [tools.md](./tools.md).

**Deadline:** 6 Dec 2026, 11:59 PM IST. Target submission: afternoon of 6 Dec.
**Today:** 26 Nov 2026. That leaves 10 working days.

---

## 1. Goal

Ship one command that, from a seed, generates validated chart-building tasks, runs AI agents on them, verifies results with code oracles, labels each failure (**wrote wrong / designed misleadingly / read wrong**), and shows the results in a dashboard.

## 2. Definition of done

| # | Requirement | Evidence |
|---|---|---|
| 1 | `make demo` (or one script) runs generate -> validate -> evaluate -> report from a seed | Terminal recording |
| 2 | 30-50 validated tasks exist as JSONL, with images and patches | `data/tasks/` |
| 3 | Same seed reproduces identical tasks (hash match) | Repeatability test output |
| 4 | Validation funnel is reported with rejection reasons | `reports/funnel.json` and dashboard page |
| 5 | At least 2 coding agents/models and 2 vision models are scored | `reports/results.json` |
| 6 | Per-trap failure attribution table with 95% confidence intervals | Dashboard + README |
| 7 | Human audit of ~30 tasks with an agreement number | `reports/audit.md` |
| 8 | Dashboard deployed or runnable locally with one command | `npm run dev` |
| 9 | 3-minute demo video and a short writeup | Submission files |

## 3. Scope tiers

| Tier | Contents | Rule |
|---|---|---|
| **Must** | 4 traps, 2 chart types (grouped bar, line), matplotlib only, code oracle, reading oracle, gates G1-G5, 2 coding models, 2 vision models, funnel, attribution table, README | Everything here ships |
| **Should** | 8 traps, gates G6-G9, dashboard polish, third model | Only after Must is working end to end |
| **Could** | plotly support, repo-vs-public ranking comparison, data flywheel (small fine-tune) | Only if Must and Should are finished by 4 Dec |

## 4. Work breakdown

Owners are placeholders; fill in once team size is known.

| ID | Workstream | Tasks | Owner |
|---|---|---|---|
| W1 | **Dataset + truth** | Seeded synthetic business dataset (orders, refunds, regions, currencies, timestamps); ground-truth aggregation functions; dataset hash | TBD |
| W2 | **Demo repo** | Small dashboard repo the agents will edit (pandas + matplotlib), with existing tests | TBD |
| W3 | **Task generator** | Task schema, trap library, requirement templates, reference patches, visible and hidden tests | TBD |
| W4 | **Oracles** | Code oracle (extract plotted series, design checks), reading oracle (question generation and scoring), decision-flip metric | TBD |
| W5 | **Gates** | G1-G9, funnel report, dedupe by canonical task hash | TBD |
| W6 | **Sandbox + agents** | Docker runner (no network), agent adapters (Claude, OpenAI, Gemini or open model), timeouts, logging, cost tracking | TBD |
| W7 | **Analysis** | Failure attribution, per-trap tables, Wilson 95% CIs, JSON reports | TBD |
| W8 | **Dashboard (Next.js)** | Funnel page, results table, attribution chart, task explorer (code diff / chart / truth vs model), live run view | TBD |
| W9 | **Packaging** | README, Docker one-command run, demo video, writeup | TBD |

## 5. Day-by-day schedule

| Date | Milestone | Done when |
|---|---|---|
| **Thu 26 Nov** | Setup | Repo scaffolded, docs written, track-fit email sent to organisers, API keys checked |
| **Fri 27 Nov** | W1 + W2 | Seeded dataset generates; demo repo has one working chart and passing tests; ground truth reproducible |
| **Sat 28 Nov** | W3 part 1 | Task schema fixed; 3 traps with reference patches and tests; first task passes G1 and fails G2 as expected |
| **Sun 29 Nov** | W4 | Code oracle extracts series from a matplotlib figure; design checks (baseline, units, dual axis); gates G1-G5 run in a script; first funnel numbers |
| **Mon 30 Nov** | W6 | Docker sandbox runs a coding agent on a task end to end; logs saved |
| **Tue 1 Dec** | W4 part 2 | Reading oracle with question generation; one vision model scored; attribution labels computed |
| **Wed 2 Dec** | W3 part 2 | Remaining traps (up to 8); second coding agent; **AMA: confirm track fit and submission format** |
| **Thu 3 Dec** | Full run + W8 start | 30-50 tasks x all models; results JSON; dashboard skeleton reading the JSON |
| **Fri 4 Dec** | W5 + W7 | Gates G6-G9, human audit, repeatability test, CIs; dashboard pages finished |
| **Sat 5 Dec** | W9 | README, demo video, writeup, deploy; fix anything the video exposed; buffer |
| **Sun 6 Dec** | Submit | Final check, submit by afternoon |

**Checkpoints (stop and cut scope if missed):**

| Checkpoint | If missed |
|---|---|
| End of 29 Nov: code oracle works on one trap | Drop to 3 traps; drop plotly |
| End of 1 Dec: one agent + one vision model scored end to end | Drop the second vision model |
| End of 3 Dec: full run finished | Cut tasks to 30; skip Should tier |
| End of 4 Dec: dashboard shows real results | Ship the results as static pages and a README table |

## 6. First-day checklist (26 Nov)

- [ ] Send the track-fit question to support@hack2skill.com
- [ ] Confirm team size and owners for W1-W9
- [ ] List which API keys exist (coding agents, vision models) and set a spending cap
- [ ] Pick the demo repo approach (own small app, since it matches the statement's shopping-app style example)
- [ ] Register on Hack2skill (deadline 6 Dec, free)
- [ ] Create a private GitHub repo and push the scaffold
- [ ] Decide Python and Node versions and pin them

## 7. Test and validation strategy

| What | How |
|---|---|
| Ground truth correctness | Unit tests for every aggregation; cross-check against a second implementation (SQL via DuckDB or SQLite) |
| Oracle correctness | Planted-bug fixtures: known-wrong figures must be flagged; known-good figures must pass |
| Task validity | Gates G1-G9 (see idea.md section 8) |
| Determinism | Same seed gives identical dataset hash, task hash and rendered image hash |
| Agent harness | A fake "perfect agent" (applies the reference patch) must score 100%; a fake "do-nothing agent" must score 0% |
| Human audit | Review 30 random tasks and report the agreement |

The perfect-agent and do-nothing-agent runs are cheap and catch most harness bugs before spending money on real models.

## 8. Cost control

- Run everything first with the perfect and do-nothing fake agents (free).
- Start real models on 5 tasks, then 20, then the full set.
- Cache every model response by (model, prompt hash, image hash).
- Set a hard spending cap per provider.
- Check current provider pricing before the full run, and record the final cost in the report.

## 9. Demo plan (3 minutes)

| Time | Content |
|---|---|
| 0:00-0:30 | Priya's story: the chart that passes tests but lies |
| 0:30-1:15 | Live task: agent edits the repo, tests pass, the chart is wrong |
| 1:15-2:00 | Split screen: code diff / chart / truth vs model answer; decision flip highlighted |
| 2:00-2:30 | Attribution table and funnel (what was rejected and why) |
| 2:30-3:00 | One command re-runs from a seed, same result; what's next |

## 10. Risks

| Risk | Mitigation |
|---|---|
| Track fit unclear | Email now; fall back to Coding with visual as a validation layer |
| Extracting series from matplotlib figures is brittle | One library only; test on planted fixtures first |
| Agents time out or behave erratically in the sandbox | Per-task timeout, retries, log everything, perfect-agent test |
| API cost or rate limits | Caching, caps, small pilot runs |
| Scope creep | Checkpoints in section 5; Could tier is off by default |
| Results do not match the hypothesis | Report honestly; any attribution pattern is still a finding |
| Last-day failures | Submit the afternoon of 6 Dec; freeze features on 5 Dec |

## 11. Open questions

1. Team size and owners
2. Available model API keys and budget
3. Can one submission cover both tracks?
4. Which demo repo do we use?
5. Do we have any real charts and datasets to sanity-check the synthetic results?
