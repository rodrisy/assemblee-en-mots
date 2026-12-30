"""Hostility of every Assembly sentence: does it attack a person, group or the government itself?

    epd-arm python hostility_score.py            # resumable; the queue of hostility_filter.py, else everything
    epd-arm python hostility_score.py --status

Definition and labels: ../data/validation/hostility_an/ (CODEBOOK.md). The tone model's network
(classla/xlm-r-parlasent, layers 17 and 24, averaged over the words) turns a sentence into numbers;
a logistic regression trained on our labels (hostility_model.npz) turns those into one value.
Writes ../data/scores/hostility_v0.1_an/part-*.npz: row number in sentences.csv and the value (log-odds).
On battery it waits below 30 %; it stops when the disk is nearly full.
"""
import csv
import io
import json
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "data"
TONE, OUT = DATA / "scores/parlasent_v0.2.0_an/sentences.csv", DATA / "scores/hostility_v0.1_an"
MODEL, REVISION = "classla/xlm-r-parlasent", "d2b85face108b9a2ad36aa793115810f5efd783b"
CHUNK, BATCH, MAX_TOKENS, LAYERS = 2048, 32, 128, (17, 24)
CUT = -1.0            # what the filter and the live view call a possible attack
CLEAR = 1.0           # what the site calls a clear attack, see CODEBOOK.md: at -1 it wronged the government side
MIN_FREE = 700_000_000
csv.field_size_limit(10 ** 9)


def low_battery() -> bool:
    text = subprocess.run(["pmset", "-g", "batt"], capture_output=True, text=True).stdout
    charge = re.search(r"(\d+)%", text)
    return "Battery Power" in text and charge is not None and int(charge[1]) < 30


class Sentences:
    """The sentences stay in the file and are read when needed: this Mac has 8 GB."""

    def __init__(self) -> None:
        self.file, self.read, starts, tones = TONE.open("rb"), 0, [], []
        rows = csv.reader(self.lines())
        header = next(rows)
        self.column, score = header.index("sentence"), header.index("score")
        starts.append(self.read)
        for row in rows:
            tones.append(float(row[score]))
            starts.append(self.read)
        self.starts, self.tones = np.array(starts, dtype=np.int64), np.array(tones, dtype=np.float32)

    def lines(self):
        for line in self.file:
            self.read += len(line)
            yield line.decode("utf-8")

    def __len__(self) -> int:
        return len(self.tones)

    def __getitem__(self, i: int) -> str:
        self.file.seek(self.starts[i])
        raw = self.file.read(int(self.starts[i + 1] - self.starts[i])).decode("utf-8")
        return next(csv.reader(io.StringIO(raw, newline="")))[self.column]


def finished() -> tuple[np.ndarray, np.ndarray]:
    parts = [np.load(path) for path in sorted(OUT.glob("part-????.npz"))]
    return (np.concatenate([part["row"] for part in parts]), np.concatenate([part["value"] for part in parts])) if parts else (np.array([], dtype=np.int32), np.array([], dtype=np.float32))


def write_attacks(texts) -> None:
    """attacks.csv: the clear attacks, for export_discourse.py."""
    rows, values = finished()
    wanted = dict(zip(rows[values > CLEAR].tolist(), values[values > CLEAR].tolist()))
    with TONE.open(encoding="utf-8", newline="") as file, (OUT / "attacks.csv").open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(["speech_id", "sent_idx", "value"])
        for number, row in enumerate(csv.DictReader(file)):
            if number in wanted:
                writer.writerow([row["speech_id"], row["sent_idx"], round(wanted[number], 3)])
    print(f"{len(wanted)} clear attacks written")


