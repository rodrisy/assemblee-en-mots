"""Derived figures. Same counting rules as the EP side, so the numbers mean the same thing.

* **majority** - the position with most votes in the group; a tie is no majority
  (``eu/core/group_majority.py``). The source's own ``positionMajoritaire`` is not used: in 3 %
  of the cases it contradicts the group's ballots (2 for, 16 against, "pour"); check.py counts it.
* **with the group** - ballots cast like that majority / ballots cast when there was one. Never
  for deputies who sit without a group (NI).
* **took part** - ballots cast / votes held while the deputy had a seat, without the votes an
  office kept them from. It is *not* attendance: most votes are on amendments, and half of
  them had 130 voters or fewer, out of 577 deputies.
* **agreement** - same position / votes where both cast one; abstention against "for" is a
  disagreement (``eu/core/mep_agreement.py``).

Motions of censure enter none of them: only the votes for are recorded.
"""

from __future__ import annotations

from .roll_calls import ABSTENTION, AGAINST, FOR

NO_GROUP = "NI"


def majority(counts: dict[str, int]) -> str | None:
    ranked = sorted(((counts.get(position, 0), position) for position in (FOR, AGAINST, ABSTENTION)), reverse=True)
    return ranked[0][1] if ranked[0][0] > ranked[1][0] else None


def counts_for_stats(method: str) -> bool:
    return method != "MOC"


def share(part: int, whole: int) -> float | None:
    return round(part / whole * 100, 1) if whole else None
