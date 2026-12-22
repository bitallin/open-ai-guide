"""Create a disposable, test-first exercise from the tested implementation."""
import argparse
import ast
import shutil
from pathlib import Path

TASKS = {
    "train": ("training", {
        "pair": "构造下一项标签和右填充。broken=True 时复制输入以复现故障。",
        "attend": "返回值向量的加权和与权重。causal=False 时允许全部位置。",
        "loss_parts": "返回有效目标的损失和及计数。空批需拒绝。",
    }),
    "agent": ("agent", {
        "decide": "用工具记录与当前资源判断 confirm、retry 或 manual。不可查询时停止。",
    }),
}


def create(track, dest):
    module, tasks = TASKS[track]
    src = Path(__file__).parent
    path = Path("lab", module + ".py")
    code = (src / path).read_text(encoding="utf8")
    lines = code.splitlines(keepends=True)
    functions = [n for n in ast.parse(code).body if isinstance(n, ast.FunctionDef) and n.name in tasks]
    if {n.name for n in functions} != set(tasks):
        raise ValueError("exercise targets changed")
    for node in reversed(functions):
        lines[node.body[0].lineno - 1:node.end_lineno] = [
            f'    raise NotImplementedError("{node.name} · {tasks[node.name]}")\n'
        ]
    stub = "".join(lines)
    ast.parse(stub)
    dest.mkdir(parents=True, exist_ok=False)
    (dest / "lab").mkdir()
    (dest / "tests").mkdir()
    (dest / path).write_text(stub, encoding="utf8")
    for name in ("lab/__init__.py", "lab/__main__.py", f"tests/test_{module}.py"):
        shutil.copyfile(src / name, dest / name)
    print(dest / path, "→", ", ".join(tasks))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("track", choices=TASKS)
    parser.add_argument("--dest", type=Path)
    options = parser.parse_args()
    create(options.track, options.dest or Path("work") / options.track)
