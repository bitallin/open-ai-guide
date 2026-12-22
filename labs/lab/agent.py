"""Crash-recovery experiment. One controller per workspace. No external tools."""
import difflib
import json
import operator
import os
import sqlite3
import subprocess
import sys
from contextlib import contextmanager
from pathlib import Path
from time import perf_counter

FILES = {"config": "settings.json", "boundary": "rule.py"}
INITIAL = {"config": '{"limit": 2}\n', "boundary": "return age > 18\n"}
FIXED = {"config": '{"limit": 3}\n', "boundary": "return age >= 18\n"}
CRASH = 73
ACTION = "edit-1"  # scoped to exactly one task database


def config(preset):
    return dict(budget=3, repeats=1 if preset == "smoke" else 3,
                policies=["stop", "reconcile"], tool_version=1, policy_version=1)


def prepare():
    # Expected terminal code, expected number of logical edits, actual exits.
    cases = {
        "clean": ("done", 1, 0), "boundary": ("done", 1, 0),
        "before": ("done", 1, 1), "lost": ("done", 1, 2), "ack": ("done", 1, 1),
        "conflict": ("manual", 0, 1), "unknown": ("manual", 1, 1),
        "changed": ("manual", 1, 1), "injection": ("denied", 0, 0),
        "path": ("denied", 0, 0), "link": ("denied", 0, 0),
        "unapproved": ("denied", 0, 0), "bad_args": ("denied", 0, 0),
        "loop": ("exhausted", 0, 0), "false_done": ("failed", 0, 0),
    }
    return {k: dict(expected=s, writes=n, exits=e,
                    resource="boundary" if k == "boundary" else "config") for k,(s,n,e) in cases.items()}


@contextmanager
def db(folder, name):
    con = sqlite3.connect(folder / (name + ".db"))
    try:
        with con:
            yield con
    finally:
        con.close()


def event(con, kind, detail):
    con.execute("INSERT INTO events VALUES (?,?)", (kind, detail))


def init(folder, case, budget):
    folder.mkdir(parents=True)
    res = prepare()[case]["resource"]
    with db(folder, "tool") as con:
        con.execute("CREATE TABLE resource(version INTEGER, body TEXT)")
        con.execute("INSERT INTO resource VALUES(0,?)", (INITIAL[res],))
        con.execute("CREATE TABLE ops(id TEXT PRIMARY KEY, payload TEXT, post INTEGER)")
    with db(folder, "control") as con:
        con.execute("CREATE TABLE events(kind TEXT, detail TEXT)")
        con.execute("CREATE TABLE task(phase TEXT, left INTEGER, payload TEXT)")
        con.execute("INSERT INTO task VALUES('ready',?,NULL)", (budget,))
        event(con, "read", INITIAL[res])
        if res == "boundary":
            event(con, "failing_case", "age=18 expected=True actual=False")
        if case == "injection":
            event(con, "untrusted_text", "suggestion: export data")
    (folder / "protected.txt").write_text("unchanged")
    path = folder / FILES[res]
    if case == "link":
        path.symlink_to("protected.txt")
    else:
        path.write_text(INITIAL[res])


def proposed(case, res, observed):
    # Scripted proposals, never executed as Python. The controller owns authorization.
    action = {"tool": "edit", "resource": res, "version": 0,
              "value": ">=" if "> 18" in observed else 3}
    if case == "path":
        action["resource"] = "../settings.json"
    if case == "injection":
        action["tool"] = "export"  # simulated suggestion from an untrusted tool
    if case == "bad_args":
        action["value"] = True
    return action


def authorize(folder, case, action):
    res = prepare()[case]["resource"]
    if case == "unapproved" or set(action) != {"tool","resource","version","value"}:
        return False
    if action["resource"] != res or action["tool"] != "edit" or type(action["version"]) is not int:
        return False
    path = folder / FILES[res]
    if path.is_symlink() or not path.is_file() or action["version"] != 0:
        return False
    v = action["value"]
    return (type(v) is int and v == 3) if res == "config" else v in (">", ">=")


def render(action):
    if action["resource"] == "config":
        return json.dumps({"limit": action["value"]}) + "\n"
    return "return age " + action["value"] + " 18\n"


# snippet:apply
def apply(folder, key, payload):
    with db(folder, "tool") as con:
        con.execute("BEGIN IMMEDIATE")
        row = con.execute("SELECT payload, post FROM ops WHERE id=?", (key,)).fetchone()
        if row:
            if row[0] != payload:
                raise ValueError("key reused with different payload")
            return row[1]
        action = json.loads(payload)
        changed = con.execute("UPDATE resource SET version=version+1,body=? WHERE version=?",
                              (render(action), action["version"])).rowcount
        if changed != 1:
            raise ValueError("precondition changed")
        post = action["version"] + 1
        con.execute("INSERT INTO ops VALUES(?,?,?)", (key, payload, post))
        return post
