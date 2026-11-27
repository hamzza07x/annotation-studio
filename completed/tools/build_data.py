#!/usr/bin/env python3
"""
Build data.js for the local Phase 1 annotation studio.

This script ONLY packages the provided CSV rows and points at the provided
audio clips. It does not create labels, transcripts, or genres.

Usage:
    python tools/build_data.py

It expects this layout:
    DLP project/
        csv/Podcast CSV Files/<episode>/<episode>.csv
        audio/<episode>/audio_segments/*.mp3
        completed/
            annotate.html
            data.js
"""

from __future__ import annotations

import csv
import io
import json
import os
import sys
from pathlib import Path

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
HERE = Path(__file__).resolve().parent          # .../completed/tools
COMPLETED = HERE.parent                          # .../completed
PROJECT = COMPLETED.parent                       # .../DLP project

CSV_ROOT = PROJECT / "csv" / "Podcast CSV Files"
AUDIO_ROOT = PROJECT / "audio"
OUT = COMPLETED / "data.js"

ASSIGNED_PREFIXES = ("0205_", "0206_", "0207_", "0208_")


def find_csv_dir() -> Path:
    """Return the directory that contains the per-episode CSV folders."""
    if CSV_ROOT.is_dir():
        return CSV_ROOT
    # Fallback: look for a folder named "Podcast CSV Files" next to the project.
    for p in PROJECT.rglob("Podcast CSV Files"):
        if p.is_dir():
            return p
    raise SystemExit(
        "Could not find 'Podcast CSV Files'. Expected:\n  " + str(CSV_ROOT)
    )


def find_audio_dir() -> Path | None:
    if AUDIO_ROOT.is_dir():
        return AUDIO_ROOT
    return None


def read_csv(path: Path) -> list[dict[str, str]]:
    with io.open(path, "r", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def main() -> int:
    csv_root = find_csv_dir()
    audio_root = find_audio_dir()

    episode_dirs = sorted(
        d for d in csv_root.iterdir()
        if d.is_dir() and d.name.startswith(ASSIGNED_PREFIXES)
    )
    if not episode_dirs:
        raise SystemExit(f"No assigned episode folders found in {csv_root}")

    episodes = []
    missing_audio: list[str] = []
    total_rows = 0

    for ep_dir in episode_dirs:
        csv_files = sorted(ep_dir.glob("*.csv"))
        if not csv_files:
            print(f"WARNING: no CSV in {ep_dir}", file=sys.stderr)
            continue
        csv_path = csv_files[0]
        rows = read_csv(csv_path)

        out_rows = []
        for row in rows:
            audio_file = (row.get("audio_file") or "").replace("\\", "/").lstrip("/")
            rel = f"../audio/{ep_dir.name}/{audio_file}"
            if audio_root is not None:
                disk = audio_root / ep_dir.name / audio_file
                if not disk.is_file():
                    missing_audio.append(str(disk))
            out_rows.append({**row, "audio_rel": rel})

        total_rows += len(out_rows)
        episodes.append(
            {
                "episode": ep_dir.name,
                "csv_name": csv_path.name,
                "folder": ep_dir.name,
                "rows": out_rows,
            }
        )
        print(f"  {ep_dir.name[:60]:60s} {len(out_rows):4d} clips")

    payload = {
        "schema": 1,
        "source": "Provided Phase 1 CSV files; no labels were generated.",
        "episodes": episodes,
    }

    # json.dumps with ensure_ascii=False keeps the Urdu readable in the file.
    text = json.dumps(payload, ensure_ascii=False, indent=1)
    # Make the JSON safe to embed inside a <script> tag.
    text = text.replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    OUT.write_text("window.DLP_DATA = " + text + ";\n", encoding="utf-8")

    size_mb = OUT.stat().st_size / (1024 * 1024)
    print(f"\nWrote {OUT} ({size_mb:.2f} MB), {len(episodes)} episodes, {total_rows} clips")
    if missing_audio:
        print(f"WARNING: {len(missing_audio)} audio files not found, e.g.:", file=sys.stderr)
        for p in missing_audio[:5]:
            print("  " + p, file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
