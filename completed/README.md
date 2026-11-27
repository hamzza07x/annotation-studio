# Phase 1 — Annotation Studio (files 205–208)

## Status: NOT COMPLETE

**0 / 591 clips have been annotated.** This folder is the manual annotation
workstation, not a finished submission. Muhammad Hamza and Muhammad Talha
must listen to the clips and fill in the labels and transcript corrections
themselves.

Phase 1 is explicitly **human work only**. The project brief says any use of
AI tools in Phase 1 is academic misconduct. The studio below does not generate
labels, transcripts, or genres. It only plays the provided audio and records
what you type.

---

## What is in this folder

```
completed/
├─ annotate.html          ← open this to annotate
├─ styles.css
├─ app.js                 ← player + form logic (no network, no AI)
├─ data.js                ← the 591 provided rows, packaged for the page
├─ README.md              ← this file
├─ CHECKLIST.md           ← one-page rules + pacing sheet
├─ STATUS.md              ← current completion status
├─ open_tool.bat          ← opens annotate.html in the default browser
├─ serve.bat              ← optional local web server
├─ merge.bat              ← runs the merge after both exports exist
├─ annotator1/            ← put Hamza's exported CSV + JSON here
├─ annotator2/            ← put Talha's exported CSV + JSON here
├─ submission/            ← final merged CSVs (written by merge.py)
├─ templates/             ← blank final-format CSVs (reference only)
└─ tools/
   ├─ build_data.py       ← rebuilds data.js from the provided CSVs
   ├─ make_templates.py   ← rebuilds templates/
   └─ merge.py            ← merges the two independent exports
```

The studio expects the project folder to keep this shape:

```
DLP project/
├─ audio/<episode>/audio_segments/*.mp3
├─ csv/Podcast CSV Files/<episode>/<episode>.csv
└─ completed/
```

If you move `completed/` away from `audio/` and `csv/`, the audio paths break.
The final CSVs do not contain audio, so only the annotation step needs them.

---

## Quick start

### Option A — double-click (simplest)

Open **`annotate.html`** in Chrome or Edge.

The page loads `data.js`, `styles.css`, and `app.js` from this folder, and the
audio from `../audio/...`. Modern Chrome/Edge allow local scripts and audio
from a `file://` page. If audio does not play, use Option B.

### Option B — local server (fallback)

Double-click **`serve.bat`**, or run this from the `DLP project` folder:

```bat
python -m http.server 8765
```

Then open:

```
http://localhost:8765/completed/annotate.html
```

Keep the server window open while annotating. Press `Ctrl+C` to stop it.

---

## Workflow — each student separately

1. Open the studio and click your name:
   - **Muhammad Hamza** → `human_label_1`
   - **Muhammad Talha** → `human_label_2`
2. Choose the **genre** for the file (one genre for all clips in that file).
3. For each clip:
   - Press play. Listen first. Replay as often as needed.
   - Choose **exactly one** of the 12 emotions.
   - Only then reveal Qwen's label, if you want to compare.
   - Compare the transcript with the audio and fix wrong, missing, or repeated
     Urdu words. If it is correct, leave it identical.
   - Add a note if the speaker is mixed, the audio is unclear, or anything is
     unusual.
   - Click **Mark reviewed & next** (or `Ctrl+Enter`). The next clip starts
     playing automatically; uncheck **Auto-play the next clip** in the player
     if you would rather press play yourself.
4. Export after every session:
   - **Export CSV** → `phase1_annotator1.csv` or `phase1_annotator2.csv`
   - **Backup JSON** → `phase1_annotatorN_backup.json`
   - Move both files into `completed/annotator1/` or `completed/annotator2/`.
5. The other student repeats the whole process **independently**. Do not
   compare labels while annotating; disagreement is expected and useful.

### Do not

- Do not use AI to label, translate, transliterate, or correct the transcripts.
- Do not copy Qwen's label. It labels about 93% of the sample `neutral`.
- Do not edit the original `transcript` column. Your correction goes in
  `human_transcript`.
- Do not open the same annotator in two browser tabs at once.

---

## After both students finish

Put the exports here:

```
completed/annotator1/phase1_annotator1.csv
completed/annotator2/phase1_annotator2.csv
```

Then double-click **`merge.bat`**, or run:

```bat
python tools\merge.py
```

The four final CSVs are written to `completed/submission/` with the **original
file names**. Do not rename them.

### What the merge does

| Column | Rule |
|---|---|
| `human_label_1` | Hamza's label |
| `human_label_2` | Talha's label |
| `human_transcript` | Primary annotator's correction if it differs from the original; otherwise the other annotator's correction; otherwise the original |
| `genre` | Primary annotator's genre if set; conflicts are reported |
| `reviewed` | `TRUE` only when **both** students marked the clip reviewed |
| `human_notes` | Both notes combined as `A1: … | A2: …` |

`--primary` chooses whose transcript/genre wins when both edited (default `1`):

```bat
python tools\merge.py --primary 2
```

`--add-human-label` also writes a single `human_label` column equal to
`human_label_1`, in case a later Phase 2 loader expects that name:

```bat
python tools\merge.py --add-human-label
```

The merge writes these reports next to the final CSVs:

- `merge_report.txt` — counts per episode and overall
- `label_disagreements.csv` — where the two labels differ (useful for Phase 2)
- `transcript_conflicts.csv` — where the two corrections differ
- `genre_conflicts.csv` — one row per file where the genre differs
- `missing_or_incomplete.csv` — the work still left
- `validation_issues.csv` — invalid labels, changed original columns, etc.

