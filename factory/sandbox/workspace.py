"""Working copies of the demo repo: prepare, patch, diff, and restore protected files.

Patches are plain unified diffs, applied with `git apply`. Work directories must live outside any git
repository (tempfile.mkdtemp does), otherwise git resolves patch paths against the outer repo.
"""

from __future__ import annotations

import difflib
import shutil
import subprocess
from pathlib import Path

from factory.config import DEMO_REPO

IGNORED_DIRS = {"__pycache__", ".pytest_cache", ".git", ".venv"}
IGNORED_SUFFIXES = {".pyc"}
# Files an agent may not change to make its own patch look good. They are restored before testing.
PROTECTED = ("tests", "conftest.py", "BUSINESS_RULES.md")


def _ignored(rel: Path) -> bool:
    return bool(set(rel.parts) & IGNORED_DIRS) or rel.suffix in IGNORED_SUFFIXES


def copy_repo(dest: Path) -> None:
    shutil.copytree(
        DEMO_REPO, dest, ignore=shutil.ignore_patterns(*IGNORED_DIRS, "*.pyc"), dirs_exist_ok=False
    )


def list_files(root: Path) -> dict[str, Path]:
    return {
        p.relative_to(root).as_posix(): p
        for p in sorted(root.rglob("*"))
        if p.is_file() and not _ignored(p.relative_to(root))
    }


def _lines(path: Path | None) -> list[str] | None:
    if path is None:
        return []
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return None  # binary files are not part of patches
    lines = text.splitlines(keepends=True)
    if lines and not lines[-1].endswith("\n"):
        lines[-1] += "\n\\ No newline at end of file\n"
    return lines


def diff_texts(rel: str, old: str | None, new: str | None) -> str:
    """Unified diff for one file; None means the file does not exist on that side."""
    a = _to_lines(old)
    b = _to_lines(new)
    return "".join(
        difflib.unified_diff(
            a,
            b,
            fromfile="/dev/null" if old is None else f"a/{rel}",
            tofile="/dev/null" if new is None else f"b/{rel}",
        )
    )


def _to_lines(text: str | None) -> list[str]:
    if not text:
        return []
    lines = text.splitlines(keepends=True)
    if not lines[-1].endswith("\n"):
        lines[-1] += "\n\\ No newline at end of file\n"
    return lines


def make_patch(base: Path, work: Path) -> str:
    """Unified diff turning `base` into `work`. Deterministic: files in sorted order."""
    before, after = list_files(base), list_files(work)
    chunks: list[str] = []
    for rel in sorted(set(before) | set(after)):
        a = _lines(before.get(rel))
        b = _lines(after.get(rel))
        if a is None or b is None or a == b:
            continue
        chunks.append(
            "".join(
                difflib.unified_diff(
                    a,
                    b,
                    fromfile="/dev/null" if rel not in before else f"a/{rel}",
                    tofile="/dev/null" if rel not in after else f"b/{rel}",
                )
            )
        )
    return "".join(chunks)


def apply_patch(workdir: Path, patch: str) -> None:
    """Apply a unified diff inside `workdir`. Raises RuntimeError if it does not apply cleanly."""
    if not patch.strip():
        return
    proc = subprocess.run(
        ["git", "apply", "--whitespace=nowarn", "-"],
        cwd=workdir,
        input=patch,
        text=True,
        capture_output=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"patch does not apply: {proc.stderr.strip()[:500]}")


def restore_protected(base: Path, work: Path) -> list[str]:
    """Reset protected files in `work` to their `base` content. Returns the paths that had been changed."""
    changed: list[str] = []
    base_files = list_files(base)
    work_files = list_files(work)

    def is_protected(rel: str) -> bool:
        return any(rel == p or rel.startswith(p + "/") for p in PROTECTED)

    for rel, src in base_files.items():
        if not is_protected(rel):
            continue
        dst = work / rel
        if rel not in work_files or dst.read_bytes() != src.read_bytes():
            changed.append(rel)
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(src, dst)
    for rel, path in work_files.items():
        if is_protected(rel) and rel not in base_files:
            changed.append(rel)
            path.unlink()
    return sorted(changed)
