"""Code oracle: compare what a figure actually plots with ground truth, and check design rules.

Labels produced here:
  * "wrote_wrong"            the plotted numbers do not match the truth
  * "designed_misleadingly"  numbers match, a design rule is broken
  * "pass"                   both fine (the reading oracle may still find "read_wrong" later)
  * "extract_error"          the figure contains artists we cannot read (never silently passed)
"""

from __future__ import annotations

import math
from collections import defaultdict

from factory.config import ATOL, RTOL


def series_from_extract(extract: dict, ax_index: int = 0) -> dict[str, list[float]]:
    """label -> y values ordered by x, for lines and bar containers on one axes."""
    ax = extract["axes"][ax_index]
    out: dict[str, list[float]] = {}

    for line in ax["lines"]:
        label = line["label"]
        if not label or label.startswith("_"):
            continue
        out[label] = [p[1] for p in sorted(line["xy"], key=lambda p: p[0])]

    by_label: dict[str, list[dict]] = defaultdict(list)
    for bar in ax["bars"]:
        by_label[bar["label"]].append(bar)
    for label, bars in by_label.items():
        if not label or label.startswith("_"):
            continue
        out[label] = [b["height"] for b in sorted(bars, key=lambda b: b["x"])]
    return out


def check_series(
    extract: dict,
    expected: dict[str, list[float]],
    rtol: float = RTOL,
    atol: float = ATOL,
    ax_index: int = 0,
) -> dict:
    got = series_from_extract(extract, ax_index)
    missing = sorted(set(expected) - set(got))
    extra = sorted(set(got) - set(expected))
    mismatches: list[dict] = []

    for label, want in expected.items():
        have = got.get(label)
        if have is None:
            continue
        if len(have) != len(want):
            mismatches.append({"label": label, "reason": "length", "expected": len(want), "got": len(have)})
            continue
        for i, (w, g) in enumerate(zip(want, have, strict=True)):
            if not math.isclose(g, w, rel_tol=rtol, abs_tol=atol):
                mismatches.append({"label": label, "index": i, "expected": w, "got": g})

    return {
        "match": not (missing or extra or mismatches),
        "missing": missing,
        "extra": extra,
        "mismatches": mismatches,
    }


def check_design(extract: dict) -> dict:
    """Design rules from BUSINESS_RULES.md. Each check is True when the rule is satisfied."""
    ax = extract["axes"][0]
    has_bars = bool(ax["bars"])
    checks = {
        # rule 5: bar charts must include zero
        "zero_baseline": (not has_bars) or ax["ylim"][0] <= 0,
        # rule 6: axes carry labels (units)
        "units_label": bool(ax["ylabel"].strip()),
        # no secondary axis unless every y axis is labelled
        "secondary_axis_labelled": (not extract["secondary_axis"])
        or all(a["ylabel"].strip() for a in extract["axes"]),
        # rule 7: a log axis must say so
        "log_axis_labelled": ax["yscale"] != "log" or "log" in ax["ylabel"].lower(),
    }
    return {"passed": all(checks.values()), "checks": checks}


def run_code_oracle(extract: dict, expected: dict[str, list[float]]) -> dict:
    unsupported = sorted({u for a in extract["axes"] for u in a["unsupported"]})
    series = check_series(extract, expected)
    design = check_design(extract)

    if unsupported:
        label = "extract_error"
    elif not series["match"]:
        label = "wrote_wrong"
    elif not design["passed"]:
        label = "designed_misleadingly"
    else:
        label = "pass"
    return {"label": label, "series": series, "design": design, "unsupported": unsupported}
