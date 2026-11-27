"""On-disk layout for tasks: one directory per task, plus an index of accepted tasks.

<root>/<task_id>/task.json  reference.diff  trap.diff  visible_test.py  hidden.json
<root>/tasks.jsonl          every generated task
<root>/accepted.jsonl       tasks that passed all gates
"""

from __future__ import annotations

import json
from pathlib import Path

from factory.schemas import Task


class TaskStore:
    def __init__(self, root: Path) -> None:
        self.root = Path(root)

    def dir(self, task_id: str) -> Path:
        return self.root / task_id

    def save(self, task: Task, assets: dict[str, str]) -> None:
        d = self.dir(task.id)
        d.mkdir(parents=True, exist_ok=True)
        for name, text in assets.items():
            (d / name).write_text(text)
        self.save_task(task)

    def save_task(self, task: Task) -> None:
        (self.dir(task.id) / "task.json").write_text(task.model_dump_json(indent=2))

    def load(self, task_id: str) -> Task:
        return Task.model_validate_json((self.dir(task_id) / "task.json").read_text())

    def read(self, task_id: str, name: str) -> str:
        return (self.dir(task_id) / name).read_text()

    def hidden(self, task_id: str) -> dict:
        return json.loads(self.read(task_id, "hidden.json"))

    def ids(self) -> list[str]:
        if not self.root.exists():
            return []
        return sorted(p.parent.name for p in self.root.glob("*/task.json"))

    def all(self) -> list[Task]:
        return [self.load(i) for i in self.ids()]

    def write_index(self, tasks: list[Task], name: str = "tasks.jsonl") -> Path:
        path = self.root / name
        path.write_text("".join(t.model_dump_json() + "\n" for t in tasks))
        return path
