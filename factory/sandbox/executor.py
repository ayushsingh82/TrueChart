"""Execute patched repos and run their tests.

`LocalExecutor` runs in a subprocess with a scrubbed environment: no API keys, a timeout, and a
dedicated matplotlib cache. It is NOT a security boundary.

`DockerExecutor` runs the same worker and tests inside the judge image (docker/judge.Dockerfile) with
no network, CPU and memory limits, a read-only root and no keys. Build the image with
`make docker-image`. The rest of the pipeline only depends on the `Executor` protocol.
"""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Protocol

from factory.config import RUNS_DIR

WORKER = Path(__file__).with_name("worker.py")
SAFE_ENV_KEYS = ("PATH", "LANG", "LC_ALL", "TMPDIR")


@dataclass
class ChartRun:
    status: str  # ok | no_chart | contract_violation | extract_error | infra_error
    error: str = ""
    extract: dict | None = None
    png_path: Path | None = None
    extract_sha: str = ""
    png_sha: str = ""
    duration_s: float = 0.0


@dataclass
class TestRun:
    __test__ = False  # not a pytest class

    passed: bool
    summary: str = ""
    duration_s: float = 0.0
    failed_paths: list[str] = field(default_factory=list)


class Executor(Protocol):
    def run_chart(
        self, workdir: Path, dataset: Path, spec: dict, out_dir: Path, timeout: int = 60
    ) -> ChartRun: ...

    def run_tests(self, workdir: Path, paths: list[str], timeout: int = 120) -> TestRun: ...


def _env() -> dict[str, str]:
    env = {k: os.environ[k] for k in SAFE_ENV_KEYS if k in os.environ}
    cache = RUNS_DIR / ".mplcache"
    cache.mkdir(parents=True, exist_ok=True)
    env.update(
        MPLBACKEND="Agg",
        MPLCONFIGDIR=str(cache),
        PYTHONHASHSEED="0",
        PYTHONDONTWRITEBYTECODE="1",
    )
    return env


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


class LocalExecutor:
    def run_chart(
        self, workdir: Path, dataset: Path, spec: dict, out_dir: Path, timeout: int = 60
    ) -> ChartRun:
        out_dir.mkdir(parents=True, exist_ok=True)
        start = time.monotonic()
        try:
            proc = subprocess.run(
                [
                    sys.executable,
                    "-I",
                    str(WORKER),
                    str(workdir),
                    str(dataset),
                    json.dumps(spec),
                    str(out_dir),
                ],
                cwd=workdir,
                env=_env(),
                capture_output=True,
                text=True,
                timeout=timeout,
            )
        except subprocess.TimeoutExpired:
            return ChartRun("contract_violation", f"timeout after {timeout}s", duration_s=timeout)
        return _parse_chart(proc, out_dir, time.monotonic() - start)

    def run_tests(self, workdir: Path, paths: list[str], timeout: int = 120) -> TestRun:
        start = time.monotonic()
        try:
            proc = subprocess.run(
                [sys.executable, "-m", "pytest", *PYTEST_ARGS, *paths],
                cwd=workdir,
                env=_env(),
                capture_output=True,
                text=True,
                timeout=timeout,
            )
        except subprocess.TimeoutExpired:
            return TestRun(False, f"timeout after {timeout}s", float(timeout))
        return _parse_tests(proc, start)


PYTEST_ARGS = ["-q", "--tb=line", "-p", "no:cacheprovider"]


def _parse_chart(proc: subprocess.CompletedProcess, out_dir: Path, duration: float) -> ChartRun:
    result_path = out_dir / "result.json"
    if not result_path.exists():
        tail = (proc.stderr or proc.stdout).strip().splitlines()[-1:] or ["no output"]
        return ChartRun("contract_violation", f"worker crashed: {tail[0][:300]}", duration_s=duration)

    result = json.loads(result_path.read_text())
    run = ChartRun(result["status"], result.get("error", ""), duration_s=duration)
    if run.status == "ok":
        extract_path = out_dir / "extract.json"
        run.extract = json.loads(extract_path.read_text())
        run.png_path = out_dir / "chart.png"
        run.extract_sha = _sha(extract_path)
        run.png_sha = _sha(run.png_path)
    return run


