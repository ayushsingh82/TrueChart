"""Turn a matplotlib Figure into plain JSON-serialisable data.

This runs inside the judge container, so the host never unpickles anything from agent code.

Notes (matplotlib specifics):
  * Bars come from `ax.containers` (BarContainer), which keeps the legend label. `ax.patches` alone
    would lose it.
  * `ax.get_lines()` misses artists drawn as collections (LineCollection, scatter). They are reported
    in `unsupported`, so a figure we cannot read is flagged, never silently passed.
  * A twin axis (`twinx`) shares x with its sibling; this is reported as `secondary_axis`.
"""

from __future__ import annotations

import json
from pathlib import Path

from matplotlib.container import BarContainer
from matplotlib.figure import Figure


def extract_figure(fig: Figure) -> dict:
    fig.canvas.draw()  # categorical tick labels are only resolved after a draw
    axes_out: list[dict] = []
    secondary = False

    for ax in fig.axes:
        siblings = ax.get_shared_x_axes().get_siblings(ax)
        shares_x = len(siblings) > 1
        secondary = secondary or shares_x

        lines = []
        for line in ax.get_lines():
            xy = line.get_xydata()
            lines.append(
                {
                    "label": line.get_label(),
                    "xy": [[float(x), float(y)] for x, y in xy],
                }
            )

        bars = []
        in_container: set[int] = set()
        for container in ax.containers:
            if not isinstance(container, BarContainer):
                continue
            for rect in container.patches:
                in_container.add(id(rect))
                bars.append(
                    {
                        "label": container.get_label(),
                        "x": float(rect.get_x() + rect.get_width() / 2),
                        "height": float(rect.get_height()),
                        "width": float(rect.get_width()),
                    }
                )

        unsupported = sorted(
            {type(c).__name__ for c in ax.collections}
            | {type(p).__name__ for p in ax.patches if id(p) not in in_container}
            | {type(i).__name__ for i in ax.images}
        )

        legend = ax.get_legend()
        axes_out.append(
            {
                "title": ax.get_title(),
                "xlabel": ax.get_xlabel(),
                "ylabel": ax.get_ylabel(),
                "xscale": ax.get_xscale(),
                "yscale": ax.get_yscale(),
                "xlim": [float(v) for v in ax.get_xlim()],
                "ylim": [float(v) for v in ax.get_ylim()],
                "xticklabels": [t.get_text() for t in ax.get_xticklabels()],
                "lines": lines,
                "bars": bars,
                "legend": [t.get_text() for t in legend.get_texts()] if legend else [],
                "shares_x_with_other_axes": shares_x,
                "unsupported": unsupported,
            }
        )

    return {"n_axes": len(fig.axes), "secondary_axis": secondary, "axes": axes_out}


def save_extract(fig: Figure, path: str | Path) -> dict:
    data = extract_figure(fig)
    Path(path).write_text(json.dumps(data, indent=2))
    return data
