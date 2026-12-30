"""Second reading of the sentences hostility_score.py found suspicious.

    epd-arm python hostility_second.py embed     # resumable, about 20 minutes on an M2
    epd-arm python hostility_second.py train     # cross-validation, then hostility_second.npz
    epd-arm python hostility_second.py apply     # writes attacks.csv for export_discourse.py

The first model learned from 830 sentences, most of them easy. On 481 flagged sentences read blind, only
about 7 in 10 were attacks. This one learns from every label we have, above all the hard ones near the line,
and decides alone on the sentences the first model put above FIRST. Labels: ../data/validation/hostility_an/.
"""
import csv
import json
import sys
from datetime import datetime, timezone

import numpy as np

from hostility_score import DATA, HERE, MAX_TOKENS, MODEL, OUT, REVISION, Sentences, finished

LABELS = DATA / "validation" / "hostility_an"
SHEETS = ["sheet.csv", "sheet_extra_training.csv", "audit_by_side.csv", "audit_flagged.csv", "second_training.csv", "second_training_top.csv"]
FIRST = -1.0                    # sentences below this stay "no attack"
CLEAR = 1.0                     # above this the site says "clear attack"
LAYERS, BATCH, CHUNK = (17, 20, 24), 32, 4096
FOLDER = OUT / "second"


def labels() -> dict[str, int]:
    """sentence -> 1 for an attack on somebody (level 2 of the codebook), else 0; the test sheet is never read here."""
    found = {}
    for name in SHEETS:
        if (LABELS / name).exists():
            with (LABELS / name).open(encoding="utf-8", newline="") as file:
                found.update({row["sentence"]: int(row["label"] == "2") for row in csv.DictReader(file)})
    return found


def find_rows(known: set[str]) -> dict[str, int]:
    """sentence -> its first row in sentences.csv, kept in labelled_rows.json."""
    at = {}
    with (DATA / "scores/parlasent_v0.2.0_an/sentences.csv").open(encoding="utf-8", newline="") as file:
        for number, row in enumerate(csv.DictReader(file)):
            if row["sentence"] in known:
                at.setdefault(row["sentence"], number)
    (FOLDER / "labelled_rows.json").write_text(json.dumps(at, ensure_ascii=False), encoding="utf-8")
    print(f"{len(known)} labels, {len(at)} found in the speeches", flush=True)
    return at


def embed() -> None:
    import torch
    from transformers import AutoModel, AutoTokenizer
    FOLDER.mkdir(exist_ok=True)
    texts, (rows, values) = Sentences(), finished()
    wanted = set(rows[values > FIRST].tolist())
    at = find_rows(set(labels()))
    done = {int(row) for path in FOLDER.glob("part-*.npz") for row in np.load(path)["row"]}
    todo = np.array(sorted((wanted | set(at.values())) - done))
    print(f"{len(todo)} to embed, {len(done)} done", flush=True)
    if not len(todo):
        return
    tokenizer = AutoTokenizer.from_pretrained(MODEL, revision=REVISION, local_files_only=True)
    model = AutoModel.from_pretrained(MODEL, revision=REVISION, local_files_only=True, dtype=torch.float16).to("mps").eval()
    np.random.default_rng(0).shuffle(todo)
    for start in range(0, len(todo), CHUNK):
        text = {int(i): texts[i] for i in todo[start:start + CHUNK]}
        order, vectors = sorted(text, key=lambda i: len(text[i])), []
        for first in range(0, len(order), BATCH):
            with torch.no_grad():
                encoded = tokenizer([text[i] for i in order[first:first + BATCH]], padding=True, truncation=True, max_length=MAX_TOKENS, return_tensors="pt").to("mps")
                states = model(**encoded, output_hidden_states=True).hidden_states
                mask = encoded["attention_mask"].unsqueeze(-1).float()
                vectors.append(torch.cat([(states[layer].float() * mask).sum(1) / mask.sum(1) for layer in LAYERS], 1).half().cpu().numpy())
            if first // BATCH % 8 == 7:
                torch.mps.empty_cache()
        partial = FOLDER / "partial.tmp.npz"
        np.savez(partial, row=np.array(order, dtype=np.int32), vector=np.concatenate(vectors))
        partial.rename(FOLDER / f"part-{len(done) + start:06d}.npz")
        print(f"{min(start + CHUNK, len(todo))} of {len(todo)}", flush=True)


def load() -> tuple[np.ndarray, np.ndarray]:
    parts = [np.load(path) for path in sorted(FOLDER.glob("part-*.npz"))]
    return np.concatenate([part["row"] for part in parts]), np.concatenate([part["vector"] for part in parts])


