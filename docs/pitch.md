# TrueChart: Pitch

Companion docs: [research.md](./research.md) (prior art and what we can honestly claim), [idea.md](./idea.md), [plan.md](./plan.md).

## 1. The one-liner

> Models already misread tricky charts, and they also write the code that makes them. TrueChart tests the whole chain on the same ground truth and tells you which link broke.

Shorter, for a title slide:

> Where does the truth leak between data and decision?

## 2. What the judges score and what we show

| Criterion | Weight | The one thing we show | Where in the demo |
|---|---|---|---|
| Working implementation | 25% | One command: generate, validate, run agents, verify, report | Live run, with a recorded backup |
| Accuracy & validation | 25% | Two oracles, the funnel, the planted-bug tests of the oracle itself, the fair-task gates | Funnel slide |
| Meaningful variation | 20% | Trap x seed x chart x wording, with a measured unique-task rate | Variation slide |
| Originality & engineering | 15% | Three-way failure attribution on the same ground truth | Attribution slide |
| Practical impact & clarity | 15% | Priya's story and a table a finance team could act on | Opening and closing |

## 3. Structure (3 minutes; adjust to the real slot)

The hackathon advice we found suggests a short problem section and a longer solution section, so the story takes about 30 seconds.

| Time | Beat | Content | Visual |
|---|---|---|---|
| 0:00-0:30 | **Problem** | Priya's Monday dashboard: tests pass, chart renders, the board reads "revenue collapsed" | Two-panel: honest vs truncated chart |
| 0:30-0:50 | **Gap** | "Models misreading charts is known. Nobody checks the chain end to end." (cite Misleading ChartQA) | One slide, three links in a chain |
| 0:50-1:40 | **Live demo** | One task: the agent edits the repo, tests pass, chart is wrong; show truth vs the vision model's answer | Split screen: diff / chart / truth |
| 1:40-2:20 | **Evidence** | Funnel (how many tasks were rejected and why) and the attribution table | Two charts |
| 2:20-2:45 | **Reliability** | One command re-runs from a seed with the same hashes; perfect agent scores 100%, do-nothing agent scores 0% | Terminal |
| 2:45-3:00 | **Close** | What teams can do with it, and what we'd build next | Single line plus link |

## 4. The story, in three versions

| Length | Version |
|---|---|
| 10 seconds | "AI writes your dashboard code and AI reads your dashboard. We test both, against the truth, and show where it lies." |
| 30 seconds | Priya's story (see idea.md section 2) in three sentences |
| 2 minutes | Priya's story, then the gap, then the demo |

## 5. Honest claims (say these)

| Say | Don't say |
|---|---|
| "Prior work shows models misread misleading charts. We test whether they also *build* them, and which link fails." | "We discovered models fall for truncated axes." |
| "As far as we found, no benchmark checks the plotted numbers against ground truth for aggregation traps." | "No one has ever done this." |
| "Every task is verified by code, not by an LLM." | "Our benchmark is perfect." |
| "Here is our rejection rate and why." | Hide the failures of the factory |
| "Results come from N tasks and M models; here are the confidence intervals." | Claim general conclusions from small samples |

## 6. Expected questions and answers

| Question | Answer |
|---|---|
| "Isn't this just ChartQA?" | ChartQA-style work tests reading. We also test the code that builds the chart and attribute each failure to writing, design or reading. |
| "Why should we trust the oracle?" | We test the oracle itself with planted-bug fixtures, a perfect agent (100%) and a do-nothing agent (0%), and cross-check ground truth with a second SQL implementation. |
| "How do you know a task is fair?" | Gates: reference passes, trap fails, spec sufficiency, 5x flake check, and alternative valid solutions must also pass. This addresses the over-specified-test problem found in public coding benchmarks. |
| "Are results repeatable?" | Seeded data, pinned environment, cached model outputs, hash checks on dataset, task and image. |
| "Is it only for matplotlib?" | The oracle is built for matplotlib first; the extractor is a plug-in, and plotly is the planned next one. |
| "What would a company do with it?" | Run it on their own dashboard repo before trusting an agent, and re-run after each model upgrade. |
| "What did you find?" | Report the real attribution table. If the pattern is weak, say so and say what we learned. |

## 7. Demo checklist

- [ ] Record a full backup run (video) before the final day
- [ ] Pre-select 3 tasks: one where the agent fails in writing, one in design, one in reading, so the demo always shows a clear example
- [ ] Remove any step that depends on slow network calls during the live demo; use cached model outputs
- [ ] Rehearse once with someone outside the team who has never seen it
- [ ] Put the three failure buckets in one colour scheme used across slides, charts and the dashboard
- [ ] Keep the final slide to one line, the repo link and the team

## 8. Visuals to prepare

| Visual | Purpose |
|---|---|
| Honest vs truncated chart side by side (same data) | Opening hook |
| Chain diagram: prompt -> code -> chart -> reading -> decision, with three red marks | The gap |
| Split screen: code diff / chart / truth vs model | Live demo |
| Funnel (generated -> G1 -> ... -> kept) | Validation evidence |
| Attribution stacked bar per trap | Main result |
| Terminal: one command, same hashes on re-run | Reliability |

## 9. Submission writeup outline (about one page)

1. Problem and Priya's story
2. Prior work and our gap (2-3 sentences, cite the papers)
3. Method: factory, traps, two oracles, gates
4. Results: funnel, attribution table with confidence intervals, cost
5. Limitations: synthetic data, one chart library, N models, results may differ on real dashboards
6. Reproduce: one command, versions, seeds
