"""Roll calls (*scrutins publics*) of the Assemblée nationale.

What the source does and does not say:

* It names who voted for, against or abstained, by id, with the group of that day.
* ``nonVotants`` are only people whose office kept them from voting (the presiding officer,
  the President of the Assemblée, members of the government). **Absent deputies are not
  listed**; they are derived from the seats held that day, see stats.py.
* A motion of censure records the votes *for* only: silence there is not a position.
* A correction (*mise au point*) is a deputy saying afterwards what they meant to vote. It
  never changes the official result, so it is kept beside the ballot, not in it.
"""

from __future__ import annotations

import json
import re
import zipfile
from collections import Counter
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from ._json import day, items, text

FOR, AGAINST, ABSTENTION, EXCUSED = "FOR", "AGAINST", "ABSTENTION", "EXCUSED"
CAST = frozenset({FOR, AGAINST, ABSTENTION})
POSITIONS = {"pours": FOR, "contres": AGAINST, "abstentions": ABSTENTION, "nonVotants": EXCUSED}
#: Corrections also know a deliberate "did not take part".
CORRECTIONS = {**POSITIONS, "nonVotantsVolontaires": "NOT_TAKING_PART"}
REASONS = {"MG": "government", "PAN": "president", "PSE": "presiding"}

#: The source's typos ("l'amendemement", "le sous-amendmeent", "l'aticle") are matched on purpose.
_KINDS = (
    ("censure", r"la motion de censure"),
    ("rejection", r"(?:sur )?la motion (?:(?:de|d')\s*(?:rejet|renvoi|ajournement)|référendaire)"),
    ("subamendment", r"les? sous-?\s*am\w+"),
    ("amendment", r"(?:l'|les )\s*am[a-z]*d[a-z]*"),
    ("article", r"(?:l'|les )\s*ar?ticles?"),
    ("whole", r"(?:sur )?l'ensemble|(?:le projet|la proposition) de (?:loi|résolution)"),
    ("part", r"la (?:première|deuxième|troisième|seconde) partie"),
    ("statement", r"la déclaration"),
    ("procedure", r"la demande de|la proposition du gouvernement"),
)


@dataclass(frozen=True)
class Ballot:
    member: str
    group: str                # the group body the source files the ballot under
    position: str
    proxy: bool
    reason: str | None        # only for EXCUSED


@dataclass(frozen=True)
class RollCall:
    source_id: str            # "VTANR5L17V2657"
    number: int               # runs through the whole term
    day: date
    sitting: str
    method: str               # SPO ordinary, SPS solemn, MOC motion of censure
    kind: str
    title: str
    adopted: bool
    requested_by: str | None
    needed: int | None
    totals: dict[str, int]    # as published
    group_sizes: dict[str, int]
    ballots: tuple[Ballot, ...]
    corrections: tuple[tuple[str, str], ...]   # (member, position they say they meant)
    bill: str | None          # dossierRef, given for under half of the votes
    bill_title: str | None


def kind_of(title: str) -> str:
    start = title.strip().lower().replace("’", "'")
    return next((kind for kind, pattern in _KINDS if re.match(pattern, start)), "other")


def _voters(node) -> list[dict]:
    return [voter for one in items(node) if isinstance(one, dict) for voter in items(one.get("votant"))]


def parse_roll_call(source: dict) -> RollCall:
    summary = source["syntheseVote"]
    counts = summary["decompte"]
    ballots, sizes = [], {}
    for group in items(source["ventilationVotes"]["organe"]["groupes"]["groupe"]):
        sizes[group["organeRef"]] = int(group["nombreMembresGroupe"])
        for name, node in group["vote"]["decompteNominatif"].items():
            for voter in _voters(node):
                reason = voter.get("causePositionVote")
                ballots.append(Ballot(voter["acteurRef"], group["organeRef"], POSITIONS[name],
                                      voter.get("parDelegation") == "true", REASONS.get(reason, reason)))
    twice = [member for member, times in Counter(one.member for one in ballots).items() if times > 1]
    if twice:
        raise ValueError(f"{source['uid']}: two ballots for {twice}")
    corrections = source.get("miseAuPoint") or {}
    bill = (source.get("objet") or {}).get("dossierLegislatif") or {}
    title = " ".join(source["titre"].split())
    return RollCall(
        source_id=source["uid"], number=int(source["numero"]), day=day(source["dateScrutin"]), sitting=source["seanceRef"],
        method=source["typeVote"]["codeTypeVote"], kind=kind_of(title), title=title,
        adopted={"adopté": True, "rejeté": False}[source["sort"]["code"]],
        requested_by=text((source.get("demandeur") or {}).get("texte")),
        needed=int(summary["nbrSuffragesRequis"]) if text(summary.get("nbrSuffragesRequis")) else None,
        totals={FOR: int(counts["pour"]), AGAINST: int(counts["contre"]), ABSTENTION: int(counts["abstentions"]),
                EXCUSED: int(counts["nonVotants"])},
        group_sizes=sizes, ballots=tuple(ballots),
        corrections=tuple((voter["acteurRef"], position) for name, position in CORRECTIONS.items()
                          for voter in _voters(corrections.get(name))),
        bill=bill.get("dossierRef"), bill_title=text(bill.get("libelle")),
    )


def parse_archive(path: Path) -> list[RollCall]:
    with zipfile.ZipFile(path) as files:
        found = [parse_roll_call(json.loads(files.read(name))["scrutin"]) for name in files.namelist() if name.endswith(".json")]
    return sorted(found, key=lambda one: one.number)
