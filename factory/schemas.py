"""Data contracts shared by the pipeline stages (see docs/architecture.md section 4)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Label = Literal[
    "pass",
    "wrote_wrong",
    "designed_misleadingly",
    "read_wrong",
    "no_chart",
    "contract_violation",
    "extract_error",
    "infra_error",
]


class Question(BaseModel):
    q: str
    answer: str


class Task(BaseModel):
    """Public task record. File names are relative to the task's directory in the TaskStore.

    Hidden material (expected series, answers) lives in `hidden.json` and is never shown to agents.
    """

    id: str
    seed: int
    trap: str
    trap_kind: Literal["data", "design"]
    chart_type: str
    requirement: str
    spec: dict
    reference_patch: str = "reference.diff"
    trap_patch: str = "trap.diff"
    expected_label: Label  # what the oracle must say about the trap patch
    visible_test: str = "visible_test.py"  # file in the task dir
    tests: list[str] = Field(default_factory=list)  # where the visible test is installed in the repo
    hidden_tests: list[str] = Field(default_factory=lambda: ["hidden.json"])
    questions: list[Question] = Field(default_factory=list)
    hashes: dict[str, str] = Field(default_factory=dict)
    gates: dict[str, str] = Field(default_factory=dict)
    accepted: bool = False


class Attempt(BaseModel):
    task_id: str
    agent: str
    trap: str = ""
    chart_type: str = ""
    vision_model: str | None = None
    code_oracle: dict = Field(default_factory=dict)
    reading_oracle: dict = Field(default_factory=dict)
    label: Label
    cost_usd: float = 0.0
    latency_s: float = 0.0
    meta: dict = Field(default_factory=dict)
