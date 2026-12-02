"""Reading oracle: answer the task's questions from a chart and score them against the dataset.

Two kinds of reader:

  * FigureReader   reads the numbers the figure actually plots (no model, no cost). On a correct chart it
                   always agrees with the truth; on a wrong chart it shows whether the bug changes the
                   answer a careful reader would give (the "decision flip").
  * ClaudeReader   sends the rendered PNG and the question to a Claude vision model. Disagreement on a
                   chart the code oracle passed is labelled "read_wrong".

Answers are a closed vocabulary (a region name, "rose" or "fell"), so scoring is an exact match after
normalisation. No model ever judges another model.
"""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import sqlite3
import time
from pathlib import Path
from typing import Any, Protocol

from factory.config import DATA_DIR, MONTHS, REGIONS
from factory.oracles.code_oracle import series_from_extract

VOCAB = [*REGIONS, "rose", "fell"]
UNKNOWN = "unknown"

_HIGH = re.compile(r"highest net revenue in (\d{4}-\d{2})")
_LOW = re.compile(r"lowest net revenue in (\d{4}-\d{2})")
_TREND = re.compile(r"Did (\w+)'s net revenue rise or fall from (\d{4}-\d{2}) to (\d{4}-\d{2})")


def normalise(text: str) -> str:
    """First vocabulary word in a free-text answer, or 'unknown'."""
    words = re.findall(r"[a-z]+", text.lower())
    lookup = {v.lower(): v for v in VOCAB}
    for w in words:
        if w in lookup:
            return lookup[w]
    if "rise" in words or "increased" in words or "up" in words:
        return "rose"
    if "fall" in words or "decreased" in words or "down" in words:
        return "fell"
    return UNKNOWN


class Reader(Protocol):
    name: str

    def answer(self, png: Path | None, extract: dict | None, question: str) -> tuple[str, dict]: ...


def answer_from_series(series: dict[str, list[float]], question: str, months: list[str] = MONTHS) -> str:
    """Answer one closed-vocabulary question from plotted series (label -> values ordered by month)."""

    def at(month: str) -> dict[str, float]:
        i = months.index(month)
        return {r: v[i] for r, v in series.items() if r in REGIONS and len(v) == len(months)}

    if m := _HIGH.search(question):
        vals = at(m.group(1))
        return max(vals, key=vals.get) if vals else UNKNOWN
    if m := _LOW.search(question):
        vals = at(m.group(1))
        return min(vals, key=vals.get) if vals else UNKNOWN
    if m := _TREND.search(question):
        region, a, b = m.groups()
        v = series.get(region)
        if not v or len(v) != len(months):
            return UNKNOWN
        return "rose" if v[months.index(b)] > v[months.index(a)] else "fell"
    return UNKNOWN


class FigureReader:
    """Reads the plotted numbers straight from the figure extract. Free and deterministic."""

    name = "figure"

    def answer(self, png: Path | None, extract: dict | None, question: str) -> tuple[str, dict]:
        if not extract:
            return UNKNOWN, {}
        return answer_from_series(series_from_extract(extract), question), {}


VISION_PROMPT = (
    "You are reading a business chart. Answer the question using only what the chart shows. "
    "Reply with the answer word only: a region name, or 'rose' or 'fell'."
)


