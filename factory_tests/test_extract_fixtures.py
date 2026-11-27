"""The extractor must round-trip planted plots with known values before any agent output is judged."""

import matplotlib.pyplot as plt
import pytest

from factory.oracles.extract import extract_figure


@pytest.fixture(autouse=True)
def _close_figures():
    yield
    plt.close("all")


def test_line_chart_roundtrip():
    fig, ax = plt.subplots()
    ax.plot([0, 1, 2], [10.0, 20.5, 15.25], label="A")
    ax.plot([0, 1, 2], [1.0, 2.0, 3.0], label="B")
    ax.set_ylabel("Revenue (INR)")
    ax.legend()
    ex = extract_figure(fig)
    lines = {ln["label"]: ln["xy"] for ln in ex["axes"][0]["lines"]}
    assert lines["A"] == [[0.0, 10.0], [1.0, 20.5], [2.0, 15.25]]
    assert lines["B"] == [[0.0, 1.0], [1.0, 2.0], [2.0, 3.0]]
    assert ex["axes"][0]["legend"] == ["A", "B"]
    assert ex["axes"][0]["ylabel"] == "Revenue (INR)"
    assert ex["secondary_axis"] is False
    assert ex["axes"][0]["unsupported"] == []


def test_bar_chart_roundtrip_keeps_container_label():
    fig, ax = plt.subplots()
    ax.bar(["N", "S", "E"], [5, 7, 3], label="Orders")
    ex = extract_figure(fig)
    bars = ex["axes"][0]["bars"]
    assert [b["height"] for b in bars] == [5.0, 7.0, 3.0]
    assert {b["label"] for b in bars} == {"Orders"}
    assert ex["axes"][0]["xticklabels"] == ["N", "S", "E"]
    assert ex["axes"][0]["unsupported"] == []


def test_grouped_bar_roundtrip():
    fig, ax = plt.subplots()
    ax.bar([-0.2, 0.8], [1.0, 2.0], width=0.4, label="A")
    ax.bar([0.2, 1.2], [3.0, 4.0], width=0.4, label="B")
    ex = extract_figure(fig)
    by_label = {}
    for b in ex["axes"][0]["bars"]:
        by_label.setdefault(b["label"], []).append(b["height"])
    assert by_label == {"A": [1.0, 2.0], "B": [3.0, 4.0]}


def test_axis_state_is_captured():
    fig, ax = plt.subplots()
    ax.plot([1, 2, 3], [1, 10, 100])
    ax.set_yscale("log")
    ax.set_ylim(0.5, 200)
    ex = extract_figure(fig)
    assert ex["axes"][0]["yscale"] == "log"
    assert ex["axes"][0]["ylim"] == [0.5, 200.0]


def test_secondary_axis_is_detected():
    fig, ax = plt.subplots()
    ax.plot([0, 1], [1, 2], label="left")
    twin = ax.twinx()
    twin.plot([0, 1], [100, 200], label="right")
    ex = extract_figure(fig)
    assert ex["secondary_axis"] is True
    assert ex["n_axes"] == 2


def test_unreadable_artists_are_flagged_not_ignored():
    fig, ax = plt.subplots()
    ax.scatter([1, 2, 3], [4, 5, 6])
    ex = extract_figure(fig)
    assert "PathCollection" in ex["axes"][0]["unsupported"]
