"""Assembly speeches -> data/processed_an/analysis_set_an.csv, for the EU pipeline's tone model.

    epd-arm python tone_prepare.py

Same rules as prepare_speeches_fr.py: forms of address and stage directions are stripped into
``text_clean``, the raw text stays in the database, nothing is dropped without a reason.
Interjections and the chair are already separate kinds in the database and are not scored.
The order is shuffled (fixed seed), so a run that stops early is still a random sample.
"""

from __future__ import annotations

import re
import sqlite3
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from prepare_speeches import MIN_WORDS  # noqa: E402
from prepare_speeches_fr import clean  # noqa: E402

# Applause and uproar lists run past the 200 characters the EU rule allows.
LONG_DIRECTION = re.compile(r"\((?:Vifs? |Quelques |Nouve\w+ )?(?:Applaudiss|Exclam|Rire|Mouvement|Protest|Sourire|Même mouvement|M\. |Mme |MM\. |Plusieurs|Les député)[^()]{200,3000}\)")
PREPARE_VERSION = "0.1.0-an"
OUT = ROOT / "data" / "processed_an"


def main() -> None:
    db = sqlite3.connect(f"file:{ROOT / 'data/france/france.sqlite'}?mode=ro", uri=True)
    df = pd.read_sql("""SELECT s.record || ':' || s.position AS id, s.speaker_id AS member_id, s.speaker, s.role, s.day AS date,
                               s.debate AS title, s.text, d.id IS NOT NULL AS had_seat
                        FROM speeches s LEFT JOIN deputies d ON d.id = s.speaker_id WHERE s.kind = 'speech'""", db)
    cleaned = df.text.map(lambda text: clean(LONG_DIRECTION.sub(" ", text)))
    df["text_clean"] = cleaned.map(lambda pair: pair[0])
    df["stage_directions_removed"] = cleaned.map(lambda pair: pair[1])
    df["clean_words"] = df.text_clean.str.split().str.len()
    # Who speaks for the government is a different kind of speech from a deputy's: keep them apart.
    role = df.role.fillna("").str.lower()
    df["speech_type"] = "deputy"
    df.loc[role.str.contains("rapporteu"), "speech_type"] = "rapporteur"
    df.loc[role.str.contains("ministre|secrétaire d.état|garde des sceaux"), "speech_type"] = "government"
    df.loc[(df.speech_type == "deputy") & (df.had_seat == 0), "speech_type"] = "other"
    df["exclude_reason"] = None
    df.loc[df.clean_words < MIN_WORDS, "exclude_reason"] = "too_short"
    df["prepare_version"] = PREPARE_VERSION
    OUT.mkdir(parents=True, exist_ok=True)
    df.drop(columns=["text", "text_clean"]).to_csv(OUT / "speeches_an_flags.csv", index=False)
    keep = df[df.exclude_reason.isna()].drop(columns="text").sample(frac=1, random_state=42)
    keep.to_csv(OUT / "analysis_set_an.csv", index=False)
    print(df.exclude_reason.fillna("kept").value_counts().to_dict(), keep.speech_type.value_counts().to_dict(),
          "directions removed", int(df.stage_directions_removed.sum()), "words", int(keep.clean_words.sum()))


if __name__ == "__main__":
    main()
