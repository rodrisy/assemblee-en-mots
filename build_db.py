"""Raw snapshot -> data/france/france.sqlite. Rebuilt from scratch each time, never edited by hand.

    python3.12 build_db.py ../data/raw_an/2026-12-28 [--download]
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from fr import bills, debates, members, roll_calls, sources

HERE = Path(__file__).resolve().parent
DATABASE = HERE.parent / "data" / "france" / "france.sqlite"

SCHEMA = """
CREATE TABLE run_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE groups (id TEXT PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL, color TEXT, start TEXT, "end" TEXT);
CREATE TABLE committees (id TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE deputies (id TEXT PRIMARY KEY, first_name TEXT NOT NULL, last_name TEXT NOT NULL);
CREATE TABLE seats (deputy TEXT NOT NULL REFERENCES deputies, start TEXT NOT NULL, "end" TEXT, department TEXT,
                    department_number TEXT, constituency TEXT, end_reason TEXT);
CREATE TABLE group_periods (deputy TEXT NOT NULL REFERENCES deputies, body TEXT NOT NULL REFERENCES groups, role TEXT, start TEXT NOT NULL, "end" TEXT);
CREATE TABLE committee_periods (deputy TEXT NOT NULL REFERENCES deputies, body TEXT NOT NULL REFERENCES committees, role TEXT, start TEXT NOT NULL, "end" TEXT);
CREATE TABLE bills (id TEXT PRIMARY KEY, title TEXT NOT NULL, procedure TEXT, committee TEXT);
CREATE TABLE roll_calls (number INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, day TEXT NOT NULL, sitting TEXT NOT NULL, method TEXT NOT NULL,
                         kind TEXT NOT NULL, title TEXT NOT NULL, adopted INTEGER NOT NULL, requested_by TEXT, needed INTEGER,
                         n_for INTEGER NOT NULL, n_against INTEGER NOT NULL, n_abstention INTEGER NOT NULL, n_excused INTEGER NOT NULL,
                         group_sizes TEXT NOT NULL, bill TEXT REFERENCES bills, bill_source TEXT NOT NULL);
CREATE TABLE ballots (roll_call INTEGER NOT NULL REFERENCES roll_calls, deputy TEXT NOT NULL, body TEXT NOT NULL REFERENCES groups,
                      position TEXT NOT NULL, proxy INTEGER NOT NULL, reason TEXT, body_source TEXT NOT NULL, PRIMARY KEY (roll_call, deputy)) WITHOUT ROWID;
CREATE TABLE corrections (roll_call INTEGER NOT NULL REFERENCES roll_calls, deputy TEXT NOT NULL, position TEXT NOT NULL);
CREATE TABLE speeches (record TEXT NOT NULL, position INTEGER NOT NULL, sitting TEXT NOT NULL, day TEXT NOT NULL, speaker_id TEXT NOT NULL,
                       speaker TEXT NOT NULL, role TEXT, debate TEXT, kind TEXT NOT NULL, words INTEGER NOT NULL, text TEXT NOT NULL,
                       PRIMARY KEY (record, position));
"""


def code_version() -> str:
    """A hash of the code that wrote the file, since this folder is not a git repository."""
    digest = hashlib.sha256()
    for path in sorted([*HERE.glob("*.py"), *(HERE / "fr").glob("*.py")]):
        digest.update(path.name.encode() + path.read_bytes())
    return digest.hexdigest()[:12]


def group_of(ballot, deputy, day, groups) -> tuple[str, str]:
    """The group the ballot is filed under; a few votes carry none ("PO0"), there the deputy's own period decides."""
    if ballot.group in groups:
        return ballot.group, "ballot"
    held = [period.body for period in deputy.groups if members.holds(period, day)]
    if not held:
        raise ValueError(f"no group for {ballot.member} on {day}")
    return held[-1], "group_period"


def build(raw: Path) -> None:
    DATABASE.parent.mkdir(parents=True, exist_ok=True)
    partial = DATABASE.with_suffix(".building")
    partial.unlink(missing_ok=True)
    iso = lambda value: value.isoformat() if value else None  # noqa: E731
    db = sqlite3.connect(partial)
    db.executescript("PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF;" + SCHEMA)

    deputies, groups, committees = members.parse_archive(raw / "acteurs_historique.json.zip", sources.TERM)
    db.executemany("INSERT INTO groups VALUES (?,?,?,?,?,?)", [(g.source_id, g.code, g.name, g.color, iso(g.start), iso(g.end)) for g in groups.values()])
    db.executemany("INSERT INTO committees VALUES (?,?)", committees.items())
    for one in deputies.values():
        db.execute("INSERT INTO deputies VALUES (?,?,?)", (one.source_id, one.first_name, one.last_name))
        db.executemany("INSERT INTO seats VALUES (?,?,?,?,?,?,?)", [(one.source_id, iso(s.start), iso(s.end), s.department, s.department_number, s.constituency, s.end_reason) for s in one.seats])
        for table, periods in (("group_periods", one.groups), ("committee_periods", one.committees)):
            db.executemany(f"INSERT INTO {table} VALUES (?,?,?,?,?)", [(one.source_id, p.body, p.role, iso(p.start), iso(p.end)) for p in periods])

    files = bills.parse_archive(raw / "dossiers_17.json.zip")
    linker = bills.Linker(files)
    calls = roll_calls.parse_archive(raw / "scrutins_17.json.zip")
    links = {call.number: linker.link(call) for call in calls}
    titles = {bill.source_id: (bill.title, bill.procedure, bill.committee) for bill in files.values()}
    for call in calls:
        if call.bill:
            titles.setdefault(call.bill, (call.bill_title, None, None))
    db.executemany("INSERT INTO bills VALUES (?,?,?,?)", [(id_, *rest) for id_, rest in titles.items()])
    for c in calls:
        db.execute(f"INSERT INTO roll_calls VALUES ({','.join('?' * 17)})", (
            c.number, c.source_id, iso(c.day), c.sitting, c.method, c.kind, c.title, c.adopted, c.requested_by, c.needed,
            c.totals["FOR"], c.totals["AGAINST"], c.totals["ABSTENTION"], c.totals["EXCUSED"], json.dumps({k: v for k, v in c.group_sizes.items() if k in groups}), *links[c.number]))
        db.executemany("INSERT INTO ballots (roll_call, deputy, body, body_source, position, proxy, reason) VALUES (?,?,?,?,?,?,?)", [
            (c.number, b.member, *group_of(b, deputies[b.member], c.day, groups), b.position, b.proxy, b.reason) for b in c.ballots])
        db.executemany("INSERT INTO corrections VALUES (?,?,?)", [(c.number, *one) for one in c.corrections])

    for record in debates.read_archive(raw / "transcripts_17.xml.zip"):
        db.executemany("INSERT INTO speeches VALUES (?,?,?,?,?,?,?,?,?,?,?)", [
            (s.record, s.position, s.sitting, iso(s.day), s.member, s.speaker, s.role, s.debate, s.kind, len(s.text.split()), s.text) for s in record])

    db.executescript("CREATE INDEX ballots_deputy ON ballots (deputy); CREATE INDEX speeches_speaker ON speeches (speaker_id, day);")
    db.executemany("INSERT INTO run_meta VALUES (?,?)", {
        "built": datetime.now(timezone.utc).isoformat(timespec="seconds"), "code": code_version(), "snapshot": raw.name, "term": str(sources.TERM),
        "manifest": json.dumps(sources.write_manifest(raw))}.items())
    db.commit()
    db.close()
    partial.rename(DATABASE)
    print(f"wrote {DATABASE} ({DATABASE.stat().st_size >> 20} MB)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("raw", type=Path)
    parser.add_argument("--download", action="store_true", help="fetch the files that are not there yet")
    options = parser.parse_args()
    if options.download:
        sources.download(options.raw)
    build(options.raw)
