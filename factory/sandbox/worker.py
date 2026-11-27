"""Runs inside the executor subprocess (or, later, the judge container).

    python -I worker.py <workdir> <dataset.parquet> <spec-json> <out-dir>

Calls the patched repo's `build_chart(df, spec)` and writes into <out-dir>:
    result.json   {"status": ..., "error": ...}
    extract.json  plain data read from the figure (only when status == "ok")
    chart.png     fixed size and DPI render

Status values: ok, no_chart (NotImplementedError), contract_violation (anything else the agent's
code did wrong), extract_error (figure could not be read).
"""

from __future__ import annotations

import json
import os
import sys
import traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def main(argv: list[str]) -> int:
    workdir, dataset, spec_json, out = argv[1:5]
    out_dir = Path(out)
    out_dir.mkdir(parents=True, exist_ok=True)
    os.environ["MPLBACKEND"] = "Agg"
    sys.path.insert(0, str(ROOT))
    sys.path.insert(0, workdir)

    def finish(status: str, error: str = "") -> int:
        (out_dir / "result.json").write_text(json.dumps({"status": status, "error": error}))
        return 0

    try:
        import pandas as pd
        from matplotlib.figure import Figure

        from factory.oracles.extract import extract_figure

        df = pd.read_parquet(dataset)
        from dashboard.charts import build_chart

        fig = build_chart(df, json.loads(spec_json))
    except NotImplementedError as exc:
        return finish("no_chart", str(exc)[:300])
    except BaseException as exc:  # agent code can raise anything, including SystemExit
        tb = traceback.format_exc().strip().splitlines()
        return finish("contract_violation", f"{type(exc).__name__}: {tb[-1]}"[:500])

    if not isinstance(fig, Figure):
        return finish("contract_violation", f"build_chart returned {type(fig).__name__}, not a Figure")

    try:
        data = extract_figure(fig)
        fig.savefig(out_dir / "chart.png", dpi=100, metadata={"Software": None})
    except BaseException as exc:
        return finish("extract_error", f"{type(exc).__name__}: {exc}"[:500])

    (out_dir / "extract.json").write_text(json.dumps(data, sort_keys=True))
    return finish("ok")


if __name__ == "__main__":
    sys.exit(main(sys.argv))
