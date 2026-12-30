"""The open data is XML turned into JSON: one child is an object, several are a list, none is null."""

from __future__ import annotations

from datetime import date


def items(value) -> list:
    if value is None:
        return []
    return [one for one in (value if isinstance(value, list) else [value]) if one is not None]


def text(value) -> str | None:
    """A scalar; ``{"@xsi:nil": "true"}`` and blanks are None, ``{"#text": ...}`` is its text."""
    if isinstance(value, dict):
        value = value.get("#text")
    return (value.strip() or None) if isinstance(value, str) else None


def day(value) -> date | None:
    value = text(value)
    return date.fromisoformat(value[:10]) if value else None


def walk(node):
    """Every object in a nested document, outermost first."""
    if isinstance(node, dict):
        yield node
        for child in node.values():
            yield from walk(child)
    elif isinstance(node, list):
        for child in node:
            yield from walk(child)
