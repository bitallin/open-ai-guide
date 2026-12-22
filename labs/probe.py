"""Read-only analysis of predictions on clean transitions in a saved CPU run."""
import argparse
import json
from pathlib import Path

import torch
from lab.training import EOS, TinyLM, batch, prepare


@torch.no_grad()
def probe(root):
    data = json.loads((root / "fixture.json").read_text())
    if data != prepare():
        raise ValueError("unexpected fixture")
    torch.set_num_threads(1)
    model = TinyLM().eval()
    model.load_state_dict(torch.load(root / "continuous.pt", map_location="cpu", weights_only=True))
    out = {}
    for split in ("valid", "novel"):
        x, y = batch(data[split])
        pos = torch.arange(x.size(1))
        absolute = torch.tensor([r["offset"] for r in data[split]])[:, None] + pos
        # Use only adjacent clean symbols, with >= 2 visible tokens, excluding EOS and padding.
        clean = (pos >= 1) & (absolute != 12) & (absolute != 13) & (y >= 0) & (y < EOS)
        probs = model(x).softmax(-1)[clean]
        target = y[clean].unsqueeze(1)
        familiar = (x[clean].unsqueeze(1) + torch.tensor([1, 3, 5])) % EOS
        in_set = (target == familiar).any(1)
        if not torch.all(in_set == (split == "valid")):
            raise ValueError("unexpected transition")
        out[split] = dict(count=int(clean.sum()),
                          familiar_mass=probs.gather(1, familiar).sum(1).mean().item(),
                          correct_mass=probs.gather(1, target).mean().item())
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("run", type=Path)
    print(json.dumps(probe(parser.parse_args().run), indent=2))
