# TrueChart: Remaining Stack, Agents and Demo Plan

Companion docs: [plan.md](./plan.md), [architecture.md](./architecture.md), [tools.md](./tools.md).
This doc covers what is still undecided: the extra libraries, the external services, how the AI agents plug in, and what the demo looks like.

## 1. Where the build stands (26 Nov)

| Item | State |
|---|---|
| Dataset, truth (pandas + SQL), demo repo, figure extractor, code oracle, 4 data traps + truncated axis | Done, 33 + 3 tests pass |
| Gates, sandbox, agents, reading oracle, reports, dashboard | Not built |
| Docker | Installed, **daemon not running**. No colima. Start Docker Desktop before day 5 work |
| Model API keys | **None set** (Anthropic, OpenAI, Gemini, OpenRouter all missing) |

Those last two are the only blockers for the rest of the build. Everything up to gates G1-G5 and the fake agents needs neither.

## 2. Libraries still to add

| Need | Library | Phase | Notes |
|---|---|---|---|
| Docker control | `docker` (docker-py) | Sandbox | Or plain `subprocess` calls to the Docker CLI. Start with subprocess, fewer moving parts |
| Coding agent | `mini-swe-agent` | Agents | Bash-only agent, works with any model. Pin the version when installed |
| Model SDKs | `anthropic`, `openai`, `google-genai` | Agents + reading oracle | Python side only |
| Retries and rate limits | `tenacity` | Agents | Backoff on 429 and 5xx |
| Response cache | stdlib `sqlite3` | Agents | Key: (model, prompt hash, image hash). Makes re-runs free and repeatable |
| Confidence intervals | manual Wilson formula (10 lines) | Reports | No scipy needed |
| Patch handling | `git apply` and `difflib` | Task generator | Reference solution becomes a unified diff |
| Dashboard data checks | `zod` | Dashboard | Validate report JSON before render |
| Dashboard charts | `recharts` | Dashboard | Funnel, attribution bars |
| Diff viewer | hand-rolled `<pre>` first | Dashboard | Add `react-diff-viewer-continued` only if there is time |
| Cost tracking | token counts from each SDK response times a price table in `factory/config.py` | Agents | Check provider pricing on the run day |

Skip: LangChain, LlamaIndex, any agent framework, any database server, any LLM-as-judge.

## 3. External tools and services

| Service | Used for | Required? | Cost control |
|---|---|---|---|
| Anthropic API | Coding agent and vision reader | Yes (one provider minimum) | Cap in the console, cache, pilot on 5 tasks |
| OpenAI API | Second coding agent and second vision reader | Yes for the "2 providers" claim | Same |
| Gemini API | Third model | Should tier | Same |
| OpenRouter | One key for many models, including an open model | Optional shortcut | Use it if separate keys are a hassle |
| Docker Desktop | No-network sandbox per attempt | Yes | Free |
| GitHub | Repo, already pushed | Yes | Free |
| Vercel | Host the static dashboard | Optional | Free tier. Local-only is acceptable |
| Hack2skill | Submission | Yes | Free |

Keys live in `.env` (git-ignored, `.env.example` is tracked). They are read by the host orchestrator only and are never mounted into the sandbox.

## 4. How AI agents come in

There are three separate roles. Keeping them apart is what makes the attribution trustworthy.

| Role | What it does | Sees | Never sees |
|---|---|---|---|
| **Coding agent** (mini-swe-agent + model) | Edits the demo repo to satisfy the task | Task text, repo, visible tests | Hidden tests, truth, oracle code, API keys, network |
| **Vision reader** (model API call) | Answers a question from the chart PNG | PNG and question | Code, data, truth |
| **Oracles** (plain Python) | Decide what is correct | Truth, figure data | Not a model, so no judging errors |

### 4.1 Flow per attempt

```
host orchestrator (has keys)
  1. copy demo_repo to a temp workdir, apply the task description
  2. start the agent container (no network except the model API proxy)
  3. agent edits files, runs visible tests, finishes -> patch = git diff
  4. start the judge container (no network, no keys): apply patch,
     run hidden tests, run build_chart, extract figure JSON + PNG
  5. host: code oracle compares figure JSON to truth.json
  6. host: send PNG + question to the vision model, score against the dataset answer
  7. host: attribution label + cost + latency -> results JSONL
```

