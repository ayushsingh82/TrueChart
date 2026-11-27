"""Reading-oracle questions, derived from the ground-truth table (never from a figure).

Each question has exactly one answer in a closed vocabulary (a region name, "rose" or "fell"), so
scoring is an exact match with no model judging another model.
"""

from __future__ import annotations

import random

import pandas as pd

from factory.config import MONTHS, REGIONS
from factory.schemas import Question


def make_questions(monthly: pd.DataFrame, seed: int, chart_type: str) -> list[Question]:
    """`monthly`: rows MONTHS, columns REGIONS, net revenue in INR (the truth table)."""
    rng = random.Random(f"questions-{seed}-{chart_type}")
    m_high, m_low = rng.sample(MONTHS, 2)
    region = rng.choice(REGIONS)
    m_from, m_to = sorted(rng.sample(MONTHS, 2))
    trend = "rose" if monthly.loc[m_to, region] > monthly.loc[m_from, region] else "fell"
    return [
        Question(
            q=f"Which region had the highest net revenue in {m_high}? Answer with the region name only.",
            answer=str(monthly.loc[m_high].idxmax()),
        ),
        Question(
            q=f"Which region had the lowest net revenue in {m_low}? Answer with the region name only.",
            answer=str(monthly.loc[m_low].idxmin()),
        ),
        Question(
            q=f"Did {region}'s net revenue rise or fall from {m_from} to {m_to}? Answer 'rose' or 'fell'.",
            answer=trend,
        ),
    ]
