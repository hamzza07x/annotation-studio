#!/usr/bin/env python3
"""
Create blank final-format templates (one per assigned episode).

These are only a format reference. The real submission files are written by
tools/merge.py after both annotators export their CSVs.

Usage:
    python tools/make_templates.py
"""

from __future__ import annotations

import csv
import io
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPLETED = HERE.parent
PROJECT = COMPLETED.parent

ASSIGNED_PREFIXES = ("0205_", "0206_", "0207_", "0208_")

ORIGINAL_COLUMNS = [
    "episode", "segment_id", "speaker", "start_s", "end_s", "duration_s",
    "audio_file", "source_audio", "transcript", "audio_features",
    "llm_label", "llm_confidence", "llm_rationale", "annotated_with",
]

FINAL_COLUMNS = ORIGINAL_COLUMNS + [
    "human_label_1", "human_label_2", "human_transcript", "genre",
    "reviewed", "human_notes",
]


def main() -> int:
    original_dir = PROJECT / "csv" / "Podcast CSV Files"
    if not original_dir.is_dir():
        raise SystemExit(f"Not found: {original_dir}")

    out_dir = COMPLETED / "templates"
    out_dir.mkdir(parents=True, exist_ok=True)

    for ep_dir in sorted(
        d for d in original_dir.iterdir()
        if d.is_dir() and d.name.startswith(ASSIGNED_PREFIXES)
    ):
        csv_files = sorted(ep_dir.glob("*.csv"))
        if not csv_files:
            continue
        with io.open(csv_files[0], "r", encoding="utf-8-sig", newline="") as fh:
            rows = list(csv.DictReader(fh))

        out_rows = []
        for row in rows:
            out_rows.append({
                **{col: row.get(col, "") for col in ORIGINAL_COLUMNS},
                "human_label_1": "",
                "human_label_2": "",
                "human_transcript": row.get("transcript", ""),
                "genre": "",
                "reviewed": "FALSE",
                "human_notes": "",
            })

        out_path = out_dir / csv_files[0].name
        with io.open(out_path, "w", encoding="utf-8-sig", newline="") as fh:
            writer = csv.DictWriter(fh, fieldnames=FINAL_COLUMNS, lineterminator="\n")
            writer.writeheader()
            writer.writerows(out_rows)
        print(f"  wrote {out_path.name} ({len(out_rows)} rows)")

    print(f"\nTemplates written to {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
