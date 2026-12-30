"""Bills (*dossiers législatifs*), and which bill a roll call belongs to.

The Assemblée names the bill for 45 % of the votes. For the rest the bill's title is inside the
vote's title; it counts only if that bill was also on the agenda of the same sitting. Without
that second condition the title alone was wrong in 9 of 11 checkable cases, because a text is
often tabled several times under one title. With it, 4,615 of 4,634 guesses (99.6 %) hit the bill
the Assemblée itself names (snapshot of 2026-12-28; ``check.py`` measures it again).
"""

from __future__ import annotations

import json
import re
import unicodedata
import zipfile
from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path

from ._json import items, text, walk

_BILL_IN_TITLE = re.compile(
    r"\b(?:du|de la|le|la|au|à la|d['’]une?)\s+((?:projet|proposition) de (?:loi|résolution).*?)"
    r"\s*(?:\([^()]*(?:lecture|texte|commission|49|législative)[^()]*\))?\s*\.?\s*$", re.I | re.S)


@dataclass
class Bill:
    source_id: str
    title: str
    procedure: str | None
    committee: str | None                 # the Assemblée's lead committee, "commission saisie au fond"
    titles: set[str] = field(default_factory=set)     # every folded title it is known under
    sittings: set[str] = field(default_factory=set)
    roll_calls: set[str] = field(default_factory=set)


def fold(value: str) -> str:
    plain = unicodedata.normalize("NFKD", value.lower().replace("œ", "oe"))
    return " ".join(re.findall(r"[a-z0-9]+", "".join(char for char in plain if not unicodedata.combining(char))))


def parse_archive(path: Path) -> dict[str, Bill]:
    bills, titles = {}, defaultdict(set)
    with zipfile.ZipFile(path) as files:
        for name in files.namelist():
            source = json.loads(files.read(name)) if name.endswith(".json") else {}
            if "/dossierParlementaire/" in name:
                source = source["dossierParlementaire"]
                bill = Bill(source["uid"], text(source["titreDossier"]["titre"]),
                            text((source.get("procedureParlementaire") or {}).get("libelle")), None)
                for act in walk(source.get("actesLegislatifs")):
                    code = act.get("codeActe") or ""
                    if bill.committee is None and re.fullmatch(r"AN\w*-COM-FOND", code):
                        bill.committee = text(act.get("organeRef"))
                    if text(act.get("reunionRef")):
                        bill.sittings.add(act["reunionRef"])
                    if isinstance(act.get("voteRefs"), dict):
                        bill.roll_calls.update(items(act["voteRefs"].get("voteRef")))
                titles[bill.source_id].add(fold(bill.title))
                bills[bill.source_id] = bill
            elif "/document/" in name:
                source = source.get("document") or source
                title = text((source.get("titres") or {}).get("titrePrincipal"))
                if title and text(source.get("dossierRef")):
                    titles[source["dossierRef"]].add(fold(title))
    for id_, bill in bills.items():
        bill.titles = titles[id_]
    return bills


class Linker:
    """``link`` returns ``(bill id or None, how)``; ``how`` is stored so every guess stays visible."""

    def __init__(self, bills: dict[str, Bill]):
        self.bills = bills
        self.by_title, self.by_sitting, self.by_roll_call = defaultdict(set), defaultdict(set), defaultdict(set)
        for id_, bill in bills.items():
            for index, keys in ((self.by_title, bill.titles), (self.by_sitting, bill.sittings), (self.by_roll_call, bill.roll_calls)):
                for key in keys:
                    index[key].add(id_)

    def link(self, roll_call) -> tuple[str | None, str]:
        if roll_call.bill:      # may be newer than the bills file, which is refreshed less often
            return roll_call.bill, "official"
        listed = self.by_roll_call.get(roll_call.source_id, set())
        if len(listed) == 1:
            return next(iter(listed)), "official_bill_file"
        return self.guess(roll_call.title, roll_call.sitting)

    def guess(self, title: str, sitting: str) -> tuple[str | None, str]:
        found = _BILL_IN_TITLE.search(title)
        if not found:
            return None, "no_bill_in_title"
        return self.match(fold(found[1]), sitting)

    def match(self, wanted: str, sitting: str) -> tuple[str | None, str]:
        """The bill debated in that sitting whose title is (nearly) ``wanted``, already folded."""
        here = self.by_sitting.get(sitting, set())
        exact = self.by_title.get(wanted, set()) & here
        if len(exact) == 1:
            return next(iter(exact)), "title_and_sitting"
        if exact:
            return None, "ambiguous"
        words, close = set(wanted.split()), []
        for id_ in here:
            other = set(fold(self.bills[id_].title).split())
            shorter = min(len(words), len(other))
            if shorter >= 4 and len(words & other) / shorter >= 0.8:
                close.append(id_)
        return (close[0], "similar_title_and_sitting") if len(close) == 1 else (None, "ambiguous" if close else "no_match")