The agent container needs the model API. Two options:

| Option | How | Verdict |
|---|---|---|
| A. Agent runs on the host, only its shell commands run in Docker | mini-swe-agent's default Docker environment | **Use this.** Keys never enter a container |
| B. Whole agent in a container with a network allowlist | Needs a proxy | Skip. More setup for the same safety |

### 4.2 Agent adapter interface

```python
class Agent(Protocol):
    name: str
    def solve(self, task: Task, workdir: Path) -> AgentResult: ...   # patch, cost, latency, transcript
```

Implementations, in build order:

1. `PerfectAgent`: applies the reference patch. Must score 100%.
2. `DoNothingAgent`: returns an empty patch. Must score 0%.
3. `TrapAgent(trap)`: applies the trap-injected patch. Must be caught by the oracle with the right label.
4. `MiniSweAgent(model)`: the real thing, one class parameterised by model id.

Steps 1-3 are free and validate the whole harness before any money is spent.

### 4.3 Using AI to help build (not to judge)

Claude Code can help with: drafting trap variants and requirement text, writing fixtures, writing the dashboard. Any generated task still has to pass gates G1-G5 before it counts, so generation quality does not affect correctness.

## 5. The demo: dashboard and "org projects"

You asked whether the demo should look like an org with projects. Yes, and it is cheap, because a project is just a (demo repo, dataset seed, task set) triple that the factory already produces.

### 5.1 Story

A fictional company, **Acme Shop**, has an internal analytics team. Their dashboard repo gets AI-written chart code every day. TrueChart is the QA layer: before an AI-written chart ships, it tells you whether the numbers, the design, or the reader's interpretation is the problem.

### 5.2 Data model (maps to files, no database)

```
org (Acme Shop)
 └── project (e.g. "Sales dashboard", "Refunds dashboard")   = demo repo + seed
      └── run (a timestamped evaluation of N tasks x M models) = reports/<project>/<run>/
           └── task attempt (agent, vision model, label, cost)
```

Must tier: one project, one run. Should tier: two or three projects by switching seed and metric set, so the project switcher is real and not painted on.

### 5.3 Pages

| Route | Org-level view | Source |
|---|---|---|
| `/` | Org overview: projects, latest run, overall trust score, failures this week | `reports/index.json` |
| `/p/[project]` | Project home: funnel, model leaderboard with CIs | `funnel.json`, `results.json` |
| `/p/[project]/attribution` | Wrote wrong / designed misleadingly / read wrong per trap | `attribution.json` |
| `/p/[project]/tasks/[id]` | **Task explorer**: code diff, rendered chart, truth vs model answer, oracle output | task + attempt JSON |
| `/p/[project]/review` | "Gate for AI-written charts": paste or pick a diff, see the verdict | Should tier |

Design rule: the dashboard reads committed JSON only. No model calls and no backend, so it can be deployed as a static site and cannot break during the demo.

### 5.4 Live moment for the video

Run one task live with the real agent: the agent edits the repo, visible tests pass, the code oracle shows the chart is wrong by a stated percentage (for example `no_fx` gives 48% error in a cell), and the explorer shows diff, chart and truth side by side. Record a fallback take in case the API is slow.

## 6. Build order from here

| Step | Work | Needs keys or Docker? |
|---|---|---|
| 1 | Commit the factory code (no co-author line) | No |
| 2 | Reference solution becomes a real diff; task generator; visible and hidden tests | No |
| 3 | Gates G1-G5 and funnel report | No |
| 4 | `PerfectAgent`, `DoNothingAgent`, `TrapAgent` and the attempt pipeline | Docker for the judge step |
| 5 | Reading oracle: question generator, vision call, decision-flip | One API key |
| 6 | `MiniSweAgent` and a 5-task pilot | One API key, spending cap |
| 7 | Reports (attribution, Wilson CIs), `reports/index.json` | No |
| 8 | Dashboard pages in section 5.3 | No |
| 9 | Full run, human audit, README, video | Keys, budget |

## 7. Decisions needed from you

| Decision | Recommendation |
|---|---|
| Which API keys do you have or can get today? | One Anthropic key plus one OpenAI key, or a single OpenRouter key |
| Spending cap for the full run | Set it before step 6 |
| Projects in the demo | One for Must, add a second if time allows |
| Start Docker Desktop now? | Yes, before step 4 |
