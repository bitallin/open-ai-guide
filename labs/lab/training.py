"""A decoder-only language model and its falsifiable controls. CPU, single thread."""
import json
import math
import random
import subprocess
import sys
from pathlib import Path
from time import perf_counter

import torch
from torch import nn
from torch.nn import functional as F

VOCAB, EOS, IGNORE, T = 32, 31, -100, 32
WIDTH, HEADS, BATCH = 64, 4, 8


def config(preset):
    return dict(torch=str(torch.__version__), vocab=VOCAB, context=T, width=WIDTH,
                layers=2, heads=HEADS, batch=BATCH, steps=96 if preset == "cpu" else 12,
                precision="fp32", order_seed=2718, threads=1, lr=0.003, weight_decay=0.01)


def prepare():
    # A source contributes two windows, each target position counted once.
    rng = random.Random(1907)
    examples = {s: [] for s in ("train", "valid", "novel")}
    for stride in [1, 3, 5, 7]:
        starts = list(range(31))
        rng.shuffle(starts)
        for j, start in enumerate(starts):
            split = "novel" if stride == 7 else ("valid" if j < 6 else "train")
            sequence = [(start + stride * i) % 31 for i in range(rng.randint(50, 63))]
            # A rare local perturbation, not a change to the underlying step.
            sequence[13] = (sequence[13] + rng.randint(1, 30)) % 31
            sequence.append(EOS)
            for offset in (0, T):
                examples[split].append(dict(source=f"{stride}-{start}", offset=offset,
                                            tokens=sequence[offset:offset + T + 1]))
    return examples


def check_splits(data):
    owners, fragments = {}, {}
    for split, rows in data.items():
        for row in rows:
            if owners.setdefault(row["source"], split) != split:
                raise ValueError("source overlap")
            if fragments.setdefault(tuple(row["tokens"]), split) != split:
                raise ValueError("window overlap")


# snippet:shift
def pair(tokens, broken=False):
    x, y = tokens[:-1], tokens[1:]
    if broken:
        y = x
    return x + [0] * (T - len(x)), y + [IGNORE] * (T - len(y))
# end:shift


def batch(rows):
    x, y = zip(*(pair(row["tokens"]) for row in rows))
    return torch.tensor(x), torch.tensor(y)


# snippet:attention
def attend(q, k, v, causal=True):
    scores = (q @ k.transpose(-1, -2)) / math.sqrt(q.size(-1))
    if causal:
        future = torch.ones_like(scores, dtype=torch.bool).triu(1)
        scores = scores.masked_fill(future, -torch.inf)
    weights = scores.softmax(dim=-1)
    return weights @ v, weights
# end:attention


class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.norm1, self.norm2 = nn.LayerNorm(WIDTH), nn.LayerNorm(WIDTH)
        self.qkv = nn.Linear(WIDTH, 3 * WIDTH)
        self.mix = nn.Linear(WIDTH, WIDTH)
        self.ff = nn.Sequential(nn.Linear(WIDTH, 4 * WIDTH), nn.GELU(), nn.Linear(4 * WIDTH, WIDTH))

    def forward(self, x, causal):
        b, t, _ = x.shape
        packed = self.qkv(self.norm1(x)).view(b, t, 3, HEADS, WIDTH // HEADS)
        q, k, v = packed.permute(2, 0, 3, 1, 4).unbind(0)
        ctx, _ = attend(q, k, v, causal)
        x = x + self.mix(ctx.transpose(1, 2).reshape(b, t, WIDTH))
        return x + self.ff(self.norm2(x))


class TinyLM(nn.Module):
    def __init__(self):
        super().__init__()
        self.token = nn.Embedding(VOCAB, WIDTH)
        self.position = nn.Embedding(T, WIDTH)
        self.blocks = nn.ModuleList([Block(), Block()])
        self.readout = nn.Sequential(nn.LayerNorm(WIDTH), nn.Linear(WIDTH, VOCAB))

    def forward(self, ids, causal=True):
        x = self.token(ids) + self.position(torch.arange(ids.size(1)))
        for block in self.blocks:
            x = block(x, causal)
        return self.readout(x)


# snippet:loss
def loss_parts(logits, y):
    n = int((y != IGNORE).sum())
    if n == 0:
        raise ValueError("no valid tokens")
    total = F.cross_entropy(logits.flatten(0, 1), y.flatten(),
                            ignore_index=IGNORE, reduction="sum")
    return total, n
# end:loss


def checks(model, fault):
    _, y = pair([4, 9, 2, EOS], fault == "shift")
    if y[:4] != [9, 2, EOS, IGNORE]:
        raise ValueError("incorrect label shift")
    x = torch.tensor([[4, 9, 2, 6, 8]])
    alt = x.clone()
    alt[0, 3] = 17
    with torch.no_grad():
        a, b = (model(ids, causal=fault != "mask") for ids in [x, alt])
        if not torch.allclose(a[:, :3], b[:, :3], atol=1e-6, rtol=0):
            raise ValueError("future token changed prefix")
        if torch.allclose(a[:, 3], b[:, 3]):
            raise ValueError("degenerate perturbation")


def init(seed, cfg):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    torch.manual_seed(seed)
    model = TinyLM()
    opt = torch.optim.AdamW(model.parameters(), lr=cfg["lr"], weight_decay=cfg["weight_decay"])
    schedule = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=cfg["steps"])
    return model, opt, schedule