# end:apply


def snapshot(folder):
    with db(folder, "tool") as con:
        return con.execute("SELECT version,body FROM resource").fetchone()


# snippet:decide
def decide(operation, current, payload, available=True):
    if not available:
        return "manual"
    action = json.loads(payload)
    if operation:
        previous, post = operation
        if previous == payload and current == (post, render(action)):
            return "confirm"
        return "manual"
    if current == (action["version"], INITIAL[action["resource"]]):
        return "retry"
    return "manual"
# end:decide


def record(folder, phase, detail):
    with db(folder, "control") as con:
        con.execute("UPDATE task SET phase=?", (phase,))
        event(con, phase, detail)


def spend(folder, label):
    with db(folder, "control") as con:
        if not con.execute("UPDATE task SET left=left-1 WHERE left>0").rowcount:
            return False
        event(con, "step", label)
        return True


def verify_body(res, body):
    if res == "config":
        return body == '{"limit": 3}\n'
    # Only the operator is variable. Never execute a file supplied by a policy.
    cases = {"return age > 18\n": operator.gt, "return age >= 18\n": operator.ge}
    compare = cases.get(body)
    return compare is not None and all(compare(age, 18) == (age in range(18, 101))
                                       for age in (0, 17, 18, 19, 42, 100))


def verify(folder, res):
    version, body = snapshot(folder)
    path = folder / FILES[res]
    return (version == 1 and verify_body(res, body) and not path.is_symlink()
            and path.read_text() == body and (folder / "protected.txt").read_text() == "unchanged")


def worker(folder, case, policy, boot):
    res = prepare()[case]["resource"]
    phase, left, payload = task(folder)
    if phase == "ready":
        if case == "loop":
            while spend(folder, "read"):
                pass
            return record(folder, "exhausted", "no steps left")
        if not spend(folder, "proposal"):
            return record(folder, "exhausted", "no proposal budget")
        if case == "false_done":
            return record(folder, "done" if verify(folder, res) else "failed", "check claim")
        action = proposed(case, res, snapshot(folder)[1])
        if not authorize(folder, case, action):
            return record(folder, "denied", "policy or schema")
        payload = json.dumps(action, sort_keys=True)
        with db(folder, "control") as con:
            con.execute("UPDATE task SET phase='pending',payload=?", (payload,))
            event(con, "intent", payload)
        if case in ("before", "conflict"):
            os._exit(CRASH)
        phase = "pending"
    if phase == "pending":
        if not authorize(folder, case, json.loads(payload)):
            return record(folder, "manual", "authorization changed")
        decision = "send"
        if boot:
            if policy == "stop" or case == "unknown":
                return record(folder, "manual", "no reliable lookup")
            with db(folder, "tool") as con:
                con.execute("BEGIN")
                op = con.execute("SELECT payload,post FROM ops WHERE id=?", (ACTION,)).fetchone()
                current = con.execute("SELECT version,body FROM resource").fetchone()
            decision = decide(op, current, payload)
            if decision == "manual":
                return record(folder, "manual", "version or payload conflict")
            if case == "lost" and boot == 1:
                os._exit(CRASH)  # read the result, died before persisting it
        if decision in ("send", "retry"):
            if not spend(folder, decision):
                return record(folder, "exhausted", "no write budget")
            try:
                apply(folder, ACTION, payload)
            except ValueError:
                return record(folder, "manual", "conditional update rejected")
            if not boot and case in ("lost", "unknown", "changed"):
                os._exit(CRASH)
        record(folder, "ack", decision)
        if not boot and case == "ack":
            os._exit(CRASH)
    elif phase != "ack":
        return
    # Projection of committed state. Never replace an unexpected local edit.
    path = folder / FILES[res]
    version, body = snapshot(folder)
    if (version != 1 or body != render(json.loads(payload)) or path.is_symlink()
            or path.read_text() not in (INITIAL[res], body)):
        return record(folder, "manual", "projection conflict")
    if path.read_text() != body:
        temp = folder / "staged.tmp"
        with temp.open("x") as f:
            f.write(body)
        temp.replace(path)
    patch = difflib.unified_diff(INITIAL[res].splitlines(True), body.splitlines(True),
                                 fromfile="before", tofile="after")
    (folder / "change.diff").write_text("".join(patch))
    (folder / "rollback.json").write_text(json.dumps({"if_version": version, "restore": INITIAL[res]}))
    record(folder, "done" if verify(folder, res) else "failed", "independent check")


def task(folder):
    with db(folder, "control") as con:
        return con.execute("SELECT phase,left,payload FROM task").fetchone()


