# Phase 1 — one-page checklist

Print this or keep it open while annotating. Work through one file at a time.

## Before you start

- [ ] I know which column is mine: Hamza = `human_label_1`, Talha = `human_label_2`.
- [ ] I have headphones and a quiet place.
- [ ] I have not looked at my partner's labels for these clips.
- [ ] I will export a JSON backup after every session.

## For every clip

- [ ] Listen to the whole clip first. Replay if needed.
- [ ] Choose exactly one emotion **before** revealing Qwen.
- [ ] Compare the transcript with the audio.
- [ ] Fix wrong, missing, or repeated Urdu words in the right-hand box.
- [ ] If the transcript is correct, leave it identical.
- [ ] Write pure English words in Urdu script (e.g. **Choice** → **چوائس**).
- [ ] Add a note if the speaker is mixed, audio is unclear, or something is unusual.
- [ ] Mark reviewed & go to the next clip.

## For every file

- [ ] Set the genre once (it applies to every row in the file).
- [ ] Label every clip.
- [ ] Review every clip.
- [ ] Export the CSV and JSON backup.
- [ ] Move the exports into `completed/annotator1/` or `completed/annotator2/`.

## 12 emotions

| Label | Use it when… |
|---|---|
| `sad` | sorrow, grief, disappointment |
| `happy` | glad, pleased, cheerful |
| `disgust` | revulsion, strong disapproval |
| `surprise` | unexpected reaction, shock |
| `fear` | worry, threat, anxiety |
| `anger` | irritation, outrage |
| `contempt` | looking down on a person or group |
| `sarcastic` | words say one thing, tone says the opposite |
| `neutral` | no clear emotion; not a safe default |
| `excited` | high energy, positive anticipation |
| `sympathetic` | caring, softer tone toward someone's suffering |
| `hopeful` | optimism about a future outcome |

## 14 genres

`Sports` · `Crime` · `Politics` · `Showbiz` · `Religious` · `Business` ·
`Music` · `Social Cultural issues` · `Health` · `Education` · `Fitness` ·
`Information Technology` · `Traveling` · `Food`

The brief says 13 but lists 14; use the values above.

## Common traps

- Qwen says `neutral` for almost everything. Judge by ear, not by Qwen.
- A 24-second clip can contain two emotions. Label the dominant one and note the mix.
- One diarization label can contain both the host and the guest.
- Names are often misspelled; Whisper sometimes repeats a phrase many times.
- Some acoustic summaries have impossible numbers (e.g. 380 dB). Ignore the number.
- Label how the speaker sounds, not whether you agree with the content.

## File checklist

### 0205 — Altaf Hussain / MQM (240 clips, 91 min)

- [ ] Genre set: ______________________
- [ ] Session 1 (clips 1–80)
- [ ] Session 2 (clips 81–160)
- [ ] Session 3 (clips 161–240)
- [ ] CSV exported
- [ ] JSON backup exported

### 0206 — Brain Drain (152 clips, 58 min)

- [ ] Genre set: ______________________
- [ ] Session 1 (clips 1–80)
- [ ] Session 2 (clips 81–152)
- [ ] CSV exported
- [ ] JSON backup exported

### 0207 — Big Business / Unilever (112 clips, 41 min)

- [ ] Genre set: ______________________
- [ ] Session 1 (clips 1–60)
- [ ] Session 2 (clips 61–112)
- [ ] CSV exported
- [ ] JSON backup exported

### 0208 — Ceasefire / Kashmir (87 clips, 33 min)

- [ ] Genre set: ______________________
- [ ] Session 1 (clips 1–87)
- [ ] CSV exported
- [ ] JSON backup exported

## Final submission

- [ ] Hamza's export is in `completed/annotator1/phase1_annotator1.csv`.
- [ ] Talha's export is in `completed/annotator2/phase1_annotator2.csv`.
- [ ] `python tools/merge.py` ran without errors.
- [ ] The four CSVs are in `completed/submission/` with their original names.
- [ ] `submission/merge_report.txt` shows the expected counts.
- [ ] `submission/missing_or_incomplete.csv` is empty (or every remaining row is explained).
- [ ] `submission/validation_issues.csv` is empty.
- [ ] I did not rename the CSV files.
