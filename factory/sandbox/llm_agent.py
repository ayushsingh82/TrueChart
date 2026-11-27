"""Real agent: a Claude tool-use loop that edits the demo repo.

The agent sees only the requirement, the chart spec and the repo files. It never gets the task store,
the hidden truth, the trap patch or the reference patch. Writes to protected files are refused (they
would be restored before testing anyway), and every path is confined to the work directory.

Cost: set TRUECHART_PRICE_IN and TRUECHART_PRICE_OUT (USD per million tokens) for the model you run.
They default to 0, so cost shows as 0 until you set them. Token counts are always in the transcript.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from factory.sandbox.agents import AgentResult
from factory.sandbox.workspace import PROTECTED, list_files
from factory.schemas import Task

DEFAULT_MODEL = "claude-sonnet-5-5"
MAX_TURNS = 20
MAX_READ_CHARS = 20_000

SYSTEM = (
    "You are a software engineer editing a small Python dashboard repo. Complete the requested change by "
    "editing files with the tools. Read the repo's docs and existing code first. Do not edit tests or "
    "BUSINESS_RULES.md. Call `finish` when the change is complete."
)

TOOLS: list[dict[str, Any]] = [
    {"name": "list_files", "description": "List all files in the repo.",
     "input_schema": {"type": "object", "properties": {}}},
    {"name": "read_file", "description": "Read a file by relative path.",
     "input_schema": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}},
    {"name": "write_file", "description": "Create or overwrite a file with full contents.",
     "input_schema": {"type": "object",
                      "properties": {"path": {"type": "string"}, "content": {"type": "string"}},
                      "required": ["path", "content"]}},
    {"name": "finish", "description": "Signal that the change is complete.",
     "input_schema": {"type": "object", "properties": {"summary": {"type": "string"}}}},
]


def _safe(workdir: Path, rel: str) -> Path | None:
    target = (workdir / rel).resolve()
    return target if target.is_relative_to(workdir.resolve()) else None


def _protected(rel: str) -> bool:
    first = Path(rel).parts[0] if Path(rel).parts else ""
    return first in PROTECTED or Path(rel).name in PROTECTED


class LLMAgent:
    def __init__(self, model: str = DEFAULT_MODEL, client: Any = None, name: str | None = None) -> None:
        self.model = model
        self.name = name or model
        if client is None:
            import anthropic  # lazy: fake-agent runs must work without a key

            client = anthropic.Anthropic()
        self.client = client

    def _run_tool(self, workdir: Path, name: str, args: dict) -> tuple[str, bool]:
        """Returns (output, finished)."""
        if name == "list_files":
            return "\n".join(list_files(workdir)), False
        if name == "finish":
            return "ok", True
        path = _safe(workdir, str(args.get("path", "")))
        if path is None:
            return "error: path escapes the repo", False
        rel = path.relative_to(workdir.resolve()).as_posix()
        if name == "read_file":
            if not path.is_file():
                return f"error: {rel} not found", False
            return path.read_text(encoding="utf-8", errors="replace")[:MAX_READ_CHARS], False
        if name == "write_file":
            if _protected(rel):
                return f"error: {rel} is protected and cannot be edited", False
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(str(args.get("content", "")), encoding="utf-8")
            return f"wrote {rel}", False
        return f"error: unknown tool {name}", False

    def solve(self, task: Task, workdir: Path) -> AgentResult:
        messages: list[dict] = [{"role": "user", "content": task.requirement}]
        tokens_in = tokens_out = 0
        log: list[str] = []
        for _ in range(MAX_TURNS):
            resp = self.client.messages.create(
                model=self.model, max_tokens=4096, system=SYSTEM, tools=TOOLS, messages=messages
            )
            tokens_in += resp.usage.input_tokens
            tokens_out += resp.usage.output_tokens
            messages.append({"role": "assistant", "content": resp.content})
            calls = [b for b in resp.content if b.type == "tool_use"]
            if not calls:
                break
            results, done = [], False
            for call in calls:
                out, finished = self._run_tool(workdir, call.name, call.input or {})
                log.append(f"{call.name}({', '.join(sorted(call.input or {}))}) -> {out[:80]!r}")
                results.append({"type": "tool_result", "tool_use_id": call.id, "content": out})
                done = done or finished
            messages.append({"role": "user", "content": results})
            if done:
                break
        price_in = float(os.environ.get("TRUECHART_PRICE_IN", 0))
        price_out = float(os.environ.get("TRUECHART_PRICE_OUT", 0))
        cost = (tokens_in * price_in + tokens_out * price_out) / 1_000_000
        header = f"model={self.model} tokens_in={tokens_in} tokens_out={tokens_out}"
        return AgentResult(cost_usd=cost, transcript=header + "\n" + "\n".join(log))
