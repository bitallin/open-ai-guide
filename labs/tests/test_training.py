import math
from unittest import TestCase

import torch
from torch.nn import functional as F
from lab import training as t


class Training(TestCase):
    def setUp(self):
        torch.set_num_threads(1)
        torch.manual_seed(17)

    def test_independent_labels(self):
        x, y = t.pair([1, 4, 7, 31])
        self.assertEqual(x[:4], [1, 4, 7, 0])
        self.assertEqual(y[:4], [4, 7, 31, -100])
        with self.assertRaisesRegex(ValueError, "label shift"):
            t.checks(t.TinyLM(), "shift")

    def test_attention_matches_sdpa(self):
        q, k, v = torch.randn(3, 2, 4, 7, 16)
        out, weights = t.attend(q, k, v)
        self.assertEqual(weights.triu(1).count_nonzero().item(), 0)
        torch.testing.assert_close(out, F.scaled_dot_product_attention(q, k, v, is_causal=True))

    def test_causal_prefix_and_gradients(self):
        model = t.TinyLM()
        t.checks(model, None)
        with self.assertRaisesRegex(ValueError, "future token"):
            t.checks(model, "mask")
        x, y = t.batch(t.prepare()["valid"][:4])
        logits = model(x)
        self.assertEqual(tuple(logits.shape), (4, 32, 32))
        loss, n = t.loss_parts(logits, y)
        (loss / n).backward()
        self.assertTrue(all(p.grad is not None and p.grad.isfinite().all() for p in model.parameters()))

    def test_ignore_pads_and_empty_batch(self):
        y = torch.tensor([[0, -100, -100], [1, 0, 1]])
        z = torch.zeros(2, 3, 2)
        z[0, 1:, 0] = 100
        loss, n = t.loss_parts(z, y)
        self.assertEqual(n, 4)
        self.assertAlmostEqual(loss.item() / n, math.log(2), places=6)
        with self.assertRaisesRegex(ValueError, "no valid"):
            t.loss_parts(z, torch.full_like(y, -100))

    def test_split_checks_are_independent(self):
        rows = t.prepare()
        t.check_splits(rows)
        rows["valid"].append(dict(rows["train"][0], source="extra"))
        with self.assertRaisesRegex(ValueError, "window overlap"):
            t.check_splits(rows)
        rows["valid"][-1] = dict(rows["train"][0], tokens=[9, 9, 9])
        with self.assertRaisesRegex(ValueError, "source overlap"):
            t.check_splits(rows)
