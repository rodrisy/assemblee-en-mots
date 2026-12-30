"""data/france/france.sqlite -> site/: static files, no server code. ``python3.12 export_site.py``

One character per deputy and vote keeps it small:
p for, c against, a abstention, x excused (office), - did not vote (derived), m silence on a motion
of censure (says nothing), . no seat that day.

``--web`` copies only the page, style and script, for work on the look of the site.
"""

from __future__ import annotations

import csv
import json
import shutil
import sqlite3
import sys
from collections import Counter, defaultdict

from build_db import DATABASE, HERE
import export_discourse
from fr.wording import repaired_scores
from fr.stats import NO_GROUP, counts_for_stats, majority, share

SITE = HERE / "site"
DATA = SITE / "data"
CHUNK = 100
CODES = {"FOR": "p", "AGAINST": "c", "ABSTENTION": "a", "EXCUSED": "x", "NOT_TAKING_PART": "-"}
CAST = "pca"
#: Left to right as seen from the chair: median seat number (numPlace) of each group's ballots.
SEATING = ["LFI-NFP", "GDR", "ECOS", "LIOT", "SOC", "DEM", "EPR", "HOR", "DR", "UDR", "RN", NO_GROUP]
MIN_SPEECH_WORDS = 50       # the EP pipeline's too_short limit; shorter ones are counted, not shown
FOREVER = "9999"


def write(name: str, value) -> None:
    path = DATA / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def load_tone() -> tuple[dict | None, dict]:
    """tone.json and the score of every Assembly speech; nothing if the tone model has not run."""
    path, scores = DATABASE.parent / "tone.json", DATABASE.parent.parent / "scores" / "parlasent_v0.2.0_an" / "speech_scores.csv"
    if not path.exists():
        return None, {}
    by_id = {}
    if scores.exists():
        with scores.open(encoding="utf-8", newline="") as file:
            by_id = {row["id"]: round(float(row["score"]), 2) for row in csv.DictReader(file) if row["score"]}
        by_id.update((speech, round(better["score"], 2)) for speech, better in repaired_scores(scores.parent).items())
    return json.loads(path.read_text(encoding="utf-8")), by_id


def write_candidates(tone: dict, db) -> None:
    """One file per candidate with every scored speech and its text, plus a short list of all of them."""
    wanted = {str(speech[3]) for who in tone["candidates"] for context in who["contexts"] for speech in context["speeches"]}
    said, shares = {}, {}
    for name in tone["runs"].values():
        run = DATABASE.parent.parent / "scores" / name
        said.update(export_discourse.sentences_of(run, wanted))
        shares.update((row["id"], [round(float(row[key]), 3) for key in ("neg_share", "pos_share")]) for row in export_discourse.rows(run / "speech_scores.csv") if row["id"] in wanted)
        shares.update((speech, [round(better[key], 3) for key in ("neg_share", "pos_share")]) for speech, better in repaired_scores(run).items() if speech in wanted)
    listed = []
    seated = {who["name"]: (who["ids"].get("Assembly") or [None])[0] for who in json.loads((HERE / "candidates.json").read_text(encoding="utf-8"))}
    for number, who in enumerate(tone["candidates"]):
        contexts = [{key: value for key, value in context.items() if key != "speeches"} for context in who["contexts"]]
        speeches = [[day, title if isinstance(title, str) else "", score, position, *shares[str(id_)], export_discourse.without_stage(said[str(id_)])]
                    for position, context in enumerate(who["contexts"]) for day, title, score, id_ in context["speeches"]]
        write(f"candidate/{number}.json", sorted(speeches, key=lambda speech: speech[0], reverse=True))
        listed.append({**{key: who[key] for key in ("name", "party", "status")}, "assembly": seated.get(who["name"]), "contexts": contexts})
    write("candidates.json", {"built": tone["built"], "scored": tone["scored"], "prepared": tone["prepared"], "minSpeeches": tone["minSpeeches"], "assembly": tone["contexts"], "candidates": listed})


def copy_web() -> None:
    SITE.mkdir(exist_ok=True)
    shutil.copytree(HERE / "web", SITE, dirs_exist_ok=True)


