"""The data of the Discourse page: every scored Assembly speech, and its sentences with their values.

``write(...)`` is called by export_site.py. Two kinds of files:

* ``discourse.json``: one row per speech, newest first, so that the page filters and averages in the
  browser without a server.
* ``sentences/<n>.json``: the sentences of 100 speeches at a time, loaded when a reader opens one.

A speech's topic is the title of the debate as the Assembly gives it, and its committee is the one
in charge of the bill debated, found with the same linker as for the votes (fr/bills.py).
"""

from __future__ import annotations

import csv
import re
from collections import Counter, defaultdict

from fr import bills
from fr.sides import Sides
from fr.wording import debate_names, is_stage_direction, repaired_scores

CHUNK = 100
RUN = "parlasent_v0.2.0_an"
HOSTILITY = "hostility_v0.1_an"
GOVERNMENT, NOBODY = -1, -2                         # in place of a group
SIDES = ["opposition", "majority", "government", "unaligned"]
csv.field_size_limit(10 ** 9)


def rows(path):
    with path.open(encoding="utf-8", newline="") as file:
        yield from csv.DictReader(file)


def sentences_of(run, wanted=None) -> dict[str, list]:
    found = defaultdict(list)
    for row in rows(run / "sentences.csv"):
        if wanted is None or row["speech_id"] in wanted:
            found[row["speech_id"]].append([round(float(row["score"]), 3), row["sentence"]])
    return found


def without_stage(said: list) -> list:
    """What the speaker said; only after the attacks are marked, because those go by position."""
    return [one for one in said if not (one[1].startswith("(") and is_stage_direction(one[1]))]


def write(db, data, raw, g_index, group_code, write_json) -> dict:
    """``group_code`` maps a group's id to its code, ``g_index`` a code to its place on the site."""
    scores = {row["id"]: row for row in rows(data / "scores" / RUN / "speech_scores.csv") if row["score"]}
    for speech, better in repaired_scores(data / "scores" / RUN).items():
        scores[speech].update(better)
    sides = Sides(raw / "acteurs_historique.json.zip", data / "raw_senat" / "ODSEN_HISTOGROUPES.csv")
    files = bills.parse_archive(raw / "dossiers_17.json.zip")
    linker = bills.Linker(files)
    names_of = dict(db.execute("SELECT id, name FROM committees"))
    committee_of_bill = {id_: names_of.get(bill.committee) for id_, bill in files.items()}
    deputies = dict(db.execute("SELECT id, first_name || ' ' || last_name FROM deputies"))
    periods = defaultdict(list)
    for deputy, body, start, end in db.execute('SELECT deputy, body, start, coalesce("end", \'9999\') FROM group_periods ORDER BY start'):
        periods[deputy].append((start, end, g_index.get(group_code[body], NOBODY)))

    speeches = []
    for record, position, sitting, day, person, speaker, role in db.execute(
            "SELECT record, position, sitting, day, speaker_id, speaker, role FROM speeches ORDER BY day DESC, record DESC, position DESC"):
        score = scores.get(f"{record}:{position}")
        if score:
            speeches.append((record, position, sitting, day, person, speaker, role, score))
    if len(speeches) != len(scores):
        raise SystemExit(f"{len(scores)} scores but {len(speeches)} speeches found for them")

    # A minister is one for the whole sitting, as in tone_summary.py.
    ministers = {(s[0], s[4]) for s in speeches if s[7]["speech_type"] == "government"}
    named = debate_names([s[7]["title"] for s in speeches])
    names = Counter(named[s[7]["title"]] for s in speeches)
    topics = [name for name, _ in names.most_common() if name]
    topic_index = {name: number for number, name in enumerate(topics)}
    # The committee of a debate: found sitting by sitting, kept only where every sitting that has one agrees.
    found = defaultdict(set)
    for topic, sitting in {(named[s[7]["title"]], s[2]) for s in speeches}:
        found[topic].add(committee_of_bill.get(linker.match(bills.fold(topic), sitting)[0]))
    committee_by_topic = {topic: next(iter(some - {None})) for topic, some in found.items() if len(some - {None}) == 1}
    committees, people, p_index, out, linked = sorted(set(committee_by_topic.values())), [], {}, [], 0
    for record, position, sitting, day, person, speaker, role, score in speeches:
        topic = named[score["title"]]
        committee = committee_by_topic.get(topic)
        linked += bool(committee)
        if person not in p_index:
            p_index[person] = len(people)
            people.append([person, deputies.get(person) or re.sub(r"^(M\.|Mme|MM\.)\s+", "", speaker), int(person in deputies)])
        minister = (record, person) in ministers
        held = [group for start, end, group in periods[person] if start <= day <= end]
        group = GOVERNMENT if minister else held[-1] if held else NOBODY
        side = "government" if minister else sides.side("Assembly", person, day)
        out.append([day, topic_index.get(topic, -1), committees.index(committee) if committee else -1, p_index[person], group, SIDES.index(side),
                    round(float(score["score"]), 4), round(float(score["neg_share"]), 3), round(float(score["pos_share"]), 3)])

    said = sentences_of(data / "scores" / RUN)
    # hostility_score.py: a third value marks a sentence that clearly attacks somebody
    attacks = Counter()
    for row in rows(data / "scores" / HOSTILITY / "attacks.csv"):
        said[row["speech_id"]][int(row["sent_idx"])].append(1)
        attacks[row["speech_id"]] += 1
    said = {speech: without_stage(own) for speech, own in said.items()}
    for row, s in zip(out, speeches):
        row += [attacks[f"{s[0]}:{s[1]}"], len(said[f"{s[0]}:{s[1]}"]), s[1]]
    for first in range(0, len(speeches), CHUNK):
        write_json(f"sentences/{first // CHUNK}.json", [[s[0], s[1], said[f"{s[0]}:{s[1]}"]] for s in speeches[first:first + CHUNK]])
    # where each sitting starts in the rows, so that a link can name a speech by sitting and position and survive a rebuild
    sittings = {}
    for number, s in enumerate(speeches):
        sittings.setdefault(s[0], number)
    days = sorted({row[0] for row in out})
    day_index = {day: number for number, day in enumerate(days)}
    write_json("discourse.json", {"topics": topics, "committees": committees, "people": people, "sides": SIDES, "days": days, "chunk": CHUNK, "sittings": sittings,
                                  "rows": [[day_index[row[0]], *row[1:]] for row in out]})
    return {"speeches": len(out), "topics": len(topics), "with_committee": linked, "groups": Counter(row[4] for row in out), "sides": Counter(SIDES[row[5]] for row in out)}
