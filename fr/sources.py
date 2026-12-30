"""Where the Assemblée nationale publishes its data, and how a dated copy is kept.

Licence: Licence Ouverte / Open Licence (Etalab). Reuse is free, the source must be named.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

TERM = 17
_BASE = "https://data.assemblee-nationale.fr/static/openData/repository/17"

FILES = {
    "scrutins_17.json.zip": f"{_BASE}/loi/scrutins/Scrutins.json.zip",
    "acteurs_historique.json.zip": f"{_BASE}/amo/tous_acteurs_mandats_organes_xi_legislature/"
                                   "AMO30_tous_acteurs_tous_mandats_tous_organes_historique.json.zip",
    "dossiers_17.json.zip": f"{_BASE}/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip",
    "transcripts_17.xml.zip": f"{_BASE}/vp/syceronbrut/syseron.xml.zip",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as file:
        while chunk := file.read(1 << 20):
            digest.update(chunk)
    return digest.hexdigest()


def download(folder: Path) -> None:
    """One dated snapshot. A file that is already there is kept: raw data is never overwritten."""
    folder.mkdir(parents=True, exist_ok=True)
    for name, url in FILES.items():
        target = folder / name
        if target.exists():
            print(f"kept       {name}")
            continue
        partial = target.with_suffix(".partial")
        request = urllib.request.Request(url, headers={"User-Agent": "open-data-client"})
        with urllib.request.urlopen(request, timeout=300) as response, partial.open("wb") as out:
            shutil.copyfileobj(response, out)
            expected = response.headers.get("Content-Length")
        if expected and partial.stat().st_size != int(expected):
            raise OSError(f"{name}: got {partial.stat().st_size} bytes, expected {expected}")
        partial.rename(target)
        print(f"downloaded {name}")


def write_manifest(folder: Path) -> dict:
    manifest = {"written": datetime.now(timezone.utc).isoformat(timespec="seconds"), "files": {}}
    for name, url in FILES.items():
        path = folder / name
        manifest["files"][name] = {"url": url, "bytes": path.stat().st_size, "sha256": sha256(path)}
    (folder / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    return manifest
