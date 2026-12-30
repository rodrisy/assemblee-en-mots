"""Which side of the government a member's group was on, on a given day.

``opposition`` or ``majority``; ``unaligned`` where no side is declared (people without a group) or
where we will not guess (groups that sat across the divide).

Assembly, 2007-2024: ``positionPolitique`` in the Assembly's own group records. "Minoritaire" means
a group that did not declare itself opposition, in practice the majority's partners, so it counts
as majority. One exception: the communist group of 2012-2017 (GDR) carries that label but voted
against the government's confidence motion, so it stays unaligned.
Assembly, since July 2024: that field is still empty. The declarations were published when the
groups were formed (EPR majority; DEM and HOR minority; the rest opposition). The Droite
républicaine withdrew its opposition declaration on 8 October 2024 and has not changed it since.
Senate: the open data has no such field. A Senate group takes the side its party's group declared
at the Assembly in the same term. Centrists (UC) and radicals (RDSE) are left unaligned.
"""

from __future__ import annotations

import csv
import json
import zipfile
from collections import defaultdict

OPPOSITION, MAJORITY, UNALIGNED = "opposition", "majority", "unaligned"
TERMS = [("2024-07-18", 17), ("2022-06-22", 16), ("2017-06-21", 15), ("2012-06-20", 14), ("2007-06-20", 13), ("2002-06-19", 12)]
DR_SWITCH = "2024-10-08"
_TERM_17 = {"EPR": MAJORITY, "DEM": MAJORITY, "HOR": MAJORITY, "RN": OPPOSITION, "AD": OPPOSITION, "UDR": OPPOSITION,
            "LFI-NFP": OPPOSITION, "SOC": OPPOSITION, "ECOS": OPPOSITION, "GDR": OPPOSITION, "LIOT": OPPOSITION}
_SENATE = {                                        # code in ODSEN_HISTOGROUPES.csv -> side per term
    "UMP": {12: MAJORITY, 13: MAJORITY, 14: OPPOSITION, 15: OPPOSITION, 16: OPPOSITION},
    "SOC": {12: OPPOSITION, 13: OPPOSITION, 14: MAJORITY, 15: OPPOSITION, 16: OPPOSITION, 17: OPPOSITION},
    "CRC": {12: OPPOSITION, 13: OPPOSITION, 15: OPPOSITION, 16: OPPOSITION, 17: OPPOSITION},
    "GEST": {15: OPPOSITION, 16: OPPOSITION, 17: OPPOSITION},
    "LREM": {15: MAJORITY, 16: MAJORITY, 17: MAJORITY},
    "RTLI": {15: MAJORITY, 16: MAJORITY, 17: MAJORITY},
}


def term(day: str) -> int:
    return next(number for start, number in TERMS if day >= start)


def assembly_side(code: str, declared: str | None, number: int, day: str) -> str:
    if number == 17:
        if code == "DR":
            return OPPOSITION if day < DR_SWITCH else MAJORITY
        return _TERM_17.get(code, UNALIGNED)
    if number == 14 and code == "GDR":
        return UNALIGNED
    return {"Opposition": OPPOSITION, "Majoritaire": MAJORITY, "Minoritaire": MAJORITY}.get(declared, UNALIGNED)


def senate_side(code: str, day: str) -> str:
    if code == "UMP" and term(day) == 17:
        return OPPOSITION if day < DR_SWITCH else MAJORITY
    return _SENATE.get(code, {}).get(term(day), UNALIGNED)


class Sides:
    """``side(chamber, person, day)`` from dated group memberships."""

    def __init__(self, actors_zip, senate_groups_csv):
        self._periods = defaultdict(list)
        with zipfile.ZipFile(actors_zip) as files:
            names, bodies = files.namelist(), {}
            for name in names:
                if "/organe/" in name:
                    body = json.loads(files.read(name))["organe"]
                    if body.get("codeType") == "GP" and body.get("legislature"):
                        bodies[body["uid"]] = (body["libelleAbrev"], body.get("positionPolitique"), int(body["legislature"]))
            for name in names:
                if "/acteur/" not in name:
                    continue
                person = json.loads(files.read(name))["acteur"]
                mandates = (person.get("mandats") or {}).get("mandat") or []
                for one in mandates if isinstance(mandates, list) else [mandates]:
                    body = bodies.get((one.get("organes") or {}).get("organeRef")) if one.get("typeOrgane") == "GP" else None
                    if body:
                        self._periods["Assembly", person["uid"]["#text"]].append((one["dateDebut"][:10], (one["dateFin"] or "9999")[:10], body))
        with open(senate_groups_csv, encoding="cp1252", newline="") as file:
            for row in csv.DictReader(line for line in file if not line.startswith("%")):
                start, end = row["Date de début d'appartenance"][:10], row["Date de fin d'appartenance"][:10] or "9999"
                self._periods["Senate", row["Matricule"]].append((start, end, row["Code du groupe politique"]))

    def side(self, chamber: str, person: str, day: str) -> str:
        # On the day somebody changes group both periods match; the later one counts.
        found = [period for period in self._periods.get((chamber, person), []) if period[0] <= day <= period[1]]
        if not found:
            return UNALIGNED
        body = max(found, key=lambda period: period[0])[2]
        return senate_side(body, day) if chamber == "Senate" else assembly_side(*body, day)
