"""Speeches of the presidential candidates, and what they are compared with, for the tone model.

    epd-arm python tone_candidates.py

Who is in: everybody Toute l'Europe listed as declared on 24 December 2026, plus Xavier Bertrand,
who said he would declare. The list is provisional until the Constitutional Council's.
A candidate without a parliamentary record since 2003 stays on the list with no speeches.

A speech counts under the job the speaker held that day (``government`` or ``parliament``), because
ministers answering questions and opposition members do not speak alike. Each candidate is compared
with up to ``BASELINE`` random speeches by others in the same chamber, job and legislative term.

Not collected here: the 17th Assembly (all of it is scored in the main run) and the EU Parliament
(already scored in data/scores/parlasent_v0.2.0_fr).
"""

from __future__ import annotations

import json
import random
import re
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(Path(__file__).resolve().parent)]
from fr import debates, senate  # noqa: E402
from prepare_speeches import MIN_WORDS  # noqa: E402
from prepare_speeches_fr import clean  # noqa: E402

BASELINE, SEED = 300, 42
OUT = ROOT / "data" / "processed_candidates"
CANDIDATES = json.loads((Path(__file__).parent / "candidates.json").read_text())
MINISTER = re.compile(r"ministre|secrétaire d.[ée]tat|garde des sceaux|haut.commissaire", re.I)
CHAIR = re.compile(r"^\W*(?:vice-)?présidente?\b(?! de la commission| du groupe)", re.I)
TERMS = [("2024-07-18", 17), ("2022-06-22", 16), ("2017-06-21", 15), ("2012-06-20", 14), ("2007-06-20", 13), ("2002-06-19", 12)]


def term(day: str) -> int:
    return next(number for start, number in TERMS if day >= start)


def senate_rows():
    # Recent files often leave a minister's role out, but every senator is in the Senate's own list.
    listing = (ROOT / "data/raw_senat/ODSEN_GENERAL.csv").read_text(encoding="cp1252", errors="replace")
    senators = set(re.findall(r"^(\d{5}[A-Z]),", listing, re.M))
    for blocks in senate.read_archive(ROOT / "data/raw_senat/cri.zip"):
        ministers = {b.person for b in blocks if MINISTER.search(b.role)}
        for b in blocks:
            if b.person and not CHAIR.search(b.role):
                yield {"id": f"S:{b.day}:{b.number}", "chamber": "Senate", "person": b.person, "speaker": b.speaker, "date": str(b.day),
                       "job": "government" if b.person in ministers or b.person not in senators else "parliament", "title": b.debate, "text": b.text}


def assembly_rows(path: Path):
    for speeches in debates.read_archive(path, workers=1):
        ministers = {s.member for s in speeches if MINISTER.search(s.role or "")}
        for s in speeches:
            if s.kind == "speech":
                yield {"id": f"A:{s.record}:{s.position}", "chamber": "Assembly", "person": s.member, "speaker": s.speaker, "date": str(s.day),
                       "job": "government" if s.member in ministers else "parliament", "title": s.debate, "text": s.text}


def main() -> None:
    owner = {(c, person): who["name"] for who in CANDIDATES for c, ids in who["ids"].items() for person in ids}
    rng, kept, pools, seen, short = random.Random(SEED), [], defaultdict(list), defaultdict(int), defaultdict(int)
    archives = sorted((ROOT / "data/raw_an").glob("term1[56]/*.xml.zip"))
    usable = [path for path in archives if zipfile.is_zipfile(path)]
    print("incomplete download, left out:", [path.name for path in archives if path not in usable])
    sources = [senate_rows()] + [assembly_rows(path) for path in usable]
    for rows in sources:
        for row in rows:
            row["term"], row["candidate"] = term(row["date"]), owner.get((row["chamber"], row["person"]))
            long_enough = len(row["text"].split()) >= MIN_WORDS
            if row["candidate"]:
                kept.append(row) if long_enough else short.__setitem__(row["candidate"], short[row["candidate"]] + 1)
            elif long_enough:            # reservoir sample: every speech has the same chance
                context = (row["chamber"], row["job"], row["term"])
                seen[context] += 1
                if len(pools[context]) < BASELINE:
                    pools[context].append(row)
                elif (slot := rng.randrange(seen[context])) < BASELINE:
                    pools[context][slot] = row
    df = pd.DataFrame(kept)
    needed = set(zip(df.chamber, df.job, df.term))
    df = pd.concat([df] + [pd.DataFrame(pools[c]) for c in needed if pools[c]], ignore_index=True)
    df["text_clean"] = df.text.map(lambda text: clean(text)[0])
    df["clean_words"] = df.text_clean.str.split().str.len()
    df["speech_type"] = df.chamber + " " + df.job
    df["exclude_reason"] = None
    df.loc[df.clean_words < MIN_WORDS, "exclude_reason"] = "too_short"
    OUT.mkdir(parents=True, exist_ok=True)
    df.drop(columns=["text", "text_clean"]).to_csv(OUT / "candidates_flags.csv", index=False)
    keep = df[df.exclude_reason.isna()].drop(columns="text").drop_duplicates("id").sample(frac=1, random_state=SEED)
    keep.to_csv(OUT / "analysis_set_candidates.csv", index=False)
    (OUT / "baseline_population.json").write_text(json.dumps({" ".join(map(str, k)): v for k, v in sorted(seen.items())}, indent=1))
    print("under 50 words, not scored:", dict(short))
    print(keep[keep.candidate.notna()].groupby(["candidate", "chamber", "job", "term"]).clean_words.agg(["size", "sum"]).to_string())
    print("baseline", int(keep.candidate.isna().sum()), "ids unique", keep.id.is_unique, "population", dict(seen))


if __name__ == "__main__":
    main()
