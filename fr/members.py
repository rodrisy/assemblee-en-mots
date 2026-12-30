"""Deputies, seats, parliamentary groups and committees.

The file also holds birth dates and places, professions, addresses, phone numbers and the names
of assistants. They are not read: the site has no use for them.
"""

from __future__ import annotations

import json
import zipfile
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from ._json import day, items, text


@dataclass(frozen=True)
class Group:
    source_id: str            # "PO845401"
    code: str                 # "RN"; two bodies can share one (UDR was re-founded in 2025)
    name: str
    color: str | None
    start: date | None
    end: date | None


@dataclass(frozen=True)
class Seat:
    start: date               # taking office, not the election: a substitute can follow years later
    end: date | None          # last day held; None = still running
    department: str | None
    department_number: str | None
    constituency: str | None  # number within the department
    end_reason: str | None


@dataclass(frozen=True)
class Period:
    body: str                 # source_id of the group or committee
    role: str | None
    start: date
    end: date | None


@dataclass(frozen=True)
class Deputy:
    source_id: str            # "PA721584", the same id in ballots and transcripts
    first_name: str
    last_name: str
    seats: tuple[Seat, ...]
    groups: tuple[Period, ...]
    committees: tuple[Period, ...]


def holds(period, on: date) -> bool:
    """Both ends inclusive, the rule of the EP side (Documentation/vote-participation.md)."""
    return period.start <= on and (period.end is None or on <= period.end)


def _periods(mandates: list[dict], kind: str) -> tuple[Period, ...]:
    found = [
        Period(body, text((entry.get("infosQualite") or {}).get("codeQualite")), day(entry["dateDebut"]), day(entry.get("dateFin")))
        for entry in mandates if entry.get("typeOrgane") == kind
        for body in items((entry.get("organes") or {}).get("organeRef"))
    ]
    return tuple(sorted(found, key=lambda one: (one.start, one.end or date.max)))


def parse_deputy(actor: dict, term: int) -> Deputy | None:
    """None for a person without a seat in that term (senators, ministers, guests)."""
    mandates = [entry for entry in items((actor.get("mandats") or {}).get("mandat")) if text(entry.get("legislature")) == str(term)]
    seats = []
    for entry in mandates:
        if entry.get("typeOrgane") != "ASSEMBLEE":
            continue
        place = (entry.get("election") or {}).get("lieu") or {}
        function = entry.get("mandature") or {}
        seats.append(Seat(day(function.get("datePriseFonction")) or day(entry["dateDebut"]), day(entry.get("dateFin")), text(place.get("departement")),
                          text(place.get("numDepartement")), text(place.get("numCirco")), text(function.get("causeFin"))))
    if not seats:
        return None
    name = actor["etatCivil"]["ident"]
    return Deputy(text(actor["uid"]), text(name["prenom"]) or "", text(name["nom"]) or "",
                  tuple(sorted(seats, key=lambda one: one.start)), _periods(mandates, "GP"), _periods(mandates, "COMPER"))


def parse_archive(path: Path, term: int) -> tuple[dict[str, Deputy], dict[str, Group], dict[str, str]]:
    """``(deputies, groups of the term, {committee id: name})``."""
    deputies, groups, committees = {}, {}, {}
    with zipfile.ZipFile(path) as files:
        for name in files.namelist():
            if "/acteur/" in name:
                deputy = parse_deputy(json.loads(files.read(name))["acteur"], term)
                if deputy:
                    deputies[deputy.source_id] = deputy
            elif "/organe/" in name:
                body = json.loads(files.read(name))["organe"]
                kind, id_ = body.get("codeType"), body["uid"]
                if kind == "GP" and text(body.get("legislature")) == str(term):
                    span = body["viMoDe"]
                    groups[id_] = Group(id_, text(body["libelleAbrev"]), text(body["libelle"]), text(body.get("couleurAssociee")),
                                        day(span["dateDebut"]), day(span["dateFin"]))
                elif kind == "COMPER":
                    committees[id_] = text(body.get("libelleAbrege")) or text(body["libelle"])
                elif kind == "CNPS":     # set up for one bill; its long name repeats the bill's title
                    committees[id_] = "Commission spéciale"
    return deputies, groups, committees