def overfit(rows, seed, cfg):
    model, opt, _ = init(seed, cfg)
    x, y = batch(rows[:2])
    curve = []
    for _ in range(40):
        total, n = loss_parts(model(x), y)
        value = total / n
        curve.append(value.item())
        opt.zero_grad()
        value.backward()
        opt.step()
    return curve


def train(root, manifest, rows, resume=False):
    cfg = manifest["config"]
    model, opt, scheduler = init(manifest["seed"], cfg)
    # Cursor indexes the shuffled stream, not a count of valid targets.
    order = torch.randperm(len(rows), generator=torch.Generator().manual_seed(cfg["order_seed"])).tolist()
    cut = cfg["steps"] // 2
    cursor = start = 0
    if resume:
        state = torch.load(root / "half.pt", map_location="cpu", weights_only=True)
        model.load_state_dict(state["model"])
        opt.load_state_dict(state["optimizer"])
        scheduler.load_state_dict(state["scheduler"])
        torch.set_rng_state(state["rng"])
        order, start = state["order"], state["step"]
        cursor = state["cursor"]
        first = [order[(cursor + i) % len(order)] for i in range(BATCH)]
        reference = (root / "continuous.jsonl").read_text().splitlines()[start]
        if first != json.loads(reference)["ids"]:
            raise ValueError(f"resume mismatch: ids at step {start+1}")
    name = "resumed" if resume else "continuous"
    with (root / (name + ".jsonl")).open("x") as trace:
        for step in range(start, cfg["steps"]):
            then = perf_counter()
            ids = [order[(cursor + i) % len(order)] for i in range(BATCH)]
            cursor += BATCH
            x, y = batch([rows[i] for i in ids])
            opt.zero_grad(set_to_none=True)
            total, n = loss_parts(model(x), y)
            mean = total / n
            mean.backward()
            norm = nn.utils.clip_grad_norm_(model.parameters(), 1.0, error_if_nonfinite=True)
            lr = opt.param_groups[0]["lr"]
            opt.step()
            scheduler.step()
            log = dict(step=step + 1, ids=ids, lr=lr, tokens=n, nll=mean.item(),
                       grad_norm=norm.item(), ms=(perf_counter() - then) * 1000)
            print(json.dumps(log), file=trace)
            if step + 1 == cut:
                torch.save(dict(step=cut, cursor=cursor, order=order, model=model.state_dict(),
                                optimizer=opt.state_dict(), scheduler=scheduler.state_dict(),
                                rng=torch.get_rng_state()), root / "half.pt")
    torch.save(model.state_dict(), root / (name + ".pt"))


def run(root, manifest, data):
    fault = manifest["fault"]
    if fault == "split":
        data["valid"].append(data["train"][0])
    check_splits(data)
    seed, cfg = manifest["seed"], manifest["config"]
    checks(init(seed, cfg)[0], fault)
    curve = overfit(data["train"], seed, cfg)
    (root / "overfit.json").write_text(json.dumps(curve))
    train(root, manifest, data["train"])
    if fault == "cursor":
        state = torch.load(root / "half.pt", weights_only=True)
        state["cursor"] = 0
        torch.save(state, root / "half.pt")
    # A fresh interpreter must restore state before reading another batch.
    if fault == "cursor":
        train(root, manifest, data["train"], resume=True)
    else:
        subprocess.run([sys.executable, "-m", "lab.training", str(root)], check=True)
    compare(root, cfg["steps"])


def compare(root, steps):
    def log(name):
        return [json.loads(s) for s in (root / (name + ".jsonl")).read_text().splitlines()]
    full, resumed = log("continuous"), log("resumed")
    if len(full) != steps or len(resumed) != steps // 2:
        raise ValueError("incomplete run")
    for a, b in zip(full[steps // 2:], resumed):
        for field in ("step", "ids", "lr", "tokens", "nll", "grad_norm"):
            if a[field] != b[field]:
                raise ValueError(f"resume mismatch: {field} at step {a['step']}")
    return full


@torch.no_grad()
def score(model, rows, log_unigram):
    total = count = uni = 0
    for i in range(0, len(rows), BATCH):
        x, y = batch(rows[i:i + BATCH])
        loss, n = loss_parts(model(x), y)
        total += loss.item()
        count += n
        uni -= log_unigram[y[y != IGNORE]].sum().item()
    return dict(tokens=count, uniform=math.log(VOCAB), unigram=uni / count,
                nll=total / count, ppl=math.exp(total / count))


def evaluate(root, manifest, data):
    check_splits(data)
    cfg = manifest["config"]
    model = init(manifest["seed"], cfg)[0].eval()
    full = compare(root, cfg["steps"])
    a, b = [torch.load(root / (k + ".pt"), map_location="cpu", weights_only=True)
            for k in ("continuous", "resumed")]
    model.load_state_dict(a)
    delta = max((a[k] - b[k]).abs().max().item() for k in a)
    curve = json.loads((root / "overfit.json").read_text())
    _, labels = batch(data["train"])
    freq = torch.bincount(labels[labels != IGNORE], minlength=VOCAB).double() + 1
    log_uni = (freq / freq.sum()).log()
    scores = {k: score(model, data[k], log_uni) for k in ("valid", "novel")}
    return dict(passed=delta == 0 and curve[-1] < curve[0] * 0.2,
                overfit=[curve[0], curve[-1]], max_parameter_delta=delta,
                trained_tokens=sum(x["tokens"] for x in full), steps=len(full), **scores)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    train(folder, json.loads((folder / "manifest.json").read_text()),
          json.loads((folder / "fixture.json").read_text())["train"], resume=True)
