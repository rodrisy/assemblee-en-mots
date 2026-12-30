"""Small repairs of the record's wording, shared by the exports so that every page says the same.

* a stage direction that ended up inside a speech is not the speaker's sentence;
* one debate printed under several spellings is one debate.
"""

from __future__ import annotations

import csv
import re
import unicodedata
from collections import Counter, defaultdict
from functools import lru_cache
from itertools import groupby
from operator import itemgetter

_STAGE = re.compile(r"applaudi|coupe le micro|tribunes du public|se lèvent|se dirige vers la tribune|protestations|sanglot", re.I)
_SAME = {"la sante mentale des jeunes": "sante mentale des jeunes",
         "securite retention administrative et la prevention des risques d attentat": "securite retention administrative et prevention des risques d attentat"}


def is_stage_direction(sentence: str) -> bool:
    """"(Applaudissements sur les bancs…)", also when the closing bracket is missing. Never true in the middle of a sentence."""
    opening = sentence.split(".", 1)[0]
    if not (sentence.startswith("(") and _STAGE.search(sentence)):
        return False
    return sentence.endswith(")") or ")" not in sentence and bool(_STAGE.search(opening) or re.match(r"\((L[’'e]|Les|M\.|MM\.|Mmes?) ?", sentence)) and ".H " not in sentence


def debate_names(titles) -> dict[str, str]:
    """title as printed -> one name per debate: without "(suite)", in the spelling used most often."""
    seen, by_key = Counter(titles), defaultdict(Counter)
    plain = {title: re.sub(r"\s*\((suite|fin)\)\s*$", "", " ".join((title or "").split())) for title in seen}
    keys = {}
    for title, name in plain.items():
        key = " ".join(re.findall(r"[a-z0-9]+", unicodedata.normalize("NFD", name.lower()).encode("ascii", "ignore").decode()))
        keys[title] = "motions de censure" if key == "motion de censure" else _SAME.get(key, key)
        by_key[keys[title]][name] += seen[title]
    best = {key: max(names, key=lambda name: (names[name], name)) for key, names in by_key.items()}
    best["motions de censure"] = "Motions de censure"
    return {title: best[key] if key else "" for title, key in keys.items()}


@lru_cache
def repaired_scores(run) -> dict[str, dict]:
    """speech -> new score and shares, only for speeches that held a stage direction. A speech's sentences stand together in the file."""
    csv.field_size_limit(10 ** 9)
    better = {}
    with (run / "sentences.csv").open(encoding="utf-8", newline="") as file:
        rows = csv.reader(file)
        speech, score, sentence = map(next(rows).index, ("speech_id", "score", "sentence"))
        for id_, own in groupby(rows, key=itemgetter(speech)):
            own = list(own)
            kept = [float(row[score]) for row in own if not (row[sentence].startswith("(") and is_stage_direction(row[sentence]))]
            if kept and len(kept) < len(own):
                better[id_] = {"score": sum(kept) / len(kept), "neg_share": sum(one <= -0.3 for one in kept) / len(kept), "pos_share": sum(one >= 0.3 for one in kept) / len(kept)}
    return better