def main() -> None:
    copy_web()
    db = sqlite3.connect(f"file:{DATABASE}?mode=ro", uri=True)
    if DATA.exists():
        shutil.rmtree(DATA)       # only ever holds this script's output

    meta = dict(db.execute("SELECT key, value FROM run_meta"))
    code_of, look = {}, {}
    for id_, code, name, color, start in db.execute("SELECT id, code, name, color, start FROM groups ORDER BY start"):
        code_of[id_] = code
        look[code] = {"code": code, "name": name, "color": color}     # the latest body with that code
    used = {code_of[body] for body, in db.execute("SELECT DISTINCT body FROM ballots")}
    if used - set(SEATING):
        raise SystemExit(f"groups without a place in SEATING: {used - set(SEATING)}")
    groups = [look[code] for code in SEATING if code in used]
    g_index = {group["code"]: number for number, group in enumerate(groups)}

    committees = dict(db.execute("SELECT id, name FROM committees"))
    calls = db.execute("SELECT number, day, method, kind, title, adopted, requested_by, needed, n_for, n_against, n_abstention, sitting, bill, bill_source FROM roll_calls ORDER BY number").fetchall()
    v_index = {call[0]: position for position, call in enumerate(calls)}
    people = db.execute("SELECT id, first_name, last_name FROM deputies ORDER BY last_name, first_name").fetchall()
    d_index = {person[0]: position for position, person in enumerate(people)}

    spans = {table: defaultdict(list) for table in ("seats", "group_periods", "committee_periods")}
    for deputy, start, end, *rest in db.execute('SELECT deputy, start, "end", department, department_number, constituency, end_reason FROM seats ORDER BY start'):
        spans["seats"][deputy].append((start, end or FOREVER, *rest))
    for table in ("group_periods", "committee_periods"):
        for deputy, start, end, body, role in db.execute(f'SELECT deputy, start, "end", body, role FROM {table} ORDER BY start'):
            spans[table][deputy].append((start, end or FOREVER, body, role))

    # positions[deputy][vote] and sides[deputy][vote] (index of the group that day)
    size = len(calls)
    positions = [["."] * size for _ in people]
    sides = [[-1] * size for _ in people]
    for d, (id_, *_rest) in enumerate(people):
        for v, call in enumerate(calls):
            day = call[1]
            if any(a <= day <= b for a, b, *_ in spans["seats"][id_]):
                positions[d][v] = "-" if counts_for_stats(call[2]) else "m"
                held = [body for a, b, body, _ in spans["group_periods"][id_] if a <= day <= b]
                sides[d][v] = g_index[code_of[held[-1]]] if held else g_index[NO_GROUP]
    proxies, reasons, corrections = defaultdict(list), defaultdict(dict), defaultdict(list)
    for number, deputy, body, position, proxy, reason in db.execute("SELECT roll_call, deputy, body, position, proxy, reason FROM ballots"):
        d, v = d_index[deputy], v_index[number]
        # Ministers are listed as excused although they no longer hold the seat: not a member that day.
        if position == "EXCUSED" and positions[d][v] == ".":
            continue
        positions[d][v], sides[d][v] = CODES[position], g_index[code_of[body]]
        if proxy:
            proxies[v].append(d)
        if reason:
            reasons[v][d] = reason
    for number, deputy, position in db.execute("SELECT roll_call, deputy, position FROM corrections"):
        if deputy in d_index:
            corrections[v_index[number]].append([d_index[deputy], CODES[position]])

    # per vote: counts and majority of each group
    tallies = [[Counter() for _ in groups] for _ in calls]
    for d in range(len(people)):
        for v in range(size):
            if sides[d][v] >= 0:
                tallies[v][sides[d][v]][positions[d][v]] += 1
    word = {"FOR": "p", "AGAINST": "c", "ABSTENTION": "a", None: "."}
    lines = [[word[majority({"FOR": t["p"], "AGAINST": t["c"], "ABSTENTION": t["a"]})] for t in row] for row in tallies]
    for v, call in enumerate(calls):
        if not counts_for_stats(call[2]):
            lines[v] = ["."] * len(groups)
    in_stats = [counts_for_stats(call[2]) for call in calls]
    ni = g_index[NO_GROUP]

    bills = {}
    for id_, title, procedure, committee in db.execute("SELECT id, title, procedure, committee FROM bills WHERE id IN (SELECT bill FROM roll_calls)"):
        bills[id_] = [title, procedure, committees.get(committee)]
    write("bills.json", bills)
    write("votes.json", [[number, day, method, kind, title, int(adopted), f, a, n, bill, source, needed]
                         for number, day, method, kind, title, adopted, _by, needed, f, a, n, _sitting, bill, source in calls])

    records = dict(db.execute("SELECT DISTINCT sitting, record FROM speeches"))
    for first in range(0, size, CHUNK):
        write(f"vote/{first // CHUNK}.json", {calls[v][0]: {
            "by": calls[v][6], "needed": calls[v][7], "record": records.get(calls[v][11]),
            "pos": "".join(positions[d][v] for d in range(len(people))),
            "side": "".join("." if sides[d][v] < 0 else chr(65 + sides[d][v]) for d in range(len(people))),
            "lines": "".join(lines[v]), "proxy": proxies[v], "why": reasons[v], "fix": corrections[v],
        } for v in range(first, min(first + CHUNK, size))})

    short = dict(db.execute("SELECT speaker_id, count(*) FROM speeches WHERE kind = 'speech' AND words < ? GROUP BY 1", (MIN_SPEECH_WORDS,)))
    last_day = calls[-1][1]
    tone, scored = load_tone()
    if tone:
        write_candidates(tone, db)
        print("discourse:", export_discourse.write(db, DATABASE.parent.parent, HERE.parent / "data" / "raw_an" / meta["snapshot"], g_index, code_of, write))
    listed = []
    for d, (id_, first, last) in enumerate(people):
        row, side = positions[d], sides[d]
        stats = {}
        for name, chosen in (("all", in_stats), ("solemn", [call[2] == "SPS" for call in calls]), ("whole", [ok and call[3] == "whole" for ok, call in zip(in_stats, calls)])):
            votes = [v for v in range(size) if chosen[v]]
            cast = [v for v in votes if row[v] in CAST]
            held = sum(row[v] in "pca-" for v in votes)
            led = [v for v in cast if side[v] != ni and lines[v][side[v]] != "."]
            stats[name] = {"held": held, "cast": len(cast), "led": len(led), "with": sum(row[v] == lines[v][side[v]] for v in led)}
        agreement = []
        for g in range(len(groups)):
            shared = [v for v in range(size) if row[v] in CAST and lines[v][g] != "."] if g != ni else []
            agreement.append([sum(row[v] == lines[v][g] for v in shared), len(shared)])
        seats = [[a, None if b == FOREVER else b, reason] for a, b, *_place, reason in spans["seats"][id_]]
        department, number, constituency = spans["seats"][id_][-1][2:5]
        periods = [[a, None if b == FOREVER else b, code_of[body], role] for a, b, body, role in spans["group_periods"][id_]]
        now = seats[-1][1] is None
        speeches = db.execute("SELECT day, record, debate, role, words, text, position FROM speeches WHERE speaker_id = ? AND kind = 'speech' AND words >= ? ORDER BY day DESC, position DESC", (id_, MIN_SPEECH_WORDS)).fetchall()
        write(f"speeches/{id_}.json", [[*speech, scored.get(f"{speech[1]}:{position}")] for *speech, position in speeches])
        write(f"deputy/{id_}.json", {
            "pos": "".join(row), "lines": "".join(lines[v][side[v]] if side[v] >= 0 and side[v] != ni else "." for v in range(size)),
            "stats": stats, "agreement": agreement, "seats": seats, "groups": periods,
            "committees": sorted({committees[body] for a, b, body, _ in spans["committee_periods"][id_] if a <= last_day <= b}) if now else [],
            "speeches": len(speeches), "short": short.get(id_, 0), "tone": tone and tone["deputies"].get(id_)})
        listed.append([id_, first, last, g_index.get(periods[-1][2], ni) if periods else ni, department, number, constituency, int(now)])

    pairs = [[None] * len(groups) for _ in groups]
    for one in range(len(groups)):
        for other in range(len(groups)):
            if ni in (one, other) or one == other:
                continue
            both = [v for v in range(size) if lines[v][one] != "." and lines[v][other] != "."]
            pairs[one][other] = [sum(lines[v][one] == lines[v][other] for v in both), len(both)]
    for g, group in enumerate(groups):
        led = [v for v in range(size) if lines[v][g] != "."]
        group["seats"] = sum(1 for one in listed if one[7] and one[3] == g)
        group["unity"] = None if g == ni else share(sum(tallies[v][g][lines[v][g]] for v in led), sum(tallies[v][g][c] for v in led for c in CAST))
    write("index.json", {
        "built": meta["built"], "code": meta["code"], "snapshot": meta["snapshot"], "first": calls[0][1], "last": last_day,
        "tone": bool(tone), "votes": size, "ballots": sum(call[8] + call[9] + call[10] for call in calls), "minWords": MIN_SPEECH_WORDS,
        "groups": groups, "pairs": pairs, "deputies": listed,
    })
    files = [path for path in SITE.rglob("*") if path.is_file()]
    print(f"site: {len(files)} files, {sum(path.stat().st_size for path in files) >> 20} MB")


if __name__ == "__main__":
    copy_web() if "--web" in sys.argv else main()
