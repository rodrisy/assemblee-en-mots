"""Scores -> data/france/tone.json: every deputy's and candidate's tone beside comparable speakers.

    epd-arm python tone_summary.py

``score`` runs from -1 to +1, the mean of a speech's sentences; an average here is the mean over
speeches. It measures how negative the wording is, and wording about a grim topic counts as well.
The model reads French too negative, so only differences between French texts mean anything.

Compared with whom: ministers with ministers; members with members on the same side of the
government that day (fr/sides.py), in the same chamber and term. Members without a declared side
are set beside all members. The EU Parliament has no government side, so it is not split.

A difference is given with a 95 % range from 1,000 resamples: whole sitting days of the person,
whole speakers of the comparison group, because speeches of one day or one person are alike.
``debate``: the same person against everybody else in the same debate on the same day, which takes
out most of the topic. Only possible where all speeches are scored (17th Assembly, EU Parliament).
"""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
from fr.sides import UNALIGNED, Sides  # noqa: E402
from fr.wording import debate_names, repaired_scores  # noqa: E402

ACTORS = ROOT / "data/raw_an/2026-12-28/acteurs_historique.json.zip"
SENATE_GROUPS = ROOT / "data/raw_senat/ODSEN_HISTOGROUPES.csv"
SCORES = ROOT / "data" / "scores"
RUNS = {"assembly": "parlasent_v0.2.0_an", "candidates": "parlasent_v0.2.0_candidates", "europarl": "parlasent_v0.2.0_fr"}
MIN_SPEECHES = 20            # below this no average is shown
COLUMNS = ["id", "person", "speaker", "date", "title", "context", "score", "neg_share", "pos_share"]


def with_side(scores: pd.DataFrame, sides: Sides) -> pd.DataFrame:
    """``context`` gets a fourth part for members: the side their group was on that day."""
    scores["pool"] = scores.context
    member = scores.context.str.contains("|parliament|", regex=False)
    scores.loc[member, "context"] += ["|" + sides.side(row.context.split("|")[0], row.person, row.date) for row in scores[member].itertuples()]
    return scores


def comparable(frame: pd.DataFrame, context: str) -> pd.DataFrame:
    """Same context; for somebody without a declared side, all members of that chamber and term."""
    return frame[frame.pool == context.rsplit("|", 1)[0]] if context.endswith(UNALIGNED) else frame[frame.context == context]


def load(kind: str, sides: Sides) -> pd.DataFrame:
    scores = pd.read_csv(SCORES / RUNS[kind] / "speech_scores.csv", low_memory=False)
    if kind != "europarl":           # the Assembly's record leaves a few stage directions inside speeches
        better = pd.DataFrame.from_dict(repaired_scores(SCORES / RUNS[kind]), orient="index", columns=["score", "neg_share", "pos_share"])
        scores = scores.set_index("id", drop=False).rename_axis(None)
        scores.update(better)
        scores = scores.reset_index(drop=True)
        names = debate_names(scores.title.fillna("").tolist())
        scores["title"] = scores.title.fillna("").map(names).replace("", np.nan)
    if kind == "europarl":
        scores["speaker"] = scores.member_first_name + " " + scores.member_last_name
        scores["person"] = scores.speaker
        scores["context"] = "Europarl|parliament|" + np.where(scores.date.str[:10] < "2024-07-16", "9", "10")
    elif kind == "candidates":
        extra = pd.read_csv(ROOT / "data/processed_candidates/candidates_flags.csv", low_memory=False)
        scores = scores.merge(extra[["id", "person", "speaker", "candidate", "chamber", "job", "term"]].drop_duplicates("id"), on="id")
        scores["context"] = scores.chamber + "|" + scores.job + "|" + scores.term.astype(str)
    else:
        extra = pd.read_csv(ROOT / "data/processed_an/speeches_an_flags.csv", usecols=["id", "speaker"])
        scores = scores.merge(extra, on="id")
        scores["person"] = scores.member_id
        # A role is not printed at every turn: once a minister in a sitting, always in that sitting.
        minister = scores.speech_type.eq("government").groupby([scores.id.str.split(":").str[0], scores.person]).transform("any")
        scores["context"] = np.where(minister, "Assembly|government|17", "Assembly|parliament|17")
    scores["date"] = scores.date.str[:10]
    if kind == "europarl":
        scores["pool"] = scores.context
    else:
        scores = with_side(scores, sides)
    return scores[["pool"] + COLUMNS + (["candidate"] if kind == "candidates" else [])]


def resampled_means(values: pd.DataFrame, cluster: str, rng) -> np.ndarray:
    groups = values.groupby(cluster).score.agg(["sum", "size"]).to_numpy()
    picks = rng.integers(0, len(groups), (1000, len(groups)))
    drawn = groups[picks].sum(axis=1)
    return drawn[:, 0] / drawn[:, 1]