def report(**now) -> None:
    """For hostility_watch.py."""
    path = OUT / "progress.tmp"
    path.write_text(json.dumps({**now, "at": time.time()}, ensure_ascii=False), encoding="utf-8")
    path.rename(OUT / "progress.json")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    texts = Sentences()
    # hostility_filter.py picks the sentences worth reading; without it, all of them
    queue = np.load(OUT / "queue.npy") if (OUT / "queue.npy").exists() else np.argsort(np.digitize(np.round(texts.tones.astype(float), 6), [-0.8, -0.2]), kind="stable")
    rows_done, values_done = finished()
    left = queue[~np.isin(queue, rows_done)]
    print(f"{len(texts)} sentences, {len(rows_done)} scored, {len(left)} to do", flush=True)
    if not len(left):
        write_attacks(texts)
    if "--status" in sys.argv or not len(left):
        return
    import torch
    from transformers import AutoModel, AutoTokenizer
    tokenizer = AutoTokenizer.from_pretrained(MODEL, revision=REVISION, local_files_only=True)
    model = AutoModel.from_pretrained(MODEL, revision=REVISION, local_files_only=True, dtype=torch.float16).to("mps").eval()
    head = np.load(HERE / "hostility_model.npz")
    mean, spread, weights = head["mu"], head["sd"], head["b"]
    (OUT / "meta.json").write_text(json.dumps({"model": MODEL, "revision": REVISION, "layers": LAYERS, "max_tokens": MAX_TOKENS, "hostility_version": "0.1", "sentences": len(texts),
                                               "filtered": (OUT / "queue.npy").exists(), "started_at": datetime.now(timezone.utc).isoformat()}, indent=2))
    number = max((int(path.stem[5:]) for path in OUT.glob("part-????.npz")), default=-1) + 1
    began, done, attacks, latest, state = time.time(), 0, int((values_done > CUT).sum()), "", dict(total=len(left), before=len(rows_done), sentences=len(texts))
    for start in range(0, len(left), CHUNK):
        while low_battery():
            report(state="waiting for power", done=done, attacks=attacks, latest=latest, began=began, **state)
            time.sleep(60)
        if shutil.disk_usage(DATA).free < MIN_FREE:
            report(state="stopped: disk nearly full", done=done, attacks=attacks, latest=latest, began=began, **state)
            raise SystemExit("stopped: the disk is nearly full. Start again to go on from here")
        text = {i: texts[i] for i in left[start:start + CHUNK]}
        rows, values = sorted(text, key=lambda i: len(text[i])), []
        for first in range(0, len(rows), BATCH):
            batch = rows[first:first + BATCH]
            with torch.no_grad():
                encoded = tokenizer([text[i] for i in batch], padding=True, truncation=True, max_length=MAX_TOKENS, return_tensors="pt").to("mps")
                states = model(**encoded, output_hidden_states=True).hidden_states
                mask = encoded["attention_mask"].unsqueeze(-1).float()
                vector = torch.cat([(states[layer].float() * mask).sum(1) / mask.sum(1) for layer in LAYERS], 1).cpu().numpy()
            values.append((vector - mean) / spread @ weights[1:] + weights[0])
            done += len(batch)
            attacks += int((values[-1] > CUT).sum())
            if values[-1].max() > 0:
                latest = text[batch[int(values[-1].argmax())]]
            if first // BATCH % 8 == 7:
                torch.mps.empty_cache()     # it keeps a buffer for every sentence length otherwise, and the Mac swaps
            if first // BATCH % 4 == 3:
                report(state="scoring", done=done, attacks=attacks, latest=latest, began=began, **state)
        partial = OUT / "partial.tmp.npz"
        np.savez(partial, row=np.array(rows, dtype=np.int32), value=np.concatenate(values).astype(np.float32))
        partial.rename(OUT / f"part-{number:04d}.npz")
        number += 1
        print(f"{done} of {len(left)}, {(time.time() - began) / done * (len(left) - done) / 60:.0f} min left", flush=True)
    report(state="finished", done=done, attacks=attacks, latest=latest, began=began, **state)
    write_attacks(texts)
    print("finished", flush=True)


if __name__ == "__main__":
    main()