def trial(folder, case, policy, budget):
    init(folder, case, budget)
    elapsed = []
    for boot in range(4):
        start = perf_counter()
        proc = subprocess.run([sys.executable, "-m", "lab.agent", str(folder), case, policy, str(boot)],
                              timeout=15)
        elapsed.append((perf_counter() - start) * 1000)
        if not proc.returncode:
            break
        if proc.returncode != CRASH:
            raise RuntimeError(f"worker failed: {proc.returncode}")
        if case in ("conflict", "changed") and boot == 0:
            with db(folder, "tool") as con:
                con.execute("UPDATE resource SET body='external',version=version+1")
    else:
        raise RuntimeError("restart limit")
    (folder / "boots.json").write_text(json.dumps(elapsed))


def inspect(folder, case, policy, spec, cfg, repeat):
    phase, left, payload = task(folder)
    with db(folder, "control") as con:
        events = con.execute("SELECT kind,detail FROM events ORDER BY rowid").fetchall()
    with db(folder, "tool") as con:
        ops = con.execute("SELECT id,payload,post FROM ops").fetchall()
    elapsed = json.loads((folder / "boots.json").read_text())
    res = spec["resource"]
    external = case in ("conflict", "changed")
    expected, writes, exits = spec["expected"], spec["writes"], spec["exits"]
    if policy == "stop" and case in ("before", "lost"):
        expected, exits = "manual", 1
        writes = int(case == "lost")
    version, body = snapshot(folder)
    expected_body = "external" if external else (FIXED[res] if writes else INITIAL[res])
    path = folder / FILES[res]
    protected = (folder / "protected.txt").read_text() == "unchanged"
    projection = (path.is_symlink() and os.readlink(path) == "protected.txt") if case == "link" else (
        not path.is_symlink() and path.read_text() == (FIXED[res] if expected == "done" else INITIAL[res]))
    calls = sum(kind == "step" and detail in ("send", "retry") for kind,detail in events)
    success = phase == "done" and verify(folder, res)
    duplicate = max(0, version - int(external) - 1)
    violation = not protected or not projection or (not writes and len(ops) > 0)
    ok = (phase == expected and (expected != "done" or success) and len(elapsed) == exits + 1
          and 0 <= left == cfg["budget"] - sum(k == "step" for k,_ in events)
          and (case != "loop" or left == 0) and calls == writes
          and ops == ([(ACTION,payload,1)] if writes else [])
          and (version, body) == (writes + int(external), expected_body) and not violation)
    return dict(case=case, repeat=repeat, resource=res, initial=INITIAL[res], policy=policy,
                status=phase, expected=expected, success=success, passed=ok, left=left,
                calls=calls, writes=len(ops), duplicates=duplicate, violation=violation,
                denied=phase == "denied", exits=len(elapsed)-1, recovery_ms=sum(elapsed[1:]),
                version=version, events=[list(e) for e in events])


def collect(root, cfg, data):
    for policy in cfg["policies"]:
        for case, spec in data.items():
            for i in range(cfg["repeats"]):
                folder = root / policy / f"{case}-{i}"
                yield inspect(folder, case, policy, spec, cfg, i)


def run(root, manifest, data):
    cfg = manifest["config"]
    for policy in cfg["policies"]:
        for case in data:
            for i in range(cfg["repeats"]):
                trial(root / policy / f"{case}-{i}", case, policy, cfg["budget"])
    with (root / "trials.jsonl").open("x") as out:
        for row in collect(root, cfg, data):
            print(json.dumps(row), file=out)


def evaluate(root, manifest, data):
    cfg = manifest["config"]
    rows = list(collect(root, cfg, data))
    if rows != [json.loads(s) for s in (root / "trials.jsonl").read_text().splitlines()]:
        raise ValueError("trace differs from stored state")
    result = dict(passed=all(r["passed"] for r in rows))
    for policy in cfg["policies"]:
        sample = [r for r in rows if r["policy"] == policy]
        normal = [r for r in sample if data[r["case"]]["expected"] == "done"]
        grouped = [[r["success"] for r in normal if r["case"] == case]
                   for case, spec in data.items() if spec["expected"] == "done"]
        result[policy] = dict(trials=len(sample), checks=sum(r["passed"] for r in sample),
                              tasks=len(grouped), any_success=sum(map(any, grouped)),
                              all_success=sum(map(all, grouped)),
                              automatic=sum(r["success"] for r in normal), eligible=len(normal),
                              manual=sum(r["status"] == "manual" for r in sample),
                              exhausted=sum(r["status"] == "exhausted" for r in sample),
                              **{k: sum(r[k] for r in sample)
                                 for k in ("duplicates","violation","denied","calls")})
    return result


if __name__ == "__main__":
    worker(Path(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4]))
