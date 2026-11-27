#!/usr/bin/env python3
"""
Merge the two independent annotator exports into the final Phase 1 CSVs.

Each student exports `phase1_annotatorN.csv` from the annotation studio.
Put them in:
    completed/annotator1/phase1_annotator1.csv
    completed/annotator2/phase1_annotator2.csv

Then run:
    python tools/merge.py

The final files are written to completed/submission/ with the ORIGINAL
file names. The original transcript and llm_* columns are copied from the
provided CSVs, never from the exports, so they stay unchanged.

Rules used by the merge:
  * human_label_1 / human_label_2 come from the two students.
  * human_transcript: the primary annotator's correction if it differs from
    the original, otherwise the other annotator's correction, otherwise the
    original. --primary chooses the primary (default 1).
  * genre: primary's genre if set, else the other's. Conflicts are reported.
  * reviewed: TRUE only when both students marked the clip reviewed.
  * human_notes: both notes combined with A1:/A2: prefixes.

Reports (written next to the final CSVs):
  merge_report.txt
  label_disagreements.csv
  transcript_conflicts.csv
  genre_conflicts.csv
  missing_or_incomplete.csv
  validation_issues.csv
"""

from __future__ import annotations

import argparse
import csv
import io
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPLETED = HERE.parent
PROJECT = COMPLETED.parent

ASSIGNED_PREFIXES = ("0205_", "0206_", "0207_", "0208_")

LABELS = {
    "sad", "happy", "disgust", "surprise", "fear", "anger",
    "contempt", "sarcastic", "neutral", "excited", "sympathetic", "hopeful",
}

GENRES = {
    "Sports", "Crime", "Politics", "Showbiz", "Religious", "Business", "Music",
    "Social Cultural issues", "Health", "Education", "Fitness",
    "Information Technology", "Traveling", "Food",
}

ORIGINAL_COLUMNS = [
    "episode", "segment_id", "speaker", "start_s", "end_s", "duration_s",
    "audio_file", "source_audio", "transcript", "audio_features",
    "llm_label", "llm_confidence", "llm_rationale", "annotated_with",
]

FINAL_COLUMNS = ORIGINAL_COLUMNS + [
    "human_label_1", "human_label_2", "human_transcript", "genre",
    "reviewed", "human_notes",
]

UNCHANGED_COLUMNS = [
    "speaker", "start_s", "end_s", "duration_s", "audio_file", "source_audio",
    "transcript", "audio_features", "llm_label", "llm_confidence",
    "llm_rationale", "annotated_with",
]


