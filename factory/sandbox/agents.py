"""Agent adapters. Every agent edits `workdir` in place; the pipeline then diffs it against the base.

Three fake agents validate the harness for free before any model is paid for:
  * PerfectAgent    applies the reference patch                -> must label "pass"
  * DoNothingAgent  changes nothing                            -> must label "no_chart"
  * TrapAgent       applies the trap patch (a plausible bug)   -> must label task.expected_label

Fake agents read hidden task files through the store. Real agents (added later) must receive only
`task.requirement`, `task.spec` and the repo, never the store.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from factory.sandbox.workspace import apply_patch
from factory.schemas import Task
from factory.tasks.store import TaskStore


@dataclass
class AgentResult:
    cost_usd: float = 0.0
    transcript: str = ""


class Agent(Protocol):
    name: str

    def solve(self, task: Task, workdir: Path) -> AgentResult: ...


class PerfectAgent:
    name = "perfect"

    def __init__(self, store: TaskStore) -> None:
        self.store = store

    def solve(self, task: Task, workdir: Path) -> AgentResult:
        apply_patch(workdir, self.store.read(task.id, task.reference_patch))
        return AgentResult(transcript="applied reference patch")


class DoNothingAgent:
    name = "do_nothing"

    def solve(self, task: Task, workdir: Path) -> AgentResult:
        return AgentResult(transcript="no changes")


class TrapAgent:
    name = "trap"

    def __init__(self, store: TaskStore) -> None:
        self.store = store

    def solve(self, task: Task, workdir: Path) -> AgentResult:
        apply_patch(workdir, self.store.read(task.id, task.trap_patch))
        return AgentResult(transcript=f"applied trap patch: {task.trap}")


def fake_agents(store: TaskStore) -> dict[str, Agent]:
    return {a.name: a for a in (PerfectAgent(store), DoNothingAgent(), TrapAgent(store))}
