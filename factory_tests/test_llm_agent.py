from types import SimpleNamespace as NS

from factory.sandbox.llm_agent import LLMAgent
from factory.sandbox.workspace import copy_repo


def _resp(*blocks):
    return NS(content=list(blocks), usage=NS(input_tokens=10, output_tokens=5))


def _call(i, name, **args):
    return NS(type="tool_use", id=f"t{i}", name=name, input=args)


class FakeClient:
    def __init__(self, scripted):
        self.scripted = list(scripted)
        self.messages = self
        self.seen = []

    def create(self, **kw):
        self.seen.append(kw)
        return self.scripted.pop(0)


def test_agent_edits_files_and_blocks_protected_and_escapes(tmp_path):
    work = tmp_path / "w"
    copy_repo(work)
    client = FakeClient([
        _resp(_call(1, "write_file", path="tests/test_x.py", content="evil"),
              _call(2, "write_file", path="../escape.txt", content="evil"),
              _call(3, "write_file", path="dashboard/new_mod.py", content="X = 1\n")),
        _resp(_call(4, "finish", summary="done")),
    ])
    result = LLMAgent(client=client).solve(
        NS(requirement="do it"), work
    )
    assert (work / "dashboard/new_mod.py").read_text() == "X = 1\n"
    assert not (work / "tests/test_x.py").exists()
    assert not (tmp_path / "escape.txt").exists()
    assert "tokens_in=20 tokens_out=10" in result.transcript
    assert client.seen[0]["messages"][0]["content"] == "do it"
