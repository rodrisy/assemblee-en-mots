#!/bin/bash
# New dated snapshot -> database -> checks -> site. Stops before the site if a check fails.
#   ./update.sh              today's files (about 125 MB, downloaded once)
#   ./update.sh 2026-12-28   rebuild from a snapshot that is already there
set -euo pipefail
cd "$(dirname "$0")"
day="${1:-$(date +%F)}"
python3.12 -m unittest discover -s tests -t . 2>&1 | tail -1
python3.12 build_db.py "../data/raw_an/$day" --download
python3.12 check.py
python3.12 export_site.py