def read_csv(path: Path) -> list[dict[str, str]]:
    with io.open(path, "r", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def key(row: dict[str, str]) -> tuple[str, str]:
    return (row.get("episode", "").strip(), str(row.get("segment_id", "")).strip())


def find_original_dir(explicit: str | None) -> Path:
    if explicit:
        p = Path(explicit)
        if p.is_dir():
            return p
        raise SystemExit(f"Original CSV folder not found: {p}")
    candidate = PROJECT / "csv" / "Podcast CSV Files"
    if candidate.is_dir():
        return candidate
    for p in PROJECT.rglob("Podcast CSV Files"):
        if p.is_dir():
            return p
    raise SystemExit("Could not find 'Podcast CSV Files'. Use --originals PATH.")


def load_export(path: Path) -> dict[tuple[str, str], dict[str, str]]:
    if not path.is_file():
        raise SystemExit(
            f"Annotator export not found: {path}\n"
            f"Export it from the annotation studio and put it there."
        )
    rows = read_csv(path)
    out: dict[tuple[str, str], dict[str, str]] = {}
    for row in rows:
        k = key(row)
        if k in out:
            raise SystemExit(f"Duplicate row {k} in {path}")
        out[k] = row
    return out


def norm_label(value: str | None) -> str:
    s = (value or "").strip()
    return s.lower() if s else ""


def norm_genre(value: str | None) -> str:
    return (value or "").strip()


def is_true(value: str | None) -> bool:
    return (value or "").strip().upper() == "TRUE"


def choose_transcript(original: str, t1: str, t2: str, primary: int) -> tuple[str, str]:
    e1 = t1 != original
    e2 = t2 != original
    order = [(1, t1, e1), (2, t2, e2)] if primary == 1 else [(2, t2, e2), (1, t1, e1)]
    for num, text, edited in order:
        if edited:
            return text, f"annotator{num}"
    return original, "original"


def choose_genre(g1: str, g2: str, primary: int) -> tuple[str, str]:
    if g1 and g2 and g1 != g2:
        return (g1, "annotator1") if primary == 1 else (g2, "annotator2")
    if g1:
        return g1, "annotator1"
    if g2:
        return g2, "annotator2"
    return "", "none"


def write_csv(path: Path, columns: list[str], rows: list[dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with io.open(path, "w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.DictWriter(
            fh, fieldnames=columns, extrasaction="ignore", lineterminator="\n"
        )
        writer.writeheader()
        writer.writerows(rows)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--a1", default=str(COMPLETED / "annotator1" / "phase1_annotator1.csv"))
    ap.add_argument("--a2", default=str(COMPLETED / "annotator2" / "phase1_annotator2.csv"))
    ap.add_argument("--originals", default=None, help="Folder containing the per-episode original CSV folders")
    ap.add_argument("--out", default=str(COMPLETED / "submission"))
    ap.add_argument("--primary", type=int, choices=(1, 2), default=1,
                    help="Annotator whose transcript/genre wins when both edited (default 1)")
    ap.add_argument("--strict", action="store_true",
                    help="Exit with an error if any clip is missing a label or is not reviewed by both")
    ap.add_argument("--add-human-label", action="store_true",
                    help="Also write a single human_label column equal to human_label_1 (Phase 2 compatibility)")
    args = ap.parse_args()

    a1_path = Path(args.a1)
    a2_path = Path(args.a2)
    out_dir = Path(args.out)
    original_dir = find_original_dir(args.originals)

    print(f"Annotator 1: {a1_path}")
    print(f"Annotator 2: {a2_path}")
    print(f"Originals:   {original_dir}")
    print(f"Output:      {out_dir}")

    a1 = load_export(a1_path)
    a2 = load_export(a2_path)

    episode_dirs = sorted(
        d for d in original_dir.iterdir()
        if d.is_dir() and d.name.startswith(ASSIGNED_PREFIXES)
    )
    if not episode_dirs:
        raise SystemExit(f"No assigned episode folders in {original_dir}")

    report: list[str] = []
    label_disagreements: list[dict[str, str]] = []
    transcript_conflicts: list[dict[str, str]] = []
    genre_conflicts: list[dict[str, str]] = []
    incomplete: list[dict[str, str]] = []
    issues: list[dict[str, str]] = []

    totals = Counter()
    per_episode: list[tuple[str, Counter]] = []
    genre_conflict_episodes: set[str] = set()

    for ep_dir in episode_dirs:
        csv_files = sorted(ep_dir.glob("*.csv"))
        if not csv_files:
            print(f"WARNING: no CSV in {ep_dir}", file=sys.stderr)
            continue
        orig_path = csv_files[0]
        original_rows = read_csv(orig_path)
        counts = Counter(total=len(original_rows))

        final_rows: list[dict[str, str]] = []
        for orig in original_rows:
            k = key(orig)
            r1 = a1.get(k)
            r2 = a2.get(k)
            if r1 is None:
                issues.append({"episode": k[0], "segment_id": k[1], "issue": "missing from annotator1 export"})
            if r2 is None:
                issues.append({"episode": k[0], "segment_id": k[1], "issue": "missing from annotator2 export"})

            # Never trust the exports for the original columns.
            for col in UNCHANGED_COLUMNS:
                v1 = (r1 or {}).get(col, orig.get(col, ""))
                v2 = (r2 or {}).get(col, orig.get(col, ""))
                if v1 != orig.get(col, ""):
                    issues.append({"episode": k[0], "segment_id": k[1], "issue": f"annotator1 changed original column {col}"})
                if v2 != orig.get(col, ""):
                    issues.append({"episode": k[0], "segment_id": k[1], "issue": f"annotator2 changed original column {col}"})

            l1 = norm_label((r1 or {}).get("human_label_1") or (r1 or {}).get("human_label"))
            l2 = norm_label((r2 or {}).get("human_label_2") or (r2 or {}).get("human_label"))
            if l1 and l1 not in LABELS:
                issues.append({"episode": k[0], "segment_id": k[1], "issue": f"invalid label_1: {l1}"})
            if l2 and l2 not in LABELS:
                issues.append({"episode": k[0], "segment_id": k[1], "issue": f"invalid label_2: {l2}"})

            g1 = norm_genre((r1 or {}).get("genre"))
            g2 = norm_genre((r2 or {}).get("genre"))
            if g1 and g1 not in GENRES:
                issues.append({"episode": k[0], "segment_id": k[1], "issue": f"invalid genre_1: {g1}"})
            if g2 and g2 not in GENRES:
                issues.append({"episode": k[0], "segment_id": k[1], "issue": f"invalid genre_2: {g2}"})

            t1 = (r1 or {}).get("human_transcript") or orig.get("transcript", "")
            t2 = (r2 or {}).get("human_transcript") or orig.get("transcript", "")
            if not t1.strip():
                t1 = orig.get("transcript", "")
                issues.append({"episode": k[0], "segment_id": k[1], "issue": "empty transcript_1; used original"})
            if not t2.strip():
                t2 = orig.get("transcript", "")
                issues.append({"episode": k[0], "segment_id": k[1], "issue": "empty transcript_2; used original"})

            transcript, transcript_source = choose_transcript(orig.get("transcript", ""), t1, t2, args.primary)
            genre, genre_source = choose_genre(g1, g2, args.primary)
            reviewed = is_true((r1 or {}).get("reviewed")) and is_true((r2 or {}).get("reviewed"))

            notes = []
            n1 = ((r1 or {}).get("human_notes") or "").strip()
            n2 = ((r2 or {}).get("human_notes") or "").strip()
            if n1:
                notes.append(f"A1: {n1}")
            if n2:
                notes.append(f"A2: {n2}")

            final_row = {
                **{col: orig.get(col, "") for col in ORIGINAL_COLUMNS},
                "human_label_1": l1,
                "human_label_2": l2,
                "human_transcript": transcript,
                "genre": genre,
                "reviewed": "TRUE" if reviewed else "FALSE",
                "human_notes": " | ".join(notes),
            }
            if args.add_human_label:
                final_row["human_label"] = l1
            final_rows.append(final_row)

            if l1:
                counts["a1_labeled"] += 1
            if l2:
                counts["a2_labeled"] += 1
            if l1 and l2:
                counts["both_labeled"] += 1
            if reviewed:
                counts["both_reviewed"] += 1
            if genre:
                counts["genre_set"] += 1

            if l1 and l2 and l1 != l2:
                label_disagreements.append({
                    "episode": k[0], "segment_id": k[1],
                    "human_label_1": l1, "human_label_2": l2,
                })
            if t1 != t2:
                transcript_conflicts.append({
                    "episode": k[0], "segment_id": k[1],
                    "original": orig.get("transcript", ""),
                    "human_transcript_1": t1, "human_transcript_2": t2,
                    "chosen": transcript_source,
                })
            if g1 and g2 and g1 != g2 and k[0] not in genre_conflict_episodes:
                genre_conflict_episodes.add(k[0])
                genre_conflicts.append({
                    "episode": k[0], "segment_id": "ALL",
                    "genre_1": g1, "genre_2": g2, "chosen": genre_source,
                })

            problems = []
            if not l1:
                problems.append("missing label_1")
            if not l2:
                problems.append("missing label_2")
            if not reviewed:
                problems.append("not reviewed by both")
            if not genre:
                problems.append("genre not set")
            if problems:
                incomplete.append({
                    "episode": k[0], "segment_id": k[1],
                    "human_label_1": l1, "human_label_2": l2,
                    "genre": genre,
                    "reviewed_1": (r1 or {}).get("reviewed", ""),
                    "reviewed_2": (r2 or {}).get("reviewed", ""),
                    "issues": "; ".join(problems),
                })

        out_path = out_dir / orig_path.name
        columns = FINAL_COLUMNS + (["human_label"] if args.add_human_label else [])
        write_csv(out_path, columns, final_rows)
        totals.update(counts)
        per_episode.append((ep_dir.name, counts))
        print(f"  wrote {out_path.name}: {len(final_rows)} rows")

    out_dir.mkdir(parents=True, exist_ok=True)
    total = totals["total"] or 1

    report.append("Phase 1 merge report")
    report.append("====================")
    report.append(f"Annotator 1: {a1_path}")
    report.append(f"Annotator 2: {a2_path}")
    report.append(f"Primary for transcripts/genre: annotator {args.primary}")
    if args.add_human_label:
        report.append("Also writing human_label = human_label_1 (Phase 2 compatibility)")
    report.append("")
    report.append("Per episode:")
    for name, c in per_episode:
        report.append(
            f"  {name}\n"
            f"    clips {c['total']} | A1 labels {c['a1_labeled']} | A2 labels {c['a2_labeled']} | "
            f"both {c['both_labeled']} | reviewed by both {c['both_reviewed']} | genre set {c['genre_set']}"
        )
    report.append("")
    report.append("Overall:")
    report.append(f"  clips: {totals['total']}")
    report.append(f"  A1 labels: {totals['a1_labeled']} ({100*totals['a1_labeled']/total:.1f}%)")
    report.append(f"  A2 labels: {totals['a2_labeled']} ({100*totals['a2_labeled']/total:.1f}%)")
    report.append(f"  both labels: {totals['both_labeled']} ({100*totals['both_labeled']/total:.1f}%)")
    report.append(f"  reviewed by both: {totals['both_reviewed']} ({100*totals['both_reviewed']/total:.1f}%)")
    report.append(f"  label disagreements: {len(label_disagreements)}")
    report.append(f"  transcript differences: {len(transcript_conflicts)}")
    report.append(f"  genre conflicts: {len(genre_conflicts)}")
    report.append(f"  incomplete rows: {len(incomplete)}")
    report.append(f"  validation issues: {len(issues)}")
    report.append("")
    report.append("Files written:")
    for name, _ in per_episode:
        report.append(f"  {name}.csv")

    (out_dir / "merge_report.txt").write_text("\n".join(report) + "\n", encoding="utf-8")

    if label_disagreements:
        write_csv(out_dir / "label_disagreements.csv",
                  ["episode", "segment_id", "human_label_1", "human_label_2"],
                  label_disagreements)
    if transcript_conflicts:
        write_csv(out_dir / "transcript_conflicts.csv",
                  ["episode", "segment_id", "original", "human_transcript_1",
                   "human_transcript_2", "chosen"],
                  transcript_conflicts)
    if genre_conflicts:
        write_csv(out_dir / "genre_conflicts.csv",
                  ["episode", "segment_id", "genre_1", "genre_2", "chosen"],
                  genre_conflicts)
    if incomplete:
        write_csv(out_dir / "missing_or_incomplete.csv",
                  ["episode", "segment_id", "human_label_1", "human_label_2",
                   "genre", "reviewed_1", "reviewed_2", "issues"],
                  incomplete)
    if issues:
        write_csv(out_dir / "validation_issues.csv",
                  ["episode", "segment_id", "issue"],
                  issues)

    print("\n" + "\n".join(report[-12:]))
    print(f"\nReports written to {out_dir}")

    if args.strict and (len(incomplete) or len(issues)):
        print("\nSTRICT MODE: incomplete rows or validation issues found.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
