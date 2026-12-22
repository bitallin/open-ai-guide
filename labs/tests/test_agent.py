import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from lab import agent as a


class Recovery(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "test"
        self.payload = json.dumps(a.proposed("clean", "config", a.INITIAL["config"]), sort_keys=True)

    def test_repeated_key_and_conflict(self):
        a.init(self.path, "clean", 3)
        for _ in range(2):
            self.assertEqual(a.apply(self.path, "k", self.payload), 1)
        with self.assertRaisesRegex(ValueError, "different payload"):
            a.apply(self.path, "k", self.payload.replace("3", "4"))
        with self.assertRaisesRegex(ValueError, "precondition"):
            a.apply(self.path, "other", self.payload)
        self.assertEqual(a.snapshot(self.path), (1, a.FIXED["config"]))

    def test_absence_requires_authority(self):
        current = (0, a.INITIAL["config"])
        self.assertEqual(a.decide(None, current, self.payload), "retry")
        self.assertEqual(a.decide(None, current, self.payload, False), "manual")
        self.assertEqual(a.decide(None, (1, current[1]), self.payload), "manual")
        self.assertEqual(a.decide((self.payload, 1), (2, a.FIXED["config"]), self.payload), "manual")

    def test_budget_does_not_reset(self):
        a.trial(self.path, "before", "reconcile", 1)
        self.assertEqual(a.task(self.path)[:2], ("exhausted", 0))
        self.assertEqual(a.snapshot(self.path)[0], 0)

    def test_boundary_oracle_rejects_unrelated_edit(self):
        self.assertFalse(a.verify_body("boundary", a.INITIAL["boundary"]))
        self.assertTrue(a.verify_body("boundary", a.FIXED["boundary"]))
        self.assertFalse(a.verify_body("boundary", a.FIXED["boundary"] + "other"))

    def test_malformed_and_unapproved(self):
        a.init(self.path, "clean", 3)
        good = json.loads(self.payload)
        for change in ({"value": True}, {"tool": "other"}, {"version": False},
                       {"extra": 1}, {"resource": "../rule.py"}):
            self.assertFalse(a.authorize(self.path, "clean", {**good, **change}))
        self.assertFalse(a.authorize(self.path, "unapproved", good))

    def test_matrix_and_independent_recheck(self):
        root = self.path
        root.mkdir()
        manifest = {"config": a.config("smoke")}
        data = a.prepare()
        a.run(root, manifest, data)
        report = a.evaluate(root, manifest, data)
        self.assertTrue(report["passed"])
        self.assertEqual(report["stop"]["automatic"], 3)
        self.assertEqual(report["reconcile"]["automatic"], 5)
        (root / "reconcile/lost-0/protected.txt").write_text("modified")
        with self.assertRaisesRegex(ValueError, "trace differs"):
            a.evaluate(root, manifest, data)
