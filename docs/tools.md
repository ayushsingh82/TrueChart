# TrueChart: Tools and Stack

Companion docs: [idea.md](./idea.md), [plan.md](./plan.md), [architecture.md](./architecture.md).

**Rule:** prefer boring, well-known tools. Time goes into the oracles and gates, not into fighting the stack.

Versions marked "installed" were checked on this machine on 26 Nov 2026. Versions marked "latest on npm" came from `npm view` on the same day. Anything marked "pin on day 1" has not been checked yet.

## 1. Dashboard (Next.js side)

| Layer | Tool | Version | Why | Alternative |
|---|---|---|---|---|
| Framework | Next.js (App Router) | 16.4.6 (installed) | Already scaffolded; static-friendly | Vite + React |
| UI runtime | React | 19.3.0 (installed) | Comes with Next | n/a |
| Language | TypeScript | ^5 (installed) | Typed report schemas | n/a |
| Styling | Tailwind CSS | 4.3.3 (installed) | Fast to build clean tables and layouts | CSS modules |
| Charts | Recharts | 3.11.1 (latest on npm) | Simple React bar and line charts for the attribution and results pages | visx, Chart.js |
| Schema validation | Zod | 4.6.7 (latest on npm) | Validate report JSON before rendering | Valibot |
| Code diff view | A small diff component (e.g. `react-diff-viewer-continued`, check version) | pin on day 1 | The task explorer needs a readable code diff | Plain `<pre>` with manual highlighting |

**Note:** this Next.js version ships its own docs in `node_modules/next/dist/docs/`, and the scaffold's `AGENTS.md` says its APIs differ from older versions. Read the relevant doc there before writing pages.

## 2. Factory (Python side)

| Layer | Tool | Why | Alternative |
|---|---|---|---|
| Language | Python 3 (3.14.6 installed; consider pinning to a version the scientific libraries fully support, pin on day 1) | pandas, matplotlib, pytest | n/a |
| Data | pandas | Dataset generation and aggregations | polars |
| Second truth implementation | DuckDB or SQLite | Cross-check each aggregation with SQL (gate for ground truth correctness) | n/a |
| Charts under test | matplotlib | Figure objects expose plotted data for the code oracle | plotly (Could tier) |
| Test runner | pytest | Visible and hidden tests, gate checks | unittest |
| CLI | Typer or argparse | `generate / validate / evaluate / report` commands | click |
| Schemas | Pydantic | Task and result models, JSON export | dataclasses + jsonschema |
| Hashing | hashlib (stdlib) | Dataset, task and image hashes for determinism | n/a |
| Stats | scipy or statsmodels (Wilson CI) or a short manual formula | 95% confidence intervals | manual implementation |
| Packaging | pip + `requirements.txt` with pinned versions | Reproducibility | uv |

## 3. Sandbox and execution

| Layer | Tool | Version | Why | Alternative |
|---|---|---|---|---|
| Isolation | Docker | 27.4.0 (installed) | No-network, resource-limited container per attempt | Podman |
| Orchestration | Python `subprocess` or the Docker SDK for Python | pin on day 1 | Simple run-and-collect | docker-py |
| Automation | Makefile | n/a | `make demo`, `make test` | Just, npm scripts |

## 4. Models and agents

Pick models at build time. Check each provider's current model list and pricing on the day you run.

| Role | Candidates | Notes |
|---|---|---|
| Coding agent / model | Claude (e.g. `claude-sonnet-5-5`, `claude-opus-5-5`), an OpenAI model, a Gemini model, optionally one open model | Use at least 2 providers so the results compare |
| Vision reader | Claude, an OpenAI vision model, a Gemini model | At least 2 |
| Fake agents | Perfect agent (applies the reference patch), do-nothing agent | Validate the harness for free |

### 4.1 Agent harness and eval framework (from research)

| Option | What it is | Pros | Cons | Verdict |
|---|---|---|---|---|
| [mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent) | Bash-only agent of about 100 lines from the SWE-bench/SWE-agent team; runs in Docker; needs no tool-calling support | Works with any model, simple to read, fair across providers | Version numbers and benchmark claims in search results varied; check the current README | **Recommended** for the coding agent |
| [Inspect AI](https://inspect.aisi.org.uk) | MIT-licensed eval framework from the UK AI Security Institute with datasets, solvers, scorers and Docker sandboxes | Credible, structured, 200+ example evals | Learning curve; adds a framework to learn in 10 days | Optional; decide on day 1 |
| Hand-rolled runner | Thin Python script around the Docker CLI and provider SDKs | Full control, no new framework | We own every bug | Use for orchestration around mini-swe-agent |

Recommended combination: **our own thin orchestrator + mini-swe-agent as the agent**, with the two-container isolation described in architecture.md section 8.2.

| Layer | Tool | Version | Why |
|---|---|---|---|
| Anthropic SDK (Node) | `@anthropic-ai/sdk` | 1.14.0 (latest on npm) | Only if any model calls happen from the dashboard side (not planned) |
| OpenAI SDK (Node) | `openai` | 7.64.0 (latest on npm) | Same as above |
| Python SDKs | `anthropic`, `openai`, `google-genai` | pin on day 1 | The factory runs the model calls |
| Response cache | Simple on-disk JSON/SQLite keyed by (model, prompt hash, image hash) | n/a | Saves money, makes re-runs repeatable |

Model calls happen in Python, not in the Next.js app, so the dashboard stays static and cheap to host.

## 5. Storage and data formats

| Data | Format | Location |
|---|---|---|
| Datasets | Parquet or CSV | `data/` |
| Tasks | JSONL plus `.diff` patches | `data/tasks/` |
| Rendered charts | PNG (fixed size and DPI) | `data/tasks/images/` |
| Reports | JSON | `reports/` |
| Cache | JSON files or SQLite | `data/cache/` |

No database server is needed. Files are enough and are easy to ship with the submission.

## 6. Dev and delivery

| Need | Tool |
|---|---|
| Version control | Git (repo initialised by the scaffold) plus a private GitHub repo |
| Lint and format | ESLint (installed) for TypeScript, Ruff for Python |
| Dashboard hosting | Vercel or any static host, reading committed report JSON |
| Demo video | Screen recorder of your choice (QuickTime, OBS) |
| Secrets | `.env` files, git-ignored; never inside the sandbox |
| Docs | Markdown in `docs/` |

## 7. Decisions to make on day 1

| Decision | Options | Recommendation |
|---|---|---|
| Python version | The installed 3.14.6, or an older one that the scientific libraries support well | Check that pandas and matplotlib install cleanly; if not, pin an older Python |
| Chart library | matplotlib only, or also plotly | matplotlib only for the Must tier |
| Truth cross-check | DuckDB or plain SQLite | Whichever installs without friction |
| Diff viewer | Library or hand-rolled | Hand-rolled if the library adds friction |
| Hosting | Local only or Vercel | Local first; deploy only after the core works |

## 8. What we are deliberately not using

| Skipped | Reason |
|---|---|
| A database server | Files are enough at this scale |
| A web backend for the factory | The factory is a CLI; the dashboard reads files |
| LLM-as-judge | Every answer must come from a code oracle |
| Heavy agent frameworks | A thin adapter per provider is simpler and easier to debug |
| Blockchain or wallets | Not relevant to this problem |
