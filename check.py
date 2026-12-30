"""Does the database say what the Assemblée says? Prints every deviation; exit code 1 on a hard one.

The published totals are read from the zip again with a few separate lines, so a parser bug
cannot hide itself. The sections are independent and run side by side.
"""

from __future__ import annotations

import json
import sqlite3
import sys
import zipfile
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor

from build_db import DATABASE, HERE
from fr import bills, roll_calls
from fr._json import items
from fr.stats import counts_for_stats, majority

FOREVER = "9999"


def connect():
    return sqlite3.connect(f"file:{DATABASE}?mode=ro", uri=True)


def raw_folder(db):
    return HERE.parent / "data" / "raw_an" / db.execute("SELECT value FROM run_meta WHERE key='snapshot'").fetchone()[0]


def line(name: str, bad, total: int, known: int = 0) -> tuple[str, bool]:
    bad, fine = list(bad), len(bad) <= known
    return f"{'ok  ' if fine else 'FAIL'} {name}: {total - len(bad)}/{total}" + (f"  deviating: {bad[:5]}" if bad else ""), fine


def info(message: str) -> tuple[str, bool]:
    return "     " + message, True


def totals():
    db, published, counted = connect(), {}, defaultdict(Counter)
    with zipfile.ZipFile(raw_folder(db) / "scrutins_17.json.zip") as files:
        for name in files.namelist():
            source = json.loads(files.read(name))["scrutin"]
            count = source["syntheseVote"]["decompte"]
            published[int(source["numero"])] = tuple(int(count[k]) for k in ("pour", "contre", "abstentions", "nonVotants"))
    for number, position, times in db.execute("SELECT roll_call, position, count(*) FROM ballots GROUP BY 1, 2"):
        counted[number][position] = times
    named = {n: tuple(counted[n][p] for p in ("FOR", "AGAINST", "ABSTENTION", "EXCUSED")) for n in published}
    rows = db.execute("SELECT number, method, adopted, n_for, n_against, needed FROM roll_calls").fetchall()
    return [
        line("ballots cast equal the published totals", [n for n in published if named[n][:3] != published[n][:3]], len(published)),
        line("excused equal the published totals (no. 1 is wrong in the source)", [n for n in published if named[n][3] != published[n][3]], len(published), known=1),
        line("vote numbers without a gap", set(range(1, max(published) + 1)) - {row[0] for row in rows}, max(published)),
        line("result follows from the counts", [r[0] for r in rows if bool(r[2]) != (r[3] >= r[5] if r[1] == "MOC" else r[3] > r[4])], len(rows)),
    ]


def majorities():
    """How far the source's own majority field agrees with the ballots; for information."""
    names, seen = {"pour": "FOR", "contre": "AGAINST", "abstention": "ABSTENTION"}, Counter()
    with zipfile.ZipFile(raw_folder(connect()) / "scrutins_17.json.zip") as files:
        for name in files.namelist():
            source = json.loads(files.read(name))["scrutin"]
            if not counts_for_stats(source["typeVote"]["codeTypeVote"]):
                continue
            for group in items(source["ventilationVotes"]["organe"]["groupes"]["groupe"]):
                votes = group["vote"]["decompteVoix"]
                ours = majority({"FOR": int(votes["pour"]), "AGAINST": int(votes["contre"]), "ABSTENTION": int(votes["abstentions"])})
                if ours:
                    seen[ours == names.get(group["vote"]["positionMajoritaire"])] += 1
    return [info(f"our group majority = positionMajoritaire: {seen[True]}/{seen[True] + seen[False]}")]


def seats():
    db = connect()
    days = dict(db.execute("SELECT number, day FROM roll_calls"))
    held, grouped, places = defaultdict(list), defaultdict(list), defaultdict(list)
    for deputy, start, end, *place in db.execute('SELECT deputy, start, "end", department_number, constituency FROM seats'):
        held[deputy].append((start, end or FOREVER))
        places[tuple(place)].append((start, end or FOREVER, deputy))
    for deputy, body, start, end in db.execute('SELECT deputy, body, start, "end" FROM group_periods'):
        grouped[deputy].append((start, end or FOREVER, body))
    seated = {day: {d for d, spans in held.items() if any(a <= day <= b for a, b in spans)} for day in set(days.values())}
    in_group = {(d, day): {body for a, b, body in spans if a <= day <= b} for d, spans in grouped.items() for day in seated}
    total, homeless, other_group = 0, [], []
    for number, deputy, body in db.execute("SELECT roll_call, deputy, body FROM ballots WHERE position <> 'EXCUSED'"):
        total += 1
        if deputy not in seated[days[number]]:
            homeless.append((number, deputy))
        if body not in in_group.get((deputy, days[number]), ()):
            other_group.append((number, deputy, body))
    overlaps = [(place, a[2], b[2]) for place, spans in places.items() for a, b in zip(sorted(spans), sorted(spans)[1:]) if a[1] >= b[0]]
    return [
        line("never more than 577 seated", [day for day, who in seated.items() if len(who) > 577], len(seated)),
        line("one deputy per constituency at a time", overlaps, len(places)),
        line("ballot cast on a day with a seat", homeless, total),
        line("ballot's group is the deputy's group that day (first days differ)", other_group, total, known=total // 1000),
        info(f"seated per vote: {dict(sorted(Counter(len(seated[day]) for day in days.values()).items()))}"),
        info(f"ballots without a group in the source: {db.execute('''SELECT count(*), count(DISTINCT roll_call) FROM ballots WHERE body_source <> 'ballot' ''').fetchone()}"),
    ]


def linked_bills():
    db, right = connect(), Counter()
    linker = bills.Linker(bills.parse_archive(raw_folder(db) / "dossiers_17.json.zip"))
    for call in roll_calls.parse_archive(raw_folder(db) / "scrutins_17.json.zip"):
        if call.bill in linker.bills:
            guess = linker.guess(call.title, call.sitting)[0]
            right["none" if guess is None else guess == call.bill] += 1
    guesses = right[True] + right[False]
    return [
        (f"{'ok  ' if right[False] <= guesses / 100 else 'FAIL'} bill guessed right where the source names it: {right[True]}/{guesses}, no guess for {right['none']}", right[False] <= guesses / 100),
        info(f"bill source: {dict(db.execute('SELECT bill_source, count(*) FROM roll_calls GROUP BY 1'))}"),
        info(f"kinds: {dict(db.execute('SELECT kind, count(*) FROM roll_calls GROUP BY 1 ORDER BY 2 DESC'))}"),
    ]


def transcripts():
    db = connect()
    kinds = dict(db.execute("SELECT kind, count(*) FROM speeches GROUP BY 1"))
    ours, = db.execute("SELECT count(*) FROM speeches WHERE kind = 'speech' AND speaker_id IN (SELECT id FROM deputies)").fetchone()
    calls, = db.execute("SELECT count(*) FROM roll_calls").fetchone()
    return [
        line("vote -> transcript of its sitting", [n for n, in db.execute("SELECT number FROM roll_calls WHERE sitting NOT IN (SELECT DISTINCT sitting FROM speeches)")], calls, known=calls // 100),
        info(f"speeches: {kinds}; by people with a seat this term: {ours}/{kinds['speech']}"),
    ]


if __name__ == "__main__":
    with ProcessPoolExecutor(4) as pool:
        results = [entry for job in [pool.submit(section) for section in (totals, seats, linked_bills, transcripts, majorities)] for entry in job.result()]
    print("\n".join(message for message, _ in results))
    sys.exit(0 if all(fine for _, fine in results) else 1)