def _parse_tests(proc: subprocess.CompletedProcess, start: float) -> TestRun:
    lines = proc.stdout.strip().splitlines()
    failed = [
        ln.split("::")[0].removeprefix("FAILED ").strip() for ln in lines if ln.startswith("FAILED")
    ]
    return TestRun(
        proc.returncode == 0,
        lines[-1] if lines else proc.stderr.strip()[-200:],
        time.monotonic() - start,
        sorted(set(failed)),
    )


JUDGE_IMAGE = os.environ.get("TRUECHART_JUDGE_IMAGE", "truechart-judge")


class DockerExecutor:
    """Same contract as LocalExecutor, inside the judge image: no network, limits, read-only root.

    The patched repo is mounted read-write at /work (tests may write caches there), the dataset
    read-only at /data, the output directory at /out. The image carries the factory code at /app.
    """

    def __init__(self, image: str = JUDGE_IMAGE, memory: str = "1g", cpus: str = "1") -> None:
        self.image = image
        self.memory = memory
        self.cpus = cpus

    def _base(self, workdir: Path, extra: list[str]) -> list[str]:
        return [
            "docker", "run", "--rm",
            "--network", "none",
            "--memory", self.memory,
            "--cpus", self.cpus,
            "--pids-limit", "256",
            "--read-only",
            "--tmpfs", "/tmp:rw,size=256m",
            "--security-opt", "no-new-privileges",
            "-e", "MPLBACKEND=Agg", "-e", "MPLCONFIGDIR=/tmp/mpl",
            "-e", "PYTHONHASHSEED=0", "-e", "PYTHONDONTWRITEBYTECODE=1",
            "-v", f"{workdir.resolve()}:/work",
            "-w", "/work",
            *extra,
            self.image,
        ]

    def chart_command(self, workdir: Path, dataset: Path, spec: dict, out_dir: Path) -> list[str]:
        mounts = ["-v", f"{dataset.resolve()}:/data/dataset.parquet:ro", "-v", f"{out_dir.resolve()}:/out"]
        return [
            *self._base(workdir, mounts),
            "python", "-I", "/app/factory/sandbox/worker.py", "/work", "/data/dataset.parquet",
            json.dumps(spec), "/out",
        ]

    def test_command(self, workdir: Path, paths: list[str]) -> list[str]:
        return [*self._base(workdir, []), "python", "-m", "pytest", *PYTEST_ARGS, *paths]

    def run_chart(
        self, workdir: Path, dataset: Path, spec: dict, out_dir: Path, timeout: int = 60
    ) -> ChartRun:
        out_dir.mkdir(parents=True, exist_ok=True)
        start = time.monotonic()
        try:
            proc = subprocess.run(
                self.chart_command(workdir, dataset, spec, out_dir),
                capture_output=True, text=True, timeout=timeout + 30,  # container start-up
            )
        except subprocess.TimeoutExpired:
            return ChartRun("contract_violation", f"timeout after {timeout}s", duration_s=timeout)
        if proc.returncode == 125:  # docker itself failed (no daemon, no image)
            return ChartRun("infra_error", proc.stderr.strip()[-300:], duration_s=time.monotonic() - start)
        return _parse_chart(proc, out_dir, time.monotonic() - start)

    def run_tests(self, workdir: Path, paths: list[str], timeout: int = 120) -> TestRun:
        start = time.monotonic()
        try:
            proc = subprocess.run(
                self.test_command(workdir, paths), capture_output=True, text=True, timeout=timeout + 30
            )
        except subprocess.TimeoutExpired:
            return TestRun(False, f"timeout after {timeout}s", float(timeout))
        return _parse_tests(proc, start)


def make_executor(name: str) -> Executor:
    if name == "local":
        return LocalExecutor()
    if name == "docker":
        return DockerExecutor()
    raise ValueError(f"unknown executor {name!r}; use local or docker")
