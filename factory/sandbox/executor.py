"""Execute patched repos and run their tests.

`LocalExecutor` runs in a subprocess with a scrubbed environment: no API keys, a timeout, and a
dedicated matplotlib cache. It is NOT a security boundary. The plan is a `DockerExecutor` with the same
interface (no network, CPU and memory limits, read-only root) once the Docker daemon is available; the
rest of the pipeline only depends on the `Executor` protocol.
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
        duration = time.monotonic() - start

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

    def run_tests(self, workdir: Path, paths: list[str], timeout: int = 120) -> TestRun:
        start = time.monotonic()
        try:
            proc = subprocess.run(
                [sys.executable, "-m", "pytest", "-q", "--tb=line", "-p", "no:cacheprovider", *paths],
                cwd=workdir,
                env=_env(),
                capture_output=True,
                text=True,
                timeout=timeout,
            )
        except subprocess.TimeoutExpired:
            return TestRun(False, f"timeout after {timeout}s", float(timeout))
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
