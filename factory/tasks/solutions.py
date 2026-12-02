"""Source of `dashboard/charts.py` with the `monthly_revenue_by_region` chart added.

One function produces the correct solution (trap=None) and every trap variant, so each trap differs
from the reference by a single line. The reference solution and trap patches are unified diffs of the
generated source against the base file in the demo repo.
"""

from __future__ import annotations

from functools import cache

from factory.config import DEMO_REPO
from factory.sandbox.workspace import diff_texts

CHARTS_PATH = "dashboard/charts.py"

_EDITS = [
    (
        "import matplotlib.pyplot as plt\nimport pandas as pd\n",
        "import matplotlib.pyplot as plt\nimport numpy as np\nimport pandas as pd\n",
    ),
    ("from .config import REGIONS\n", "from .config import FX_TO_INR, LOCAL_TZ, MONTHS, REGIONS\n"),
    (
        '  * "orders_by_region"          completed orders per region (bar)\n\n'
        "Not implemented yet (this is what the benchmark tasks ask agents to add):\n"
        '  * "monthly_revenue_by_region"\n',
        '  * "orders_by_region"          completed orders per region (bar)\n'
        '  * "monthly_revenue_by_region"  monthly net revenue per region in INR (line or grouped bar)\n',
    ),
    (
        '    if kind == "orders_by_region":\n        return _orders_by_region(df)\n',
        '    if kind == "orders_by_region":\n        return _orders_by_region(df)\n'
        '    if kind == "monthly_revenue_by_region":\n'
        '        return _monthly_revenue_by_region(df, spec.get("chart_type", "line"))\n',
    ),
]


@cache
def base_source() -> str:
    return (DEMO_REPO / CHARTS_PATH).read_text()


def _function(trap: str | None) -> str:
    status = (
        '    d = df[df["status"] == "completed"].copy()\n'
        if trap != "cancelled_included"
        else "    d = df.copy()\n"
    )
    month = (
        'd["ts_utc"].dt.strftime("%Y-%m")'
        if trap == "utc_month"
        else 'd["ts_utc"].dt.tz_convert(LOCAL_TZ).dt.strftime("%Y-%m")'
    )
    refund = 'd["refund_amount"]' if trap == "null_refund_dropped" else 'd["refund_amount"].fillna(0.0)'
    fx = "" if trap == "no_fx" else ' * d["currency"].map(FX_TO_INR)'
    rev = 'd["amount"]' if trap == "gross_not_net" else f'(d["amount"] - {refund})'
    if trap == "truncated_axis":
        ylim = "    ax.set_ylim(bottom=float(table.to_numpy().min()) * 0.9)\n"
    elif trap == "log_axis_unlabelled":
        ylim = '    ax.set_yscale("log")\n'
    else:
        ylim = "    ax.set_ylim(bottom=0)\n"
    return (
        "\n\n"
        "def _monthly_revenue_by_region(df: pd.DataFrame, chart_type: str) -> Figure:\n"
        '    """Monthly net revenue per region in INR, as a line chart or a grouped bar chart."""\n'
        f"{status}"
        f'    d["month"] = {month}\n'
        f'    d["rev"] = {rev}{fx}\n'
        '    table = d.groupby(["month", "region"])["rev"].sum().unstack("region")\n'
        "    table = table.reindex(index=MONTHS, columns=REGIONS, fill_value=0.0).fillna(0.0)\n"
        "\n"
        "    fig, ax = plt.subplots(figsize=(10, 6), dpi=100)\n"
        "    x = np.arange(len(MONTHS))\n"
        '    if chart_type == "grouped_bar":\n'
        "        width = 0.8 / len(REGIONS)\n"
        "        for i, region in enumerate(REGIONS):\n"
        "            offset = (i - (len(REGIONS) - 1) / 2) * width\n"
        "            ax.bar(x + offset, table[region].to_numpy(), width=width, label=region)\n"
        "    else:\n"
        "        for region in REGIONS:\n"
        '            ax.plot(x, table[region].to_numpy(), marker="o", label=region)\n'
        "    ax.set_xticks(x)\n"
        "    ax.set_xticklabels(MONTHS)\n"
        '    ax.set_xlabel("Month (store local time)")\n'
        '    ax.set_ylabel("Net revenue (INR)")\n'
        '    ax.set_title("Monthly net revenue by region")\n'
        "    ax.legend()\n"
        f"{ylim}"
        "    return fig\n"
    )


def solution_source(trap: str | None) -> str:
    """Full new text of charts.py. trap=None is the correct reference solution."""
    text = base_source()
    for old, new in _EDITS:
        if text.count(old) != 1:
            raise RuntimeError(f"base charts.py changed; edit target not found exactly once: {old[:50]!r}")
        text = text.replace(old, new)
    return text + _function(trap)


def solution_patch(trap: str | None) -> str:
    return diff_texts(CHARTS_PATH, base_source(), solution_source(trap))
