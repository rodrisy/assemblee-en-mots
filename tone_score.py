"""Runs the unchanged EU scorer (../score_speeches.py) on another input file.

    epd-arm python tone_score.py INPUT.csv RUN_NAME [--limit N]
    epd-arm python tone_score.py INPUT.csv RUN_NAME --report    # tables from what is scored so far

Same model, revision, French sentence splitter and thresholds as the French EU speeches, so both
are measured alike. Resumable: the same command goes on where it stopped.
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
os.chdir(ROOT)
import score_speeches as scorer  # noqa: E402

REVISION = "d2b85face108b9a2ad36aa793115810f5efd783b"

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("run_name")
    parser.add_argument("--limit", type=int)
    parser.add_argument("--report", action="store_true")
    options = parser.parse_args()
    scorer.LANG, scorer.INPUT = "fr", options.input
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)-7s %(message)s")
    if options.report:
        scorer.cmd_report(argparse.Namespace(run_name=options.run_name))
        sys.exit()
    scorer.cmd_run(argparse.Namespace(run_name=options.run_name, limit=options.limit, revision=REVISION, batch_size=16, chunk=100))