def fit(x, y, l2):
    """Logistic regression with an L2 penalty."""
    import torch
    mean, spread = x.mean(0), x.std(0) + 1e-6
    a, t = torch.tensor((x - mean) / spread, dtype=torch.float32), torch.tensor(y, dtype=torch.float32)
    b = torch.zeros(a.shape[1] + 1, requires_grad=True)
    optimizer = torch.optim.LBFGS([b], max_iter=150, line_search_fn="strong_wolfe")

    def closure():
        optimizer.zero_grad()
        loss = torch.nn.functional.binary_cross_entropy_with_logits(a @ b[1:] + b[0], t, reduction="sum") + l2 * (b[1:] ** 2).sum() / 2
        loss.backward()
        return loss

    optimizer.step(closure)
    return mean.astype(np.float32), spread.astype(np.float32), b.detach().numpy()


def predict(model, x):
    return ((x.astype(np.float32) - model[0]) / model[1]) @ model[2][1:] + model[2][0]


def average_precision(y, p) -> float:
    order = np.argsort(-p)
    hits = np.cumsum(y[order])
    return float((hits / np.arange(1, len(y) + 1))[y[order] == 1].mean())


def labelled():
    rows, vectors = load()
    where = {int(row): number for number, row in enumerate(rows)}
    known = labels()
    at = json.loads((FOLDER / "labelled_rows.json").read_text(encoding="utf-8"))
    if set(known) - set(at):
        at = find_rows(set(known))
    pairs = [(where[row], known[sentence], row) for sentence, row in at.items() if sentence in known and row in where]
    index, y, own = (np.array(column) for column in zip(*pairs))
    return rows, vectors, index, y, own


def train() -> None:
    """Out-of-fold results on the labels the first model found suspicious, then a fit on all of them."""
    rows, vectors, index, y, own = labelled()
    first = dict(zip(*(column.tolist() for column in finished())))
    old = np.array([first.get(int(row), -9.0) for row in own])
    hard, x = old > FIRST, vectors[index].astype(np.float32)
    print(f"{len(y)} labels, {int(y.sum())} attacks; {int(hard.sum())} suspicious, {int(y[hard].sum())} of them attacks")
    print(f"first model on the suspicious ones: average precision {average_precision(y[hard], old[hard]):.3f}")
    best = None
    size = x.shape[1] // len(LAYERS)
    for name, columns in {"17": slice(0, size), "20": slice(size, 2 * size), "24": slice(2 * size, None), "all": slice(None)}.items():
        for l2 in (300, 1000, 3000):
            p = out_of_fold(x[:, columns], y, l2)
            score = average_precision(y[hard], p[hard])
            print(f"  layer {name:4} l2 {l2:5}: {score:.3f}", flush=True)
            if best is None or score > best[0]:
                best = (score, name, columns, l2, p)
    score, name, columns, l2, p = best
    for cut in (-1, -0.5, 0, 0.5, 1, 1.5, 2):
        flagged = hard & (p > cut)
        print(f"  cut {cut:+.1f}: {int(flagged.sum())} flagged, {y[flagged].mean():.2f} right, {y[flagged].sum() / y[hard].sum():.2f} of the suspicious attacks found")
    start, stop, _ = columns.indices(x.shape[1])
    mean, spread, b = fit(x[:, columns], y, l2)
    np.savez(HERE / "hostility_second.npz", mean=mean, spread=spread, b=b, columns=[start, stop], l2=l2, labels=len(y))


def out_of_fold(x, y, l2, folds=5):
    fold, p = np.random.default_rng(0).permutation(len(y)) % folds, np.zeros(len(y))
    for k in range(folds):
        p[fold == k] = predict(fit(x[fold != k], y[fold != k], l2), x[fold == k])
    return p


def second_values() -> dict[int, float]:
    """row in sentences.csv -> value of the second reading, for every sentence the first model put above FIRST."""
    model = np.load(HERE / "hostility_second.npz")
    rows, vectors = load()
    start, stop = model["columns"]
    values = np.concatenate([predict((model["mean"], model["spread"], model["b"]), vectors[i:i + 8192, start:stop]) for i in range(0, len(rows), 8192)])
    first_rows, first = finished()
    suspicious = set(first_rows[first > FIRST].tolist())
    return {int(row): float(value) for row, value in zip(rows, values) if int(row) in suspicious}


def apply() -> None:
    wanted = {row: value for row, value in second_values().items() if value > CLEAR}
    with (DATA / "scores/parlasent_v0.2.0_an/sentences.csv").open(encoding="utf-8", newline="") as file, (OUT / "attacks.csv").open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(["speech_id", "sent_idx", "value"])
        for number, row in enumerate(csv.DictReader(file)):
            if number in wanted:
                writer.writerow([row["speech_id"], row["sent_idx"], round(wanted[number], 3)])
    (OUT / "second_meta.json").write_text(json.dumps({"model": MODEL, "revision": REVISION, "hostility_version": "0.2", "layers": LAYERS, "first": FIRST, "cut": CLEAR,
                                                      "attacks": len(wanted), "at": datetime.now(timezone.utc).isoformat()}, indent=2))
    print(f"{len(wanted)} clear attacks written")


if __name__ == "__main__":
    {"embed": embed, "train": train, "apply": apply}[sys.argv[1]]()
