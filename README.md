# Annotation Studio

A local-first workbench for **human emotion annotation, Urdu transcript correction, and two-annotator reconciliation**. Built to replace a repetitive spreadsheet-and-media-player workflow with a focused browser-based tool.

![No build step](https://github.com/hamzza07x/annotation-studio/blob/main/SS/Screenshot%202026-11-27%20192446.png)
![Vanilla JavaScript](https://github.com/hamzza07x/annotation-studio/blob/main/SS/Screenshot%202026-11-27%20192502.png)
![Python 3](https://github.com/hamzza07x/annotation-studio/blob/main/SS/Screenshot%202026-11-27%20192517.png)
![Local first](https://github.com/hamzza07x/annotation-studio/blob/main/SS/Screenshot%202026-11-27%20192530.png)

> **Important:** The public demo uses synthetic audio and sample data. It does not include the original podcast recordings, course CSVs, transcripts, or annotator submissions.

---

## Table of contents

- [Why this project exists](#why-this-project-exists)
- [Features](#features)
- [Quick start](#quick-start)
- [Using your own dataset](#using-your-own-dataset)
- [Workflow and architecture](#workflow-and-architecture)
- [Data format](#data-format)
- [Merging annotators](#merging-two-annotators)
- [First-run observations](#first-run-observations)
- [Design decisions](#design-decisions)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Privacy and academic integrity](#privacy-and-academic-integrity)
- [Credits](#credits)
- [License](#license)

---

## Why this project exists

The original Phase 1 group project involved **591 Urdu podcast clips** across four episodes. Two annotators independently labeled every clip, reviewed the audio, and corrected transcripts.

The manual workflow involved repeatedly switching between:

1. A CSV file to find the clip and its metadata.
2. A separate media player to listen to the audio.
3. A spreadsheet cell to select an emotion.
4. A transcript field to correct the speech-to-text output.
5. Separate exports that later had to be reconciled.

The problem was not simply the number of clips. It was the workflow friction: locating files, keeping track of progress, replaying audio, preserving independent judgments, and merging two annotation files without damaging source data.

The Annotation Studio was created to make that process more consistent.

**Core principle: automate the workflow, not the human judgment.** The application records human decisions. It does not generate emotion labels or automatically copy a model prediction into a human annotation field.

## Features

### Audio playback and navigation

- Browser-based audio player.
- Keyboard shortcuts:
  - `Space` — play or pause.
  - `R` — replay the previous five seconds.
  - `J` / `K` — move to the previous or next clip.
- Playback speed, seeking, and volume controls.
- Option to play the next clip automatically.
- Listening-time tracking based on audio playback rather than button clicks.
- Per-clip playback and review progress.

### Human emotion annotation

- Twelve emotion labels with English and Urdu glosses:
  `sad`, `happy`, `disgust`, `surprise`, `fear`, `anger`, `contempt`, `sarcastic`, `neutral`, `excited`, `sympathetic`, and `hopeful`.
- Keyboard shortcuts for label selection.
- Optional notes for unclear audio, mixed speakers, code-switching, or unusual delivery.
- One genre selection per podcast file, using the project's genre categories.
- The pre-existing model label remains hidden until the annotator has saved a human label. This reduces the risk of model anchoring.

### Urdu transcript correction

- Original transcript and human correction are displayed separately.
- The original transcript is preserved; corrections are stored in `human_transcript`.
- RTL text editing with a Nastaliq-first font stack.
- Character count and a live difference indicator.
- A warning for Latin-script English words where the annotation rules require Urdu script.

### Progress and data safety

- Dashboard for labeled, reviewed, edited, and listened clips.
- Searchable and filterable clip list.
- Separate local state for Annotator 1 and Annotator 2.
- Confirmation before switching annotators.
- Autosave in browser `localStorage`.
- JSON backup and restore.
- CSV export with the original source columns preserved.

### Merge and quality checks

- Combines two independent annotator exports.
- Keeps the two human emotion labels in separate columns.
- Copies original metadata and model columns from the source CSVs rather than trusting edited exports.
- Checks labels, genres, missing rows, incomplete reviews, empty transcripts, and changes to protected source columns.
- Produces separate reports for label disagreements, transcript conflicts, genre conflicts, missing data, and validation issues.
- Supports strict validation and configurable primary-annotator selection.

---

## Quick start

No package manager, framework installation, or build step is required.

### Option 1: Open the HTML file

1. Download or clone the repository.
2. Open `annotate.html` in a modern browser such as Chrome or Edge.
3. Select an annotator and explore the synthetic demo.

The demo contains **8 clips across 2 episodes**. Its audio consists of generated tones, not spoken podcast recordings.

### Option 2: Run a local server

If the browser does not play audio when the page is opened directly, run a local server from the repository root:

```bash
python -m http.server 8765
```

Then visit:

```text
http://localhost:8765/annotate.html
```

Keep the terminal open while using the app. Press `Ctrl+C` to stop the server.

**Storage note:** `file://` and `http://localhost:8765` are different browser origins. Browser storage saved under one origin will not appear under the other. Choose one method and keep using it for a given annotation session.

---

## Using your own dataset

The data-building scripts expect the project’s CSV and audio folder layout. Adapt the paths and column names if your dataset uses a different structure.

### Expected input layout

```text
your-project/
├── audio/
│   └── <episode-folder>/
│       └── audio_segments/
│           ├── 0001_SPEAKER_00.mp3
│           └── ...
├── csv/
│   └── Podcast CSV Files/
│       └── <episode-folder>/
│           └── <episode-folder>.csv
├── annotate.html
├── app.js
├── styles.css
├── data.js
└── tools/
    ├── build_data.py
    ├── merge.py
    └── make_templates.py
```

### 1. Add the CSV files and audio

Each CSV should contain one row per clip. The `audio_file` value should be relative to that episode's audio folder, for example:

```text
audio_segments/0001_SPEAKER_00.mp3
```

### 2. Configure episode folders

The scripts default to episode-folder prefixes `0205_`, `0206_`, `0207_`, and `0208_`. You can override them with `ANNOTATION_PREFIXES`.

**PowerShell:**

```powershell
$env:ANNOTATION_PREFIXES = "0101_,0102_"
```

**Windows Command Prompt:**

```bat
set ANNOTATION_PREFIXES=0101_,0102_
```

**macOS / Linux:**

```bash
export ANNOTATION_PREFIXES="0101_,0102_"
```

### 3. Build the browser data file

Run this command from the repository root:

```bash
python tools/build_data.py
```

The script packages CSV rows and browser-relative audio paths into `data.js`. It does not create human labels, transcripts, or genres.

### 4. Annotate independently

1. Open `annotate.html`.
2. Select the correct annotator profile.
3. Set the genre for the podcast file.
4. Listen to each clip and select a human emotion label.
5. Review and correct the transcript where necessary.
6. Export a CSV and a JSON backup regularly.

Keep the two annotators' exports separate. The merge workflow expects files such as:

```text
annotator1/phase1_annotator1.csv
annotator2/phase1_annotator2.csv
```

Browser storage is not a substitute for a backup. Export JSON backups after each work session.

### 5. Merge the annotations

After both annotators have exported their files, run:

```bash
python tools/merge.py
```

The final CSVs and quality-assurance reports are written to the configured output directory, normally `submission/`.

---

## Workflow and architecture

```text
Original CSV files + audio
          |
          v
  tools/build_data.py
          |
          v
       data.js
          |
          v
 annotate.html + app.js
          |
          +---- Browser localStorage
          |       (separate annotator state)
          |
          v
   Two independent CSV exports
          |
          v
    tools/merge.py
          |
          +---- Final merged CSV
          +---- Label disagreement report
          +---- Transcript conflict report
          +---- Genre conflict report
          +---- Missing/incomplete report
          +---- Validation report
```

There is no application server or database. The frontend loads the static `data.js` file. Annotation state is stored locally in the browser, with separate keys for each annotator. CSV and JSON exports are the durable files that should be backed up.

### Why hide the model label until a human decision is saved?

Showing a model prediction before annotation can influence the human decision. This is known as model anchoring. The application therefore keeps the model panel locked until the annotator has committed a human label.

After that, the annotator can inspect the pre-existing model label, confidence, rationale, and available acoustic summary. The model value is not copied automatically into the human annotation columns.

### Why does the merge use the original CSVs?

Exports can be edited, truncated, or generated by different versions of the application. The merge process treats them as annotation inputs, not as the source of truth for original metadata.

Original fields such as transcript, model output, timing, and audio paths are taken from the source CSVs. Unexpected changes to protected source columns are reported rather than silently accepted.

---

## Data format

### Input CSV columns

| Column | Purpose |
|---|---|
| `episode` | Episode or source-file identifier |
| `segment_id` | Clip identifier, unique within the episode |
| `speaker` | Diarization speaker label |
| `start_s` | Clip start time in seconds |
| `end_s` | Clip end time in seconds |
| `duration_s` | Clip duration in seconds |
| `audio_file` | Audio filename relative to the episode audio folder |
| `source_audio` | Reference to the original long-form audio |
| `transcript` | Original speech-to-text transcript |
| `audio_features` | Optional acoustic summary |
| `llm_label` | Pre-existing model emotion label |
| `llm_confidence` | Model confidence value, represented on a 0–1 scale |
| `llm_rationale` | Optional model rationale |
| `annotated_with` | Model or annotation-pipeline identifier |

The data-building script adds `audio_rel`, a browser-relative path used by the frontend. It is generated for the app and is not an original source CSV field.

### Human annotation columns

| Column | Purpose |
|---|---|
| `human_label_1` | Annotator 1's emotion label |
| `human_label_2` | Annotator 2's emotion label |
| `human_transcript` | Corrected transcript, or original transcript when unchanged |
| `genre` | Genre selected for the podcast file |
| `reviewed` | Indicates whether both annotators marked the clip reviewed |
| `human_notes` | Optional annotation notes |

The merged output preserves the original metadata and adds the human annotation fields. The original empty `human_label` field in the provided data is replaced by the two separate annotator-label columns.

---

## Merging two annotators

Place the two exports in the expected locations:

```text
annotator1/phase1_annotator1.csv
annotator2/phase1_annotator2.csv
```

Run:

```bash
python tools/merge.py
```

### Merge rules

| Field | Merge behavior |
|---|---|
| `human_label_1` | Preserves Annotator 1's label |
| `human_label_2` | Preserves Annotator 2's label |
| `human_transcript` | Uses the primary annotator's correction when it differs from the original; otherwise uses the other correction if present; otherwise retains the original |
| `genre` | Uses the primary annotator's genre when set; reports conflicting selections |
| `reviewed` | True only when both annotators marked the clip reviewed |
| `human_notes` | Combines notes with annotator identifiers |

### Useful command-line options

```bash
python tools/merge.py --primary 2
python tools/merge.py --strict
python tools/merge.py --add-human-label
python tools/merge.py --a1 path/to/a1.csv --a2 path/to/a2.csv --out path/to/output/
```

- `--primary 2` makes Annotator 2 the preferred source for transcript and genre decisions when needed.
- `--strict` makes the merge fail when required data is incomplete.
- `--add-human-label` adds a compatibility `human_label` column based on Annotator 1's label.
- `--a1`, `--a2`, and `--out` allow explicit input and output paths.

### Quality-assurance reports

| Report | Contents |
|---|---|
| `merge_report.txt` | Overall and per-episode counts |
| `label_disagreements.csv` | Clips where the two emotion labels differ |
| `transcript_conflicts.csv` | Clips where the two transcript corrections differ |
| `genre_conflicts.csv` | Files where genre selections differ |
| `missing_or_incomplete.csv` | Clips missing required labels, reviews, or genre information |
| `validation_issues.csv` | Invalid labels, altered protected source fields, and empty transcripts |

Disagreements are not automatically errors. They identify cases that may need clearer guidelines, adjudication, or further analysis.

---

## First-run observations

The following figures describe one course-project annotation run. They are **not a general benchmark** of Urdu emotion recognition or of the model.

### Dataset and workflow

| Measure | Result |
|---|---:|
| Clips | 591 |
| Episodes | 4 |
| Total audio duration | 3 h 43 m |
| Speakers | 9 |
| Average clip duration | 22.7 seconds |
| Clips labeled by both annotators | 591 / 591 |
| Clips reviewed by both annotators | 591 / 591 |
| Exact human label agreement | 85 / 591 (14.4%) |
| Human label disagreements | 506 |
| Transcript conflicts | 80 |
| Genre conflicts | 0 |
| Validation issues after merge | 0 |

### Selected label distribution

| Label | Annotator 1 | Annotator 2 | Supplied model labels |
|---|---:|---:|---:|
| `neutral` | 329 (55.7%) | 38 (6.4%) | 548 (92.7%) |
| `hopeful` | 40 (6.8%) | 116 (19.6%) | 0 |
| `excited` | 56 (9.5%) | 90 (15.2%) | 0 |
| `surprise` | 66 (11.2%) | 89 (15.1%) | 2 (0.3%) |
| `sad` | 2 (0.3%) | 66 (11.2%) | 6 (1.0%) |
| `happy` | 23 (3.9%) | 39 (6.6%) | 7 (1.2%) |
| `anger` | 2 (0.3%) | 22 (3.7%) | 23 (3.9%) |
| Other labels | 73 (12.3%) | 131 (22.2%) | 5 (0.8%) |

The model column reflects labels already present in the supplied CSVs. Model labels such as `happiness` and `sadness` are grouped with `happy` and `sad` for readability. The supplied model labels had a mean confidence of **85.7%**.

### Lessons from the run

1. **Measure agreement before scaling.** A small pilot could have revealed the difference in how annotators used `neutral` before the full dataset was labeled.
2. **Confidence is not calibration.** The supplied model labels had 85.7% mean confidence, while 92.7% of its clips were assigned the `neutral` class. These figures alone do not establish model accuracy.
3. **Two annotators are not ground truth.** An exact agreement rate of 14.4% indicates that label definitions, annotation guidelines, or the task itself need closer examination. A third-party adjudication step may be appropriate.
4. **Defaults shape datasets.** One annotator selected `neutral` for 55.7% of clips, while the other selected it for 6.4%. Annotation interfaces and written guidelines can influence the resulting label distribution.
5. **Automate repetitive work, not subjective decisions.** The tool reduces navigation and merge overhead while leaving emotion judgments and transcript corrections to the annotators.

These observations should be interpreted in the context of this particular dataset, annotation guideline, and pair of annotators. They should not be treated as proof that one annotator or the model is correct.

---

## Design decisions

- **Vanilla JavaScript:** avoids a build pipeline and keeps the tool easy to run on a standard university computer.
- **Blind model-label reveal:** helps reduce anchoring before the human decision is recorded.
- **Separate annotator state:** preserves independent judgments rather than combining them prematurely.
- **Local storage with explicit exports:** avoids a backend for a small workflow, while making manual backups important.
- **Protected source columns:** prevents the merge process from silently replacing original dataset metadata.
- **Playback-time tracking:** records actual listening activity rather than treating a click as proof that a clip was reviewed.
- **Urdu-first transcript editing:** supports right-to-left text entry and the project's Urdu-script correction convention.

---

## Limitations

- The application is local-first and is not a multi-user web service.
- Browser storage is tied to the browser profile and origin. Clearing browser data can remove unexported progress.
- Episode prefixes are configured through an environment variable or script settings; there is no in-app configuration screen.
- Genre is selected per podcast file rather than per individual clip.
- There is no waveform display or forced alignment.
- The merge utility is tailored to the expected CSV structure and column names.
- The merge reports disagreements but does not provide a third-reviewer adjudication interface.
- Demo audio is synthetic and does not represent real speech.
- Accessibility has not undergone a formal WCAG audit.

---

## Roadmap

- [ ] Add a configuration file for episodes, labels, genres, and column mappings.
- [ ] Calculate inter-annotator agreement, such as Cohen's kappa or Krippendorff's alpha.
- [ ] Add a third-reviewer adjudication workflow.
- [ ] Add waveform visualization and segment zoom.
- [ ] Evaluate IndexedDB or SQLite for larger datasets.
- [ ] Add exports for Label Studio and Hugging Face dataset formats.
- [ ] Add support for additional right-to-left languages.

---

## Technology stack

| Area | Technology |
|---|---|
| Frontend | HTML, CSS, vanilla JavaScript |
| Audio playback | Browser-native HTML audio |
| Browser persistence | `localStorage` |
| Data preparation | Python 3 standard library |
| CSV reconciliation | Python 3 standard library |
| Demo audio | Generated synthetic tones |
| External dependencies | None required |

The Python utilities use standard-library modules such as `csv`, `json`, `pathlib`, and `argparse`. There is no npm installation or pip dependency for the described workflow.

---

## Repository structure

```text
.
├── annotate.html
├── app.js
├── styles.css
├── data.js
├── demo/
│   └── audio/
├── tools/
│   ├── build_data.py
│   ├── merge.py
│   └── make_templates.py
├── docs/
│   ├── workspace.jpeg
│   └── start-screen.jpeg
├── .gitignore
├── LICENSE
└── README.md
```

The public repository should contain the synthetic demo and application code, not the original course dataset or private annotation outputs.

---

## Privacy and academic integrity

- The application is designed to run locally and does not require an application backend.
- It does not include analytics, user accounts, or telemetry.
- It does not call an AI model or generate human labels.
- Pre-existing model output is only revealed after a human label has been saved.
- Audio and annotation state are handled locally by the browser and the user's files.

If using the tool for assessed work, follow the course or institution's academic-integrity policy. The original Phase 1 workflow required human-only annotation, so the tool was deliberately designed not to generate labels.

Before publishing any dataset or annotation output, check the copyright, consent, and privacy status of the source recordings and speakers. Do not publish confidential course material or classmates' annotation data without permission.

---

## Credits

Created for a university group project on Urdu podcast emotion annotation. Thanks to the second annotator for independently reviewing the same set of clips.

The Urdu font stack uses locally installed system fonts where available. No font files are bundled. The demo audio consists of generated tones.

---

## License

This project is distributed under the MIT License. See the [`LICENSE`](LICENSE) file.

If this repository is derived from group work or contains contributions from others, confirm the appropriate copyright holders and attribution before publishing.
