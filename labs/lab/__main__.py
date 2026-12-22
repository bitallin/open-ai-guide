"""One CLI, two experiments. No dependency on a Git checkout or the network."""
import argparse
import hashlib
import json
import platform
import resource
import sqlite3
import sys
from pathlib import Path
from time import perf_counter


def fingerprint(raw):
    return hashlib.sha256(raw).hexdigest()


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf8")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("action", choices=["prepare", "run", "evaluate"])
    p.add_argument("--track", choices=["train", "agent"], default="train")
    p.add_argument("--preset", choices=["cpu", "smoke"], default="cpu")
    p.add_argument("--seed", type=int, default=17)
    p.add_argument("--run", type=Path)
    p.add_argument("--fault", choices=["shift", "mask", "split", "cursor"])
    opt = p.parse_args()
    root = opt.run or Path("runs") / f"{opt.track}-{opt.seed}"
    track = opt.track
    if opt.action == "evaluate":
        manifest = json.loads((root / "manifest.json").read_text())
        track = manifest["track"]
    if track == "train":
        from . import training as experiment
    else:
        from . import agent as experiment
    if opt.fault and (track != "train" or opt.action != "run"):
        p.error("--fault is for train run only")
    if opt.action == "prepare":
        target = Path("prepared") / (track + ".json")
        target.parent.mkdir(exist_ok=True)
        save(target, experiment.prepare())
        print(target, fingerprint(target.read_bytes()))
        return
    if opt.action == "run":
        raw = (Path("prepared") / (track + ".json")).read_bytes()
        if json.loads(raw) != experiment.prepare():
            raise ValueError("fixture differs from generator; check source and run prepare")
        root.mkdir(parents=True, exist_ok=False)
        src = Path(__file__).parent
        manifest = dict(track=track, preset=opt.preset, seed=opt.seed, fault=opt.fault,
                        command=["python", "-m", "lab", *sys.argv[1:]],
                        source={f.name: fingerprint(f.read_bytes()) for f in sorted(src.glob("*.py"))},
                        python=platform.python_version(), platform=platform.platform(),
                        sqlite=sqlite3.sqlite_version, device="cpu", data_sha256=fingerprint(raw),
                        config=experiment.config(opt.preset))
        save(root / "manifest.json", manifest)
        (root / "fixture.json").write_bytes(raw)
        start = perf_counter()
        try:
            experiment.run(root, manifest, json.loads(raw))
        except Exception as error:
            save(root / "failure.json", {"type": type(error).__name__, "reason": str(error)})
            raise
        save(root / "timing.json", {"seconds": perf_counter() - start,
            "parent_maxrss": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
            "largest_child_maxrss": resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss})
    raw = (root / "fixture.json").read_bytes()
    if fingerprint(raw) != manifest["data_sha256"] or json.loads(raw) != experiment.prepare():
        raise ValueError("fixture mismatch")
    report = experiment.evaluate(root, manifest, json.loads(raw))
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if opt.action == "run":
        save(root / "report.json", report)
    elif report != json.loads((root / "report.json").read_text()):
        raise ValueError("re-evaluation differs from the saved report")
    if not report["passed"]:
        raise SystemExit("acceptance failed; inspect the evidence")


if __name__ == "__main__":
    main()
