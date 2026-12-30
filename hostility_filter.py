"""Which sentences need the big model? A small, fast one throws out the obvious non-attacks first.

    epd-arm python hostility_filter.py       # about 1 minute; writes queue.npy and filter.json

The small model (word-piece n-grams) learns from the sentences the big model has already scored: nearly all
the most negative ones and a random sample of the others. All sentences with tone <= -0.8 are read in full;
of the others only the KEEP share most likely to be attacks. Skipped sentences count as no attack.
Tested on the random sample, each half predicted by a filter that had not seen it.
"""
import json

import numpy as np
import torch
from transformers import AutoTokenizer

import hostility_score as big

KEEP, BUCKETS = 0.10, 1 << 20


def features(texts, rows, tokenizer) -> list[np.ndarray]:
    found = []
    for start in range(0, len(rows), 20000):
        for ids in tokenizer([texts[i] for i in rows[start:start + 20000]], truncation=True, max_length=big.MAX_TOKENS)["input_ids"]:
            u = np.array(ids, dtype=np.int64)
            found.append((np.concatenate([u * 7919, u[:-1] * 1000003 + u[1:] * 31 + 1, u[:-2] * 999983 + u[1:-1] * 10007 + u[2:] * 101 + 2]) % BUCKETS).astype(np.int32))
    return found


def bag(found, index):
    chosen = [found[i] for i in index]
    return torch.from_numpy(np.concatenate(chosen)), torch.from_numpy(np.cumsum([0] + [len(one) for one in chosen[:-1]], dtype=np.int32))


def train(found, target, weight):
    words = torch.nn.EmbeddingBag(BUCKETS, 24, mode="mean")
    torch.nn.init.normal_(words.weight, 0, 0.05)
    top = torch.nn.Sequential(torch.nn.Linear(24, 32), torch.nn.ReLU(), torch.nn.Linear(32, 1))
    optimiser = torch.optim.Adam([*words.parameters(), *top.parameters()], lr=3e-3)
    target, weight = torch.tensor(target, dtype=torch.float32), torch.tensor(weight, dtype=torch.float32)
    for epoch in range(3):
        for index in np.array_split(np.random.default_rng(epoch).permutation(len(found)), len(found) // 1024):
            loss = ((top(words(*bag(found, index)))[:, 0] - target[index]) ** 2 * weight[index]).mean()
            optimiser.zero_grad()
            loss.backward()
            optimiser.step()

    def predict(some):
        with torch.no_grad():
            return np.concatenate([top(words(*bag(some, index)))[:, 0].numpy() for index in np.array_split(np.arange(len(some)), max(1, len(some) // 4096))])
    return predict


def main() -> None:
    torch.set_num_threads(4)
    torch.manual_seed(0)
    rng = np.random.default_rng(1)
    texts = big.Sentences()
    value = np.full(len(texts), np.nan)
    rows, values = big.finished()
    value[rows] = values
    level = np.digitize(np.round(texts.tones.astype(float), 6), [-0.8, -0.2])
    negative, sample = np.where((level == 0) & ~np.isnan(value))[0], np.sort(np.load(big.OUT / "random_sample.npy"))
    negative = rng.choice(negative, min(160000, len(negative)), replace=False)
    tokenizer = AutoTokenizer.from_pretrained(big.MODEL, revision=big.REVISION, local_files_only=True)
    known, tried = features(texts, negative, tokenizer), features(texts, sample, tokenizer)
    fit = lambda index: train(known + [tried[i] for i in index], np.r_[value[negative], value[sample[index]]], np.r_[np.ones(len(known)), np.full(len(index), 4.0)])
    half, guess = rng.permutation(len(sample)) % 2, np.zeros(len(sample))
    for part in (0, 1):
        index = np.where(half == part)[0]
        guess[index] = fit(np.where(half != part)[0])([tried[i] for i in index])
    size = {k: int((level == k).sum()) for k in (1, 2)}
    share = np.array([size[k] / (level[sample] == k).sum() for k in level[sample]])
    order = np.argsort(-guess)
    kept = np.zeros(len(sample), dtype=bool)
    kept[order[np.cumsum(share[order]) <= KEEP * share.sum()]] = True
    attack = value[sample] > big.CUT
    others, first = float((share * attack).sum()), float((value[negative] > big.CUT).mean() * (level == 0).sum())
    missed = float((share * (attack & ~kept)).sum())
    predict = fit(np.arange(len(sample)))
    rest = np.where((level > 0) & np.isnan(value))[0]
    scores = np.concatenate([predict(features(texts, rest[start:start + 50000], tokenizer)) for start in range(0, len(rest), 50000)])
    chosen = rest[np.argsort(-scores)][:int(KEEP * len(rest))]
    queue = np.concatenate([np.where((level == 0) & np.isnan(value))[0], chosen]).astype(np.int32)
    np.save(big.OUT / "queue.npy", queue)
    facts = {"keep": KEEP, "sample": len(sample), "attacks_in_sample": int(attack.sum()), "caught_among_others": round(1 - missed / others, 3), "missed_of_all_attacks": round(missed / (others + first), 4),
             "queue": len(queue), "skipped": len(rest) - len(chosen)}
    (big.OUT / "filter.json").write_text(json.dumps(facts, indent=2))
    print(facts)


if __name__ == "__main__":
    main()