The original `transcript`, `llm_label`, `llm_confidence`, `llm_rationale`,
`audio_features`, and timing columns are copied from the provided CSVs, never
from the exports, so they stay unchanged.

---

## Final submission columns

The four CSVs in `submission/` have this header:

```
episode,segment_id,speaker,start_s,end_s,duration_s,audio_file,source_audio,
transcript,audio_features,llm_label,llm_confidence,llm_rationale,annotated_with,
human_label_1,human_label_2,human_transcript,genre,reviewed,human_notes
```

The empty `human_label` column from the provided CSV is replaced by the two
student columns, as requested. The original `transcript` and `llm_*` columns
are untouched.

---

## Annotation rules (summary)

### 12 emotions

`sad`, `happy`, `disgust`, `surprise`, `fear`, `anger`, `contempt`,
`sarcastic`, `neutral`, `excited`, `sympathetic`, `hopeful`.

- **Sarcastic**: words say one thing, tone says the opposite.
- **Excited**: high energy with positive anticipation.
- **Sympathetic**: caring, softer tone toward someone else's suffering.
- **Hopeful**: optimism about a future outcome.
- **Contempt**: looking down on a person or group.
- **Disgust**: revulsion or strong disapproval in the voice.
- **Neutral**: only when you hear no clear emotion. Not a safe default.

### 14 genres listed in the brief

`Sports`, `Crime`, `Politics`, `Showbiz`, `Religious`, `Business`, `Music`,
`Social Cultural issues`, `Health`, `Education`, `Fitness`,
`Information Technology`, `Traveling`, `Food`.

The brief says "13 genres" but lists 14; the dropdown includes all 14 listed
values.

### Transcript rules

- Keep the Urdu script and the speaker's own words. Do not rephrase, summarise,
  or improve the language.
- Fix wrong, missing, or repeated Urdu words.
- If a pure English word appears, write it in Urdu script. Example:
  **Choice** → **چوائس**.
- If the transcript is correct, leave it identical to the original.
- Names are often misspelled and Whisper sometimes loops. Fix what you hear.

### Known data issues

- Heavy class imbalance: Qwen labels most clips `neutral`.
- Clips are ~24 seconds, so one clip can contain more than one emotion.
  Label the dominant one and note the mix.
- A clip can contain both speakers under one diarization label. Note it.
- Some acoustic summaries have implausible values (e.g. ~380 dB dynamic
  range). Ignore the number; judge by ear.
- Some clips are very short (2–7 s) or very long (30 s).

---

## Time plan

The four assigned files are longer than the brief's "about 40 minutes" each:

| File | Clips | Audio |
|---|---:|---:|
| 0205 — Altaf Hussain / MQM | 240 | 91.1 min |
| 0206 — Brain Drain | 152 | 58.5 min |
| 0207 — Big Business / Unilever | 112 | 41.1 min |
| 0208 — Ceasefire / Kashmir | 87 | 32.7 min |
| **Total** | **591** | **223.4 min (3 h 43 m)** |

Each student must annotate all 591 clips, so that is **3 h 43 m of audio per
student** before replays and transcript corrections. A realistic pace with
replays is 1.5–2× the audio length, so plan roughly **6–8 hours per student**,
split over several sessions. Start early.

Suggested order: 0208 (shortest) → 0207 → 0206 → 0205 (longest), or whatever
keeps you fresh. Set the genre once per file.

---

## Backups

Progress is saved in **this browser's localStorage**, not in a file. It is
lost if you clear browser data, use a different browser/profile, or open the
tool from a different origin (`file://` vs `http://localhost`).

- Click **Backup JSON** after every session and keep the file.
- To restore, click **Import backup** and choose the JSON file.
- The JSON backup includes the full state (labels, corrected transcripts,
  notes, listening times) plus an audit summary.

If the browser warns that storage is full, export a backup immediately.

---

## Troubleshooting

**Audio does not play.**
- Check that `D:\p230577\DLP project\audio\...` exists.
- Keep `completed/` next to `audio/` and `csv/`.
- Try Option B (local server).
- Check the volume and the browser's autoplay settings; press play manually.

**The page says `data.js is missing or invalid`.**
- Run `python tools\build_data.py` from the `completed/` folder.

**I chose the wrong annotator.**
- Click the name badge in the top bar and choose the correct person. Each
  annotator has a separate saved state.

**I lost my progress.**
- Import the most recent `phase1_annotatorN_backup.json`.
- Check that you are opening the same origin as before (`file://` vs
  `http://localhost:8765`).

**The final CSV is missing labels.**
- Open `submission/missing_or_incomplete.csv` to see what is left.
- Re-export after finishing and run `merge.bat` again.

**The merge says an export is missing.**
- Put `phase1_annotator1.csv` in `completed/annotator1/` and
  `phase1_annotator2.csv` in `completed/annotator2/`, or pass explicit paths:

```bat
python tools\merge.py --a1 "C:\path\to\phase1_annotator1.csv" --a2 "C:\path\to\phase1_annotator2.csv"
```

---

## What was done for you, and what was not

Done:
- Extracted the four assigned CSV files and their 591 audio clips.
- Packaged the rows into `data.js`.
- Built the local player/form, with listening-time tracking, transcript
  correction, Latin-script warning, genre selector, and JSON backup.
- Built the merge tool and blank final-format templates.
- Verified the player, transcript editing, label persistence, export, and
  merge on the provided data.

Not done:
- **The annotations themselves.** Every `human_label_1`, `human_label_2`,
  `human_transcript`, `genre`, and `reviewed` value must be entered by Hamza
  and Talha after listening. That is the Phase 1 task, and it is the part the
  project requires to be human.
