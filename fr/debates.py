"""Speeches from the verbatim record (*compte rendu intégral*).

The record is a list of paragraphs with a speaker id. A speech is every paragraph one speaker
says until somebody else gets the floor; short interjections by others do not end it. Three
things are kept apart, never dropped: ``speech``, ``interjection`` and ``chair``.
"""

from __future__ import annotations

import zipfile
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from xml.etree import ElementTree as ET

_NS = "{http://schemas.assemblee-nationale.fr/referentiel}"


@dataclass
class Speech:
    record: str               # "CRSANR5L17S2025O1N040"
    sitting: str
    day: date
    position: int             # order within the sitting
    member: str               # "PA721584"; also ministers and guests without a seat
    speaker: str              # as printed
    role: str | None
    debate: str | None
    kind: str
    text: str


def _words(node) -> str:
    """Text with the record's line breaks; everything else on one line."""
    parts = [node.text or ""]
    for child in node:
        parts.append("\n" if child.tag == f"{_NS}br" else _words(child))
        parts.append(child.tail or "")
    return "".join(parts)


def _clean(node) -> str:
    lines = (" ".join(line.split()) for line in _words(node).split("\n")) if node is not None else ()
    return "\n".join(line for line in lines if line)


def parse_record(source: bytes) -> list[Speech]:
    root = ET.fromstring(source)
    stamp = root.findtext(f"{_NS}metadonnees/{_NS}dateSeance")
    day = date(int(stamp[:4]), int(stamp[4:6]), int(stamp[6:8]))
    record, sitting = root.findtext(f"{_NS}uid"), root.findtext(f"{_NS}seanceRef")
    speeches, debate, floor = [], None, None
    for node in root.find(f"{_NS}contenu").iter():
        if node.tag == f"{_NS}point" and node.get("nivpoint") == "1":
            debate, floor = _clean(node.find(f"{_NS}texte")).replace("\n", " ") or debate, None
        if node.tag != f"{_NS}paragraphe":
            continue
        member, body = node.get("id_acteur"), _clean(node.find(f"{_NS}texte"))
        if not body:
            continue
        if not member or member == "PA0":     # stage directions, results, shouts by a whole group
            continue
        kind = ("chair" if node.get("roledebat") == "president"
                else "interjection" if (node.get("code_grammaire") or "").startswith("INTERRUPTION") else "speech")
        if kind == "speech" and floor and floor.member == member:
            floor.text += "\n" + body
            continue
        speaker = node.find(f"{_NS}orateurs/{_NS}orateur")
        name = _clean(speaker.find(f"{_NS}nom")) if speaker is not None else ""
        role = _clean(speaker.find(f"{_NS}qualite")) if speaker is not None else ""
        speech = Speech(record, sitting, day, int(node.get("ordre_absolu_seance")), member, name, role or None, debate, kind, body)
        speeches.append(speech)
        if kind != "interjection":
            floor = speech if kind == "speech" else None
    return speeches


def _read(job: tuple[str, str]) -> list[Speech]:
    with zipfile.ZipFile(job[0]) as files:
        return parse_record(files.read(job[1]))


def read_archive(path: Path, workers: int = 4):
    """The speeches of every sitting, one list per record, in file-name order."""
    with zipfile.ZipFile(path) as files:
        jobs = [(str(path), name) for name in sorted(files.namelist()) if name.endswith(".xml")]
    with ProcessPoolExecutor(workers) as pool:
        yield from pool.map(_read, jobs, chunksize=8)