class ClaudeReader:
    """Claude vision reader. Every response is cached by (model, image hash, question) in SQLite.

    Needs credentials the Anthropic SDK can find (ANTHROPIC_API_KEY, or a login profile).
    Cost: set TRUECHART_PRICE_IN / TRUECHART_PRICE_OUT (USD per million tokens) for the model you run.
    """

    def __init__(
        self, model: str = "claude-opus-5-5", client: Any = None, cache_path: Path | None = None
    ) -> None:
        self.model = model
        self.name = f"claude:{model}"
        self._client = client
        self.cache_path = cache_path or DATA_DIR / "cache" / "vision.sqlite"
        self.price_in = float(os.environ.get("TRUECHART_PRICE_IN", "0"))
        self.price_out = float(os.environ.get("TRUECHART_PRICE_OUT", "0"))

    @property
    def client(self) -> Any:
        if self._client is None:
            import anthropic  # lazy: runs without a vision model must work without the SDK configured

            self._client = anthropic.Anthropic()
        return self._client

    def _db(self) -> sqlite3.Connection:
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)
        db = sqlite3.connect(self.cache_path)
        db.execute("CREATE TABLE IF NOT EXISTS answers (key TEXT PRIMARY KEY, value TEXT)")
        return db

    def answer(self, png: Path | None, extract: dict | None, question: str) -> tuple[str, dict]:
        if png is None or not png.exists():
            return UNKNOWN, {"error": "no image"}
        data = png.read_bytes()
        image_sha = hashlib.sha256(data).hexdigest()
        key = hashlib.sha256(f"{self.model}|{image_sha}|{question}".encode()).hexdigest()
        with self._db() as db:
            row = db.execute("SELECT value FROM answers WHERE key = ?", (key,)).fetchone()
        if row:
            cached = json.loads(row[0])
            return cached["answer"], {**cached["meta"], "cached": True, "cost_usd": 0.0}

        start = time.monotonic()
        response = self.client.messages.create(
            model=self.model,
            max_tokens=16000,
            system=VISION_PROMPT,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image",
                            "source": {
                                "type": "base64",
                                "media_type": "image/png",
                                "data": base64.standard_b64encode(data).decode("utf-8"),
                            },
                        },
                        {"type": "text", "text": question},
                    ],
                }
            ],
        )
        text = "".join(b.text for b in response.content if b.type == "text")
        usage = response.usage
        meta = {
            "raw": text[:200],
            "stop_reason": response.stop_reason,
            "input_tokens": usage.input_tokens,
            "output_tokens": usage.output_tokens,
            "latency_s": round(time.monotonic() - start, 3),
            "cost_usd": (usage.input_tokens * self.price_in + usage.output_tokens * self.price_out) / 1e6,
        }
        answer = UNKNOWN if response.stop_reason == "refusal" else normalise(text)
        with self._db() as db:
            db.execute(
                "INSERT OR REPLACE INTO answers VALUES (?, ?)",
                (key, json.dumps({"answer": answer, "meta": meta})),
            )
        return answer, {**meta, "cached": False}


def make_reader(spec: str) -> Reader | None:
    """'figure', 'claude' / 'claude:<model>', or 'none'."""
    if spec in ("", "none"):
        return None
    if spec == "figure":
        return FigureReader()
    if spec == "claude":
        return ClaudeReader()
    if spec.startswith("claude:"):
        return ClaudeReader(model=spec.split(":", 1)[1])
    raise ValueError(f"unknown reader {spec!r}; use figure, claude[:<model>] or none")


def read_chart(reader: Reader, png: Path | None, extract: dict | None, answers: list[dict]) -> dict:
    """Ask every question; score each answer against the dataset truth."""
    rows = []
    cost = 0.0
    for qa in answers:
        got, meta = reader.answer(png, extract, qa["q"])
        cost += float(meta.get("cost_usd", 0.0))
        rows.append({"q": qa["q"], "truth": qa["answer"], "got": got, "correct": got == qa["answer"]})
    correct = sum(r["correct"] for r in rows)
    return {
        "reader": reader.name,
        "answers": rows,
        "correct": correct,
        "n": len(rows),
        "cost_usd": round(cost, 6),
    }


def decision_flips(extract: dict | None, answers: list[dict]) -> dict:
    """How many truth answers change when read off the chart as drawn (code-only, no model)."""
    if not extract:
        return {"flips": 0, "n": 0, "flipped": []}
    series = series_from_extract(extract)
    flipped = [
        {"q": qa["q"], "truth": qa["answer"], "as_drawn": got}
        for qa in answers
        if (got := answer_from_series(series, qa["q"])) != qa["answer"]
    ]
    return {"flips": len(flipped), "n": len(answers), "flipped": flipped}
