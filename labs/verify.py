"""Regenerate the reference measurements. Run in a clean copy of labs/."""
import json
import subprocess
import sys
from pathlib import Path

def cli(*args, fail=False):
    result = subprocess.run([sys.executable, "-m", "lab", *args], capture_output=True, text=True)
    if bool(result.returncode) != fail:
        raise RuntimeError(result.stderr or "missing fault")
    return result.stdout

def load(path):
    return json.loads(path.read_text())

def main():
    results = {}
    for track in ["train", "agent"]:
        cli("prepare", "--track", track)
        for seed in ([17, 29, 41] if track == "train" else [17]):
            name = f"{track}-{seed}"
            folder = Path("runs") / name
            cli("run", "--track", track, "--seed", str(seed))
            report = json.loads(cli("evaluate", "--run", str(folder)))
            assert report["passed"]
            results[name] = dict(report=report, manifest=load(folder/"manifest.json"),
                                 timing=load(folder/"timing.json"))
            if track == "train":
                from probe import probe
                results[name]["probe"] = probe(folder)
            if name == "train-17":
                results[name]["overfit_curve"] = load(folder / "overfit.json")
            print(name, report, flush=True)
    assert len({v["report"]["trained_tokens"] for k,v in results.items() if k.startswith("train")}) == 1
    faults = {"shift":"incorrect label shift", "mask":"future token changed prefix",
              "split":"source overlap", "cursor":"resume mismatch: ids at step 7"}
    for key, reason in faults.items():
        folder = Path("runs") / ("fault-" + key)
        cli("run", "--fault", key, "--preset", "smoke", "--run", str(folder), fail=True)
        assert load(folder / "failure.json")["reason"] == reason
        print("caught", key, reason, flush=True)
    results["faults"] = faults
    Path("measurements.json").write_text(json.dumps(results, indent=2) + "\n")

if __name__ == "__main__":
    main()
