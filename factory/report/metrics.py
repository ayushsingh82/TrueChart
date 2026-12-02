"""Funnel and result summaries, with Wilson 95% confidence intervals."""

from __future__ import annotations

import math
from collections import Counter, defaultdict

from factory.gates.gates import GATE_NAMES, Validation
from factory.schemas import Attempt, Task


def wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """Wilson score interval for k successes in n trials. (0, 1) when n == 0."""
    if n == 0:
        return 0.0, 1.0
    p = k / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    return max(0.0, centre - half), min(1.0, centre + half)


def build_funnel(tasks: list[Task], validations: list[Validation]) -> dict:
    """How many tasks entered each gate, passed it, and why the rest were rejected."""
    stages = []
    entered = len(validations)
    ran = {g: [v for v in validations if any(r.gate == g for r in v.results)] for g in GATE_NAMES}
    for gate, name in GATE_NAMES.items():
        results = [next(r for r in v.results if r.gate == gate) for v in ran[gate]]
        passed = sum(r.passed for r in results)
        stages.append(
            {
                "gate": gate,
                "name": name,
                "entered": len(results),
                "passed": passed,
                "failed": len(results) - passed,
            }
        )
    rejections = [
        {"task_id": v.task_id, "gate": v.failed_gate.gate, "reason": v.failed_gate.reason}
        for v in validations
        if v.failed_gate
    ]
    by_trap: dict[str, dict[str, int]] = defaultdict(lambda: {"generated": 0, "accepted": 0})
    by_id = {t.id: t for t in tasks}
    for v in validations:
        trap = by_id[v.task_id].trap
        by_trap[trap]["generated"] += 1
        by_trap[trap]["accepted"] += int(v.accepted)
    return {
        "generated": entered,
        "accepted": sum(v.accepted for v in validations),
        "stages": stages,
        "rejections": rejections,
        "by_trap": dict(by_trap),
    }


def _summary(attempts: list[Attempt]) -> dict:
    n = len(attempts)
    labels = Counter(a.label for a in attempts)
    lo, hi = wilson(labels["pass"], n)
    drawn = [a for a in attempts if a.reading_oracle.get("decision", {}).get("n")]
    flipped = sum(a.reading_oracle["decision"]["flips"] > 0 for a in drawn)
    read = [a for a in attempts if a.reading_oracle.get("n")]
    q_total = sum(a.reading_oracle["n"] for a in read)
    q_right = sum(a.reading_oracle["correct"] for a in read)
    return {
        "n": n,
        "labels": dict(labels),
        "pass_rate": labels["pass"] / n if n else 0.0,
        "pass_ci95": [round(lo, 4), round(hi, 4)],
        "cost_usd": round(sum(a.cost_usd for a in attempts), 6),
        "mean_latency_s": round(sum(a.latency_s for a in attempts) / n, 3) if n else 0.0,
        # share of charted attempts where reading the chart as drawn changes at least one answer
        "decision_flip_rate": round(flipped / len(drawn), 4) if drawn else 0.0,
        "decision_flip_n": len(drawn),
        # vision reader accuracy over all questions asked (None when no reader ran)
        "read_accuracy": round(q_right / q_total, 4) if q_total else None,
        "readers": sorted({a.vision_model for a in read if a.vision_model}),
    }


def build_results(attempts: list[Attempt]) -> dict:
    """Per agent overall, and per agent per trap (the attribution table)."""
    by_agent: dict[str, list[Attempt]] = defaultdict(list)
    for a in attempts:
        by_agent[a.agent].append(a)
    out = {}
    for agent, items in sorted(by_agent.items()):
        by_trap: dict[str, list[Attempt]] = defaultdict(list)
        for a in items:
            by_trap[a.trap].append(a)
        out[agent] = {
            "overall": _summary(items),
            "by_trap": {trap: _summary(v) for trap, v in sorted(by_trap.items())},
        }
    return out