def versus(own: pd.DataFrame, others: pd.DataFrame, rng) -> dict:
    spread = resampled_means(own, "date", rng) - resampled_means(others, "person", rng)
    low, high = np.percentile(spread, [2.5, 97.5])
    return {"n": len(others), "speakers": int(others.person.nunique()), "mean": round(others.score.mean(), 3), "neg": round(others.neg_share.mean(), 3),
            "diff": round(own.score.mean() - others.score.mean(), 3), "low": round(low, 3), "high": round(high, 3)}


def in_debate(own: pd.DataFrame, everyone: pd.DataFrame, rng) -> dict | None:
    """Mean gap to the other speakers of the same debate and day, one value per debate."""
    rest = everyone[~everyone.person.isin(own.person.unique())]
    peers = rest.groupby(["date", "title"]).score.agg(mean_peers="mean", size_peers="size")
    pairs = own.groupby(["date", "title"]).score.agg(["mean", "size"]).join(peers[peers.size_peers >= 5], how="inner").reset_index()
    if len(pairs) < 10:
        return None
    pairs["score"] = pairs["mean"] - pairs["mean_peers"]
    low, high = np.percentile(resampled_means(pairs, "date", rng), [2.5, 97.5])
    return {"debates": len(pairs), "diff": round(pairs.score.mean(), 3), "low": round(low, 3), "high": round(high, 3)}


def describe(own: pd.DataFrame) -> dict:
    return {"n": len(own), "from": own.date.min(), "to": own.date.max(), "mean": round(own.score.mean(), 3),
            "neg": round(own.neg_share.mean(), 3), "pos": round(own.pos_share.mean(), 3)}


def main() -> None:
    rng = np.random.default_rng(42)
    sides = Sides(ACTORS, SENATE_GROUPS)
    data = {kind: load(kind, sides) for kind in RUNS if (SCORES / RUNS[kind] / "speech_scores.csv").exists()}
    listing = json.loads((HERE / "candidates.json").read_text())
    contexts, deputies, candidates = {}, {}, []
    whole = data.get("assembly")
    if whole is not None:
        for context, rows in whole.groupby("context"):
            contexts[context] = {**describe(rows), "speakers": int(rows.person.nunique()), "deciles": [round(x, 3) for x in rows.score.quantile(np.arange(1, 10) / 10)]}
        for (person, context), own in whole[whole.pool == "Assembly|parliament|17"].groupby(["person", "context"]):
            if len(own) >= MIN_SPEECHES:
                group = comparable(whole, context)
                deputies.setdefault(person, []).append({"context": context, **describe(own), "peers": versus(own, group[group.person != person], rng), "debate": in_debate(own, group, rng)})
        for blocks in deputies.values():
            blocks.sort(key=lambda block: block["to"], reverse=True)
    for who in listing:
        ids = {(chamber, person) for chamber, people in who["ids"].items() for person in people}
        entry = {**{k: who.get(k) for k in ("name", "last", "party", "status")}, "contexts": []}
        parts = []
        if "candidates" in data:
            parts.append((data["candidates"], data["candidates"].candidate == who["name"], False))
        if whole is not None:
            parts.append((whole, whole.person.isin([p for c, p in ids if c == "Assembly"]), True))
        if who.get("europarl") and "europarl" in data:
            parts.append((data["europarl"], data["europarl"].person == who["europarl"], True))
        for frame, mine, complete in parts:
            for context, own in frame[mine].groupby("context"):
                group = comparable(frame, context)
                rest = group[~group.id.isin(frame[mine].id)]
                rest = rest[rest["candidate"].isna()] if "candidate" in rest else rest
                item = {"context": context, **describe(own)}
                if len(own) >= MIN_SPEECHES and len(rest) >= 100:
                    item["peers"] = versus(own, rest, rng)
                    item["debate"] = in_debate(own, group, rng) if complete else None
                item["speeches"] = [[r.date, r.title, round(r.score, 2), r.id] for r in own.sort_values("date", ascending=False).itertuples()]
                entry["contexts"].append(item)
        entry["contexts"].sort(key=lambda item: item["to"], reverse=True)
        candidates.append(entry)
    prepared = len(pd.read_csv(ROOT / "data/processed_an/analysis_set_an.csv", usecols=["id"]))
    out = {"scored": 0 if whole is None else len(whole), "prepared": prepared, "built": datetime.now(timezone.utc).isoformat(timespec="seconds"), "minSpeeches": MIN_SPEECHES, "runs": RUNS, "contexts": contexts, "deputies": deputies, "candidates": candidates}
    (ROOT / "data/france/tone.json").write_text(json.dumps(out, ensure_ascii=False, allow_nan=False))
    for who in candidates:
        for c in who["contexts"]:
            p, d = c.get("peers"), c.get("debate")
            print(f"{who['name']:24}{c['context']:38}{c['n']:5} {c['mean']:+.3f} neg {c['neg']:.0%}", f"peers {p['mean']:+.3f} diff {p['diff']:+.3f} [{p['low']:+.3f}, {p['high']:+.3f}]" if p else "", f"debate {d['diff']:+.3f} [{d['low']:+.3f}, {d['high']:+.3f}] n={d['debates']}" if d else "")
    print("no speeches:", [who["name"] for who in candidates if not who["contexts"]], "deputies", len(deputies))


if __name__ == "__main__":
    main()
