"""DockerExecutor builds a locked-down `docker run`; the end-to-end check runs only if Docker is up."""

import shutil
import subprocess
from pathlib import Path

import pytest

from factory.sandbox.executor import DockerExecutor, make_executor


def test_chart_command_is_locked_down(tmp_path):
    cmd = DockerExecutor(image="img").chart_command(
        tmp_path / "work", tmp_path / "d.parquet", {"kind": "k"}, tmp_path / "out"
    )
    joined = " ".join(cmd)
    for flag in ("--network none", "--read-only", "--memory", "--cpus", "--pids-limit", "no-new-privileges"):
        assert flag in joined
    assert f"{(tmp_path / 'd.parquet').resolve()}:/data/dataset.parquet:ro" in cmd
    assert "img" in cmd and cmd.index("img") < cmd.index("python")
    assert not any("ANTHROPIC" in part for part in cmd)


def test_make_executor():
    assert type(make_executor("docker")).__name__ == "DockerExecutor"
    with pytest.raises(ValueError):
        make_executor("vm")


def _docker_ready() -> bool:
    if not shutil.which("docker"):
        return False
    ok = subprocess.run(["docker", "image", "inspect", "truechart-judge"], capture_output=True)
    return ok.returncode == 0


@pytest.mark.skipif(not _docker_ready(), reason="Docker daemon or truechart-judge image not available")
def test_reference_passes_inside_the_judge(tmp_path):
    from factory.pipeline import run_attempt
    from factory.sandbox.agents import PerfectAgent
    from factory.tasks.generate import generate_tasks
    from factory.tasks.store import TaskStore

    store = TaskStore(tmp_path / "tasks")
    task = generate_tasks(store, [42], ["no_fx"])[0]
    rec = run_attempt(task, PerfectAgent(store), store, executor=DockerExecutor(), dataset_dir=Path(tmp_path))
    assert rec.attempt.label == "pass", rec.attempt.code_oracle
