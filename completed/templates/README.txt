These are BLANK final-format templates, one per assigned episode.

They show the exact column order the merge produces:

  episode,segment_id,speaker,start_s,end_s,duration_s,audio_file,source_audio,
  transcript,audio_features,llm_label,llm_confidence,llm_rationale,annotated_with,
  human_label_1,human_label_2,human_transcript,genre,reviewed,human_notes

They are NOT the submission and should not be edited by hand. Use the studio
(annotate.html) so each student's labels stay independent, then run merge.bat.

To regenerate them: python tools/make_templates.py
