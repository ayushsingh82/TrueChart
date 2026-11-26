# TrueChart: Research Notes

Researched 26 Nov 2026 with web search. I read search summaries, not the full papers, so **verify any number or claim before putting it in the submission.** Companion docs: [idea.md](./idea.md), [pitch.md](./pitch.md), [architecture.md](./architecture.md), [tools.md](./tools.md).

## 1. What already exists (prior art)

### 1.1 Reading misleading charts (the visual half)

| Work | What it is | Numbers (from search summaries) |
|---|---|---|
| [Misleading ChartQA](https://arxiv.org/html/2503.18172v5) | Benchmark for whether multimodal LLMs detect and reason about misleading charts | 3,026 examples, 21 misleader types, 10 chart types, 24 models tested |
| [Protecting MLLMs against misleading visualizations](https://arxiv.org/html/2502.20503v4) (ACL 2026) | Smaller misleading-chart set; tests fixes | 143 instances, 17 misleader types; accuracy on misleading charts drops on average to a random baseline; **extracting the underlying table and answering with a text-only LLM improved accuracy by 15.4 to 19.6 points** |

**Implication:** "Vision models get fooled by truncated or inverted axes" is already published. We must not claim it as our discovery. We can reuse the finding as a design input (see the table-first ablation in section 3).

### 1.2 Generating plotting code (the coding half)

| Work | What it tests | Evaluation style (from snippets) |
|---|---|---|
| [PandasPlotBench / Drawing Pandas](https://arxiv.org/html/2412.02764v2) | 501 plotting tasks from the matplotlib gallery; matplotlib, seaborn, plotly | Execution plus visual comparison |
| [PlotGen-Bench](https://arxiv.org/html/2601.11525) | Plot-to-code across 28 plot types and several libraries | Automatic checks plus a VLM judge |
| [PlotCraft](https://arxiv.org/pdf/2511.00010v2) | 1k tasks from raw Kaggle data; models struggle with multi-subplot figures | Execution and fidelity |
| [RealChart2Code](https://arxiv.org/pdf/2603.25804) | Complex real-world chart tasks | Human evaluation plus quantitative scoring |

**Implication:** these benchmarks mostly judge whether the picture looks right or matches a reference plot. From the snippets, I did not see an oracle that checks the plotted numbers against ground truth, or one that plants **aggregation and design traps** (mean of means, timezone buckets, mixed currencies). That is our gap, but confirm it by reading at least PandasPlotBench's scoring section before claiming it.

### 1.3 Generating coding tasks at scale (the factory half)

| Work | What it is | Numbers |
|---|---|---|
| [SWE-smith](https://arxiv.org/abs/2504.21798) | Takes a Python repo, builds an execution environment, generates hundreds to thousands of task instances that break existing tests; uses LM-based and procedural bug generation; execution-based validation | 50k instances from 128 repos; authors report 40.2% on SWE-bench Verified for a 32B model trained on it |

**Implication:** our task factory is in the same family. Two things to borrow: (a) **procedural** task generation is deterministic and reproducible (our traps are procedural), and (b) validate every candidate by execution. We differ in domain (charts) and in having a visual and numeric oracle.

### 1.4 Why task validity matters

OpenAI audited SWE-bench Verified and found [underspecified task statements and tests that reject functionally correct solutions](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/). Per the search summary, OpenAI stopped reporting that benchmark, and an audit of SWE-Bench Pro estimated a large share of broken tasks. Epoch AI's [benchmark review](https://epoch.ai/benchmarks/swe-bench-verified/review) also rated it flawed.

**Implication:** a task factory that *proves* its tasks are fair is valuable. Our gates G6 (spec sufficiency) and a new gate for alternative valid solutions (section 3) answer this directly. This is the strongest argument for the "Accuracy & validation" criterion (25%).

## 2. Our position

| Claim | Safe to make? |
|---|---|
| "Vision models misread misleading charts" | **No.** Already published. Cite it. |
| "AI-generated plotting code can be wrong" | **No**, not as a discovery. |
| "No one tests the whole chain from prompt to code to chart to reading to decision against known ground truth" | **Yes, as long as we phrase it carefully** ("we found no benchmark that does X and Y together"). |
| "Our factory generates traps in aggregation and design, not just rendering" | **Yes**, after the PandasPlotBench check. |
| "Failure attribution: wrote wrong / designed misleadingly / read wrong" | **Yes.** This is the new contribution. |
| "Every task is verified by execution oracles and proven fair by gates" | **Yes**, if we implement and report the gates. |

**One-sentence positioning:** *"Prior work shows models misread tricky charts and misplot data separately. TrueChart is the first factory (as far as we found) that tests the whole chain on the same ground truth and says which link broke."*

## 3. Design changes this research suggests

| # | Change | Why |
|---|---|---|
| 1 | **Table-first reading ablation:** run the reading oracle in three conditions: (a) image only, (b) image plus the extracted data table, (c) table only | The ACL 2026 paper found table-first answering helps. Our code oracle already extracts the table, so the ablation is cheap and tells us how much of "read wrong" is a vision problem. |
| 2 | **Alternative-valid-solution gate (G10):** write 2-3 independent correct implementations (e.g. groupby vs pivot vs SQL) and require the hidden tests to accept all of them | Directly addresses the over-specified-tests failure found in the SWE-bench audit. |
| 3 | **Output-level tests only:** hidden tests check the plotted series and design rules, never function names or internal structure | Same reason; makes tests robust to different valid solutions. |
| 4 | **Procedural traps, frozen LLM wording:** trap injection is deterministic code; any LLM-written requirement wording is cached and hashed | Keeps tasks repeatable, which the statement asks for. |
| 5 | **Use an existing agent harness:** run coding models through [mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent) in Docker | It is a bash-only agent of about 100 lines that needs no tool-calling support, so it works with any model and keeps the comparison fair across providers. |
| 6 | **Consider Inspect AI** as the eval framework | [Inspect](https://inspect.aisi.org.uk) (MIT licence, from the UK AI Security Institute) gives datasets, solvers, scorers and Docker sandboxes. Using it adds credibility but also a learning curve; decide on day 1. |

## 4. How to extract plotted data from matplotlib (build notes)

From the matplotlib-extraction search (low-quality sources; verify against the matplotlib docs):

| What | How |
|---|---|
| Line data | `Line2D.get_xydata()` or `get_xdata()` / `get_ydata()`, from `ax.get_lines()` |
| Bar heights | `ax.patches` are `Rectangle` objects; use `get_height()` and `get_x()` |
| Lines drawn as collections | `ax.get_lines()` will be empty for `LineCollection`; walk `ax.get_children()` |
| Axis state | `ax.get_ylim()`, `ax.get_yscale()`, `ax.get_ylabel()`, secondary axes via `ax.get_shared_x_axes()` or sibling axes |

**The search found no source on testing this approach, so test it ourselves:** build small plots with known values and assert the extractor returns exactly those values, for every chart type we support, before using the oracle on agent output.

## 5. Pitch research (hackathon advice)

From generic hackathon sources (mixed quality and date; none specific to AI evaluation):

- Judges reward understanding. A confusing demo of a strong project loses to a clear demo of a simpler one. Remove every stall point.
- Record a backup demo video. Live demos fail.
- Rehearse in front of people who resemble the judges.
- Pitches are short (2-5 minutes). One source suggests spending less time on the problem than the solution, closer to 30% problem and 70% solution.
- Cover every judging criterion explicitly, not just one.

See [pitch.md](./pitch.md) for the structure built from this.

## 6. Open items to verify

- [ ] Read the scoring section of PandasPlotBench to confirm it does not check plotted values against ground truth
- [ ] Skim Misleading ChartQA's misleader taxonomy and reuse its names for our traps where they overlap, so judges see we know the literature
- [ ] Check which of the 21 misleader types are reproducible with code (truncated axis, inverted axis, dual axis, log scale, cherry-picked range)
- [ ] Decide mini-swe-agent vs a hand-rolled runner vs Inspect AI
- [ ] Re-confirm the SWE-bench audit claims from OpenAI's own page before quoting any number

## Sources

- [SWE-smith: Scaling Data for Software Engineering Agents](https://arxiv.org/abs/2504.21798)
- [OpenAI: why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)
- [Epoch AI: SWE-bench Verified review](https://epoch.ai/benchmarks/swe-bench-verified/review)
- [Misleading ChartQA](https://arxiv.org/html/2503.18172v5)
- [Protecting MLLMs against misleading visualizations](https://arxiv.org/html/2502.20503v4)
- [Drawing Pandas (PandasPlotBench)](https://arxiv.org/html/2412.02764v2)
- [PlotGen-Bench](https://arxiv.org/html/2601.11525)
- [PlotCraft](https://arxiv.org/pdf/2511.00010v2)
- [RealChart2Code](https://arxiv.org/pdf/2603.25804)
- [mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent)
- [Inspect AI](https://inspect.aisi.org.uk)
- [JetBrains: how to win a hackathon, notes from the judging table](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/)
- [Hackathon demo and presentation tips (reskilll)](https://blogs.reskilll.com/hackathon-demo-presentation-tips-pitch-3-minutes-win-2026/)
