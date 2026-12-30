"""Speeches from the Senate's verbatim record (cri.zip on data.senat.fr, 2003 onwards).

One item is one ``cri:intervenant`` block: what a speaker says until anybody else is recorded.
Unlike the Assembly's file it does not mark interjections, so a speech that is interrupted comes
as several blocks.
"""

from __future__ import annotations

import html
import re
import zipfile
from dataclasses import dataclass
from datetime import date

_BLOCK = re.compile(r"<cri:titreS1\b[^>]*>(?P<title>.*?)</cri:titreS1>|<cri:intervenant (?P<head>[^>]*)>(?P<body>.*?)</cri:intervenant>", re.S)
_NOT_SPOKEN = re.compile(r"<cri:(orateurnom|orateurqualite|infoentreparentheses|titre\w*)\b.*?</cri:\1>", re.S)
_PRINTED_ROLE = re.compile(r"<cri:orateurqualite\b.*?</cri:orateurqualite>", re.S)
_TAG = re.compile(r"<[^>]+>")


@dataclass
class Block:
    day: date
    number: str
    person: str               # the Senate's own id, "04033B"; ministers have one too
    speaker: str
    role: str
    debate: str
    text: str


def _plain(markup: str) -> str:
    return " ".join(html.unescape(_TAG.sub("", markup)).split())


def _attribute(head: str, name: str) -> str:
    found = re.search(rf"\b{name}=(['\"])(.*?)\1", head)
    return " ".join(html.unescape(found[2]).split()) if found else ""


def decode(source: bytes) -> str:
    """The files say iso-8859-1, but some are really UTF-8."""
    try:
        return source.decode("utf-8")
    except UnicodeDecodeError:
        return source.decode("cp1252", "replace")


def parse_day(name: str, source: bytes) -> list[Block]:
    stamp = re.search(r"d(\d{4})(\d\d)(\d\d)", name)
    day, debate, blocks = date(*map(int, stamp.groups())), "", []
    for found in _BLOCK.finditer(decode(source)):
        if found["head"] is None:
            title = _plain(found["title"])
            debate = debate if title.lower().startswith("présidence de") else title
            continue
        text = "\n".join(filter(None, (_plain(p) for p in _NOT_SPOKEN.sub(" ", found["body"]).split("</p>"))))
        text = re.sub(r"^[\s.,:–-]+", "", text)
        printed = _PRINTED_ROLE.search(found["body"])      # recent files give the role only here
        role = _attribute(found["head"], "qua") or (_plain(printed[0]) if printed else "")
        blocks.append(Block(day, _attribute(found["head"], "id"), _attribute(found["head"], "mat"), _attribute(found["head"], "nom"),
                            role.strip(" ,."), debate, text))
    return blocks


def read_archive(path):
    with zipfile.ZipFile(path) as files:
        for name in sorted(files.namelist()):
            if name.endswith(".xml"):
                yield parse_day(name, files.read(name))
