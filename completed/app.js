/* Phase 1 Annotation Studio — local player + human annotation form.
   No network calls, no AI, no external libraries. */
(() => {
  'use strict';

  const DATA = window.DLP_DATA;
  if (!DATA || !Array.isArray(DATA.episodes)) {
    document.body.innerHTML = '<p style="padding:24px;font-family:sans-serif">data.js is missing or invalid. Run <code>python tools/build_data.py</code> first.</p>';
    return;
  }

  const EMOTIONS = [
    { id: 'sad',        en: 'Sad',        ur: 'اداس',      key: '1' },
    { id: 'happy',      en: 'Happy',      ur: 'خوش',       key: '2' },
    { id: 'disgust',    en: 'Disgust',    ur: 'نفرت',      key: '3' },
    { id: 'surprise',   en: 'Surprise',   ur: 'حیرت',      key: '4' },
    { id: 'fear',       en: 'Fear',       ur: 'خوف',       key: '5' },
    { id: 'anger',      en: 'Anger',      ur: 'غصہ',       key: '6' },
    { id: 'contempt',   en: 'Contempt',   ur: 'تحقیر',     key: '7' },
    { id: 'sarcastic',  en: 'Sarcastic',  ur: 'طنزیہ',     key: '8' },
    { id: 'neutral',    en: 'Neutral',    ur: 'غیر جانبدار', key: '9' },
    { id: 'excited',    en: 'Excited',    ur: 'پرجوش',     key: '0' },
    { id: 'sympathetic',en: 'Sympathetic',ur: 'ہمدرد',     key: '-' },
    { id: 'hopeful',    en: 'Hopeful',    ur: 'امیدوار',   key: '=' }
  ];

  const GENRES = [
    'Sports', 'Crime', 'Politics', 'Showbiz', 'Religious', 'Business', 'Music',
    'Social Cultural issues', 'Health', 'Education', 'Fitness',
    'Information Technology', 'Traveling', 'Food'
  ];

  const STORAGE_PREFIX = 'dlp_phase1_v1_a';
  const LAST_ANNOTATOR_KEY = 'dlp_phase1_v1_last_annotator';

  const OUT_COLUMNS = [
    'episode', 'segment_id', 'speaker', 'start_s', 'end_s', 'duration_s',
    'audio_file', 'source_audio', 'transcript', 'audio_features',
    'llm_label', 'llm_confidence', 'llm_rationale', 'annotated_with',
    'human_label_1', 'human_label_2', 'human_transcript', 'genre',
    'reviewed', 'human_notes'
  ];

  const SHORT_NAMES = {
    '0205': 'Altaf Hussain',
    '0206': 'Brain Drain',
    '0207': 'Big Business',
    '0208': 'Ceasefire'
  };

  const EPISODES = DATA.episodes;
  const CLIPS = [];
  EPISODES.forEach((ep, ei) => {
    ep.rows.forEach((row, ri) => {
      CLIPS.push({ ep, ei, row, ri, index: CLIPS.length });
    });
  });

  const $ = (id) => document.getElementById(id);

  const el = {
    annotatorBadge: $('annotatorBadge'),
    annotatorBadgeText: $('annotatorBadgeText'),
    saveIndicator: $('saveIndicator'),
    btnRules: $('btnRules'),
    btnImport: $('btnImport'),
    fileImport: $('fileImport'),
    btnExportJson: $('btnExportJson'),
    btnExportCsv: $('btnExportCsv'),
    epTabs: $('epTabs'),
    clipTitle: $('clipTitle'),
    clipSub: $('clipSub'),
    clipChips: $('clipChips'),
    reviewChip: $('reviewChip'),
    audio: $('audio'),
    btnPlay: $('btnPlay'),
    seek: $('seek'),
    timeNow: $('timeNow'),
    timeTotal: $('timeTotal'),
    btnReplay: $('btnReplay'),
    speed: $('speed'),
    volume: $('volume'),
    autoNext: $('autoNext'),
    listenBar: $('listenBar'),
    listenText: $('listenText'),
    audioError: $('audioError'),
    audioErrorText: $('audioErrorText'),
    originalTranscript: $('originalTranscript'),
    transcriptEditor: $('transcriptEditor'),
    diffBadge: $('diffBadge'),
    charCount: $('charCount'),
    latinWarning: $('latinWarning'),
    btnResetTranscript: $('btnResetTranscript'),
    emotionGrid: $('emotionGrid'),
    btnClearLabel: $('btnClearLabel'),
    qwenPanel: $('qwenPanel'),
    notesEditor: $('notesEditor'),
    btnPrev: $('btnPrev'),
    btnReviewedNext: $('btnReviewedNext'),
    btnNext: $('btnNext'),
    progressBig: $('progressBig'),
    progressTotal: $('progressTotal'),
    progressLabeledText: $('progressLabeledText'),
    progressLabeledBar: $('progressLabeledBar'),
    progressReviewedText: $('progressReviewedText'),
    progressReviewedBar: $('progressReviewedBar'),
    progressEditedText: $('progressEditedText'),
    progressEditedBar: $('progressEditedBar'),
    progressDetail: $('progressDetail'),
    genreSelect: $('genreSelect'),
    genreNote: $('genreNote'),
    clipSearch: $('clipSearch'),
    filterBtns: $('filterBtns'),
    clipList: $('clipList'),
    filterCount: $('filterCount'),
    startOverlay: $('startOverlay'),
    annotatorCards: $('annotatorCards'),
    startTotal: $('startTotal'),
    btnStartRules: $('btnStartRules'),
    btnStartImport: $('btnStartImport'),
    helpModal: $('helpModal'),
    btnCloseHelp: $('btnCloseHelp'),
    toast: $('toast')
  };

  let annotator = null;          // '1' or '2'
  let state = null;              // annotator's saved state
  let current = 0;               // index into CLIPS
  let qwenRevealed = false;
  let sidebarFilter = 'all';
  let listeningActive = false;
  let listeningRow = null;
  let playStartedAt = 0;
  let saveTimer = null;
  let toastTimer = null;
  let audioToken = 0;

  /* ------------------------------------------------------------------ */
  /* small helpers                                                       */
  /* ------------------------------------------------------------------ */

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m >= 60) {
      const h = Math.floor(m / 60);
      return `${h}:${String(m % 60).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function shortSpeaker(s) { return String(s || '').replace('SPEAKER_', 'S'); }

  function shortEpisode(ep) {
    const code = ep.episode.slice(0, 4);
    return { code, name: SHORT_NAMES[code] || ep.episode.slice(0, 24) };
  }

  function toast(msg, kind = '') {
    el.toast.textContent = msg;
    el.toast.className = 'show ' + kind;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.className = ''; }, 2800);
  }

  /* ------------------------------------------------------------------ */
  /* state                                                               */
  /* ------------------------------------------------------------------ */

  function blankState(a) {
    return {
      schema: 1,
      annotator: a,
      episodes: {},
      settings: { rate: 1, volume: 1, autoNext: true },
      lastIndex: 0,
      updatedAt: null
    };
  }

  function loadState(a) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + a);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (err) {
      console.warn('Could not read saved state', err);
    }
    return blankState(a);
  }

  function normalizeRow(r, original) {
    r.label = typeof r.label === 'string' ? r.label : '';
    if (typeof r.transcript !== 'string') r.transcript = original;
    r.notes = typeof r.notes === 'string' ? r.notes : '';
    r.reviewed = !!r.reviewed;
    r.listenMs = Number(r.listenMs) || 0;
    r.plays = Number(r.plays) || 0;
    r.edited = r.transcript !== original;
    r.firstListenAt = r.firstListenAt || null;
    r.lastSavedAt = r.lastSavedAt || null;
  }

  function normalizeState() {
    if (!state || typeof state !== 'object') state = blankState(annotator);
    state.schema = 1;
    state.episodes = state.episodes && typeof state.episodes === 'object' ? state.episodes : {};
    state.settings = state.settings && typeof state.settings === 'object' ? state.settings : {};
    state.settings.rate = Number(state.settings.rate) || 1;
    if (![0.75, 1, 1.25, 1.5].includes(state.settings.rate)) state.settings.rate = 1;
    state.settings.volume = Number.isFinite(Number(state.settings.volume)) ? Number(state.settings.volume) : 1;
    state.settings.autoNext = state.settings.autoNext !== false;
    state.lastIndex = Number.isInteger(state.lastIndex) ? state.lastIndex : 0;

    for (const ep of EPISODES) {
      const e = state.episodes[ep.episode];
      if (!e || typeof e !== 'object') continue;
      e.genre = typeof e.genre === 'string' ? e.genre : '';
      e.rows = e.rows && typeof e.rows === 'object' ? e.rows : {};
      for (const row of ep.rows) {
        const r = e.rows[row.segment_id];
        if (r) normalizeRow(r, row.transcript);
      }
    }
  }

  function getEpState(epName, create = false) {
    let e = state.episodes[epName];
    if (!e && create) {
      e = state.episodes[epName] = { genre: '', rows: {} };
    }
    return e || null;
  }

  function getRowState(clip, create = false) {
    const e = getEpState(clip.ep.episode, create);
    if (!e) return null;
    let r = e.rows[clip.row.segment_id];
    if (!r && create) {
      r = e.rows[clip.row.segment_id] = {
        label: '',
        transcript: clip.row.transcript,
        notes: '',
        reviewed: false,
        listenMs: 0,
        plays: 0,
        edited: false,
        firstListenAt: null,
        lastSavedAt: null
      };
    }
    return r || null;
  }

  function saveState() {
    if (!annotator || !state) return;
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_PREFIX + annotator, JSON.stringify(state));
      el.saveIndicator.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (err) {
      console.error(err);
      el.saveIndicator.textContent = 'Save failed';
      toast('Browser storage is full. Export a backup now.', 'error');
    }
  }

  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 350);
  }

  /* ------------------------------------------------------------------ */
  /* start screen                                                        */
  /* ------------------------------------------------------------------ */

  function countAnnotator(a) {
    const s = loadState(a);
    let labeled = 0, reviewed = 0;
    for (const ep of EPISODES) {
      const e = s.episodes && s.episodes[ep.episode];
      if (!e || !e.rows) continue;
      for (const row of ep.rows) {
        const r = e.rows[row.segment_id];
        if (r && r.label) labeled++;
        if (r && r.reviewed) reviewed++;
      }
    }
    return { labeled, reviewed };
  }

  function renderStartOverlay() {
    el.startTotal.textContent = CLIPS.length;
    el.annotatorCards.innerHTML = ['1', '2'].map((a) => {
      const c = countAnnotator(a);
      const name = a === '1' ? 'Muhammad Hamza' : 'Muhammad Talha';
      const col = a === '1' ? 'human_label_1' : 'human_label_2';
      return `<button class="annotator-card${a === '2' ? ' a2' : ''}" data-annotator="${a}" type="button">
        <span class="ac-name">${name}</span>
        <span class="ac-col">${col}</span>
        <span class="ac-progress"><strong>${c.labeled}</strong> / ${CLIPS.length} labeled · <strong>${c.reviewed}</strong> reviewed</span>
      </button>`;
    }).join('');

    el.annotatorCards.querySelectorAll('[data-annotator]').forEach((btn) => {
      btn.addEventListener('click', () => startSession(btn.dataset.annotator));
    });
  }

  function openStartOverlay() {
    stopListening();
    el.audio.pause();
    if (annotator) saveState();
    renderStartOverlay();
    el.startOverlay.hidden = false;
  }

  function startSession(a) {
    if (annotator && annotator !== a) {
      const who = a === '1' ? 'Muhammad Hamza' : 'Muhammad Talha';
      if (!confirm(`Switch to ${who}? Only ${who} should view these labels. Each student must annotate independently.`)) return;
    }
    stopListening();
    el.audio.pause();
    annotator = a;
    state = loadState(a);
    normalizeState();
    state.annotator = a;
    el.autoNext.checked = state.settings.autoNext !== false;
    try { localStorage.setItem(LAST_ANNOTATOR_KEY, a); } catch (err) { /* ignore */ }

    el.startOverlay.hidden = true;
    el.annotatorBadge.classList.toggle('a2', a === '2');
    el.annotatorBadgeText.textContent = a === '1' ? 'Hamza · label_1' : 'Talha · label_2';

    renderTabs();
    const idx = findResumeIndex();
    loadClip(idx, { scroll: false });
    saveState();
  }

  function findResumeIndex() {
    const last = Number(state.lastIndex);
    if (Number.isInteger(last) && last >= 0 && last < CLIPS.length) return last;
    const idx = CLIPS.findIndex((c) => {
      const r = getRowState(c);
      return !r || !r.label || !r.reviewed;
    });
    return idx >= 0 ? idx : 0;
  }

  function episodeCounts(ep) {
    let labeled = 0, reviewed = 0, edited = 0;
    const e = state && state.episodes && state.episodes[ep.episode];
    for (const row of ep.rows) {
      const r = e && e.rows && e.rows[row.segment_id];
      if (r && r.label) labeled++;
      if (r && r.reviewed) reviewed++;
      if (r && r.edited) edited++;
    }
    return { labeled, reviewed, edited, total: ep.rows.length };
  }

  function renderTabs() {
    el.epTabs.innerHTML = EPISODES.map((ep, ei) => {
      const { code, name } = shortEpisode(ep);
      const c = episodeCounts(ep);
      const active = CLIPS[current] && CLIPS[current].ep === ep ? ' active' : '';
      return `<button class="ep-tab${active}" data-ei="${ei}" type="button">
        <span class="ep-code">${code}</span>
        <span class="ep-name">${name}</span>
        <span class="ep-prog" data-ep-prog="${ei}">${c.labeled}/${c.total}</span>
      </button>`;
    }).join('');
  }

  function jumpToEpisode(ei) {
    const ep = EPISODES[ei];
    if (!ep) return;
    if (CLIPS[current] && CLIPS[current].ep === ep) return;
    let idx = CLIPS.findIndex((c) => c.ep === ep && (() => {
      const r = getRowState(c);
      return !r || !r.label || !r.reviewed;
    })());
    if (idx < 0) idx = CLIPS.findIndex((c) => c.ep === ep);
    if (idx >= 0) loadClip(idx);
  }

  /* ------------------------------------------------------------------ */
  /* clip rendering                                                      */
  /* ------------------------------------------------------------------ */

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function autoHeight(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight + 2, 430) + 'px';
  }

  function latinWords(text) {
    const matches = String(text || '').match(/[A-Za-z][A-Za-z0-9'’\-]*/g) || [];
    return [...new Set(matches)];
  }

  function loadClip(index, opts = {}) {
    if (!CLIPS.length) return;
    stopListening();
    el.audio.pause();

    current = clamp(index, 0, CLIPS.length - 1);
    const clip = CLIPS[current];
    const row = getRowState(clip, true);
    normalizeRow(row, clip.row.transcript);
    state.lastIndex = current;
    qwenRevealed = false;
    audioToken += 1;
    const token = audioToken;

    el.audio.src = clip.row.audio_rel;
    el.audio.load();
    el.audio.playbackRate = Number(state.settings.rate) || 1;
    el.audio.volume = Number.isFinite(Number(state.settings.volume)) ? Number(state.settings.volume) : 1;
    el.speed.value = String(el.audio.playbackRate);
    el.volume.value = String(el.audio.volume);
    el.audioError.classList.remove('show');

    renderClip();
    renderTabs();
    renderSidebar();
    renderProgress();
    updatePlayer();
    saveState();

    if (opts.scroll !== false) {
      const head = document.querySelector('.clip-head');
      if (head) head.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    setTimeout(() => {
      if (token === audioToken) checkAudioError();
    }, 1200);
  }

  function checkAudioError() {
    const clip = CLIPS[current];
    if (!clip) return;
    const noSource = el.audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;
    if (el.audio.error || noSource) {
      el.audioError.classList.add('show');
      el.audioErrorText.textContent = `Expected: ${clip.row.audio_rel}. Keep the audio/ folder next to completed/, or serve the project folder locally (see README).`;
    } else {
      el.audioError.classList.remove('show');
    }
  }

  function renderClip() {
    const clip = CLIPS[current];
    const row = getRowState(clip);
    const { code, name } = shortEpisode(clip.ep);

    el.clipTitle.textContent = `Segment ${clip.row.segment_id} / ${clip.ep.rows.length}`;
    el.clipSub.textContent = `${code} · ${name} · ${clip.row.speaker}`;
    el.clipChips.innerHTML = `
      <span class="chip">${escapeHtml(clip.row.speaker)}</span>
      <span class="chip">${formatTime(Number(clip.row.start_s))} – ${formatTime(Number(clip.row.end_s))}</span>
      <span class="chip">${Number(clip.row.duration_s).toFixed(1)}s</span>
      ${row.label ? `<span class="chip chip-accent">${escapeHtml(row.label)}</span>` : ''}
      ${row.edited ? '<span class="chip chip-warn">transcript edited</span>' : ''}
    `;
    el.reviewChip.textContent = row.reviewed ? 'Reviewed ✓' : 'Not reviewed';
    el.reviewChip.className = 'chip ' + (row.reviewed ? 'chip-ok' : 'chip-muted');

    el.originalTranscript.textContent = clip.row.transcript || '(empty transcript)';
    el.transcriptEditor.value = row.transcript;
    autoHeight(el.transcriptEditor);
    updateTranscriptStatus(row, clip);
    updateEmotionButtons(row);
    renderQwen();

    el.notesEditor.value = row.notes || '';
    const e = getEpState(clip.ep.episode);
    el.genreSelect.value = (e && e.genre) || '';
    el.genreNote.textContent = e && e.genre
      ? `Saved for all ${clip.ep.rows.length} clips in this file.`
      : `One genre for the whole podcast file. It is copied to every row on export.`;

    document.title = `#${clip.row.segment_id} · ${code} · Phase 1`;
  }

  function updateTranscriptStatus(row, clip) {
    const edited = row.transcript !== clip.row.transcript;
    el.diffBadge.textContent = edited ? 'Edited' : 'Matches original';
    el.diffBadge.className = 'chip ' + (edited ? 'chip-warn' : 'chip-ok');
    el.charCount.textContent = `${row.transcript.length.toLocaleString()} characters`;

    const latin = latinWords(row.transcript);
    if (latin.length) {
      el.latinWarning.hidden = false;
      el.latinWarning.innerHTML =
        `<strong>Latin script found:</strong> ${latin.slice(0, 10).map((w) => `<code>${escapeHtml(w)}</code>`).join(', ')}` +
        `${latin.length > 10 ? '…' : ''}. Per the project rule, write pure English words in Urdu script ` +
        `(e.g. <em>Choice</em> → <span class="urdu-inline">چوائس</span>).`;
    } else {
      el.latinWarning.hidden = true;
    }
  }

  function updateEmotionButtons(row) {
    el.emotionGrid.querySelectorAll('[data-emotion]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.emotion === row.label);
    });
  }

  function initEmotionButtons() {
    el.emotionGrid.innerHTML = EMOTIONS.map((e) => `
      <button class="emotion-btn" data-emotion="${e.id}" type="button" title="Shortcut: ${e.key}">
        <span class="key">${e.key}</span>
        <span class="en">${e.en}</span>
        <span class="ur" dir="rtl">${e.ur}</span>
      </button>`).join('');

    el.emotionGrid.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-emotion]');
      if (btn) setLabel(btn.dataset.emotion);
    });
  }

  function setLabel(id) {
    if (!annotator) return;
    const clip = CLIPS[current];
    const row = getRowState(clip, true);
    row.label = id;
    row.lastSavedAt = new Date().toISOString();
    saveState();
    renderClip();
    renderSidebar();
    renderProgress();
    toast(`Label: ${id}`, 'ok');
  }

  function clearLabel() {
    if (!annotator) return;
    const row = getRowState(CLIPS[current], true);
    row.label = '';
    saveState();
    renderClip();
    renderSidebar();
    renderProgress();
    toast('Label cleared.');
  }

  function renderQwen() {
    const clip = CLIPS[current];
    const row = getRowState(clip);

    if (!row || !row.label) {
      el.qwenPanel.innerHTML = `<div class="card-body qwen-locked">
        <span class="lock-icon">🔒</span>
        <div><strong>Qwen's label is hidden.</strong><br>
        Choose your emotion first, then you can reveal it for comparison. This prevents anchoring.</div>
      </div>`;
      return;
    }

    if (!qwenRevealed) {
      el.qwenPanel.innerHTML = `<div class="card-body">
        <div class="qwen-locked">
          <span class="lock-icon">🔒</span>
          <div style="flex:1"><strong>Your label is saved.</strong> You can now reveal Qwen's weak label and rationale.</div>
          <button id="btnRevealQwen" class="btn btn-ghost btn-small" type="button">Reveal Qwen</button>
        </div>
      </div>`;
      const b = $('btnRevealQwen');
      if (b) b.addEventListener('click', () => { qwenRevealed = true; renderQwen(); });
      return;
    }

    const conf = Number(clip.row.llm_confidence);
    const confPct = Number.isFinite(conf) ? Math.round(conf * 100) : 0;
    el.qwenPanel.innerHTML = `
      <div class="card-head"><h2>Qwen's weak label</h2><span class="hint">do not copy · compare only</span></div>
      <div class="card-body">
        <div class="qwen-label-row">
          <span class="qwen-label">${escapeHtml(clip.row.llm_label || 'no label')}</span>
          <span class="qwen-conf">confidence ${confPct}%</span>
        </div>
        <div class="mini-bar" style="margin-top:6px"><span style="width:${confPct}%"></span></div>
        <div class="qwen-rationale"><strong>Rationale</strong><br>${escapeHtml(clip.row.llm_rationale || '(none)')}</div>
        <details class="acoustic"><summary>Acoustic summary</summary><p>${escapeHtml(clip.row.audio_features || '(none)')}</p></details>
      </div>`;
  }

  function updatePlayer() {
    const clip = CLIPS[current];
    if (!clip) return;
    const row = getRowState(clip);
    const dur = Number(clip.row.duration_s) || el.audio.duration || 0;
    let heardMs = (row && row.listenMs) || 0;
    if (listeningActive && listeningRow === row) {
      heardMs += Math.max(0, performance.now() - playStartedAt);
    }
    const heardSec = Math.min(heardMs / 1000, dur);
    const heardPct = dur ? Math.min(100, Math.round((heardSec / dur) * 100)) : 0;

    el.listenBar.style.width = heardPct + '%';
    el.listenText.textContent = `${formatTime(heardSec)} / ${formatTime(dur)} · ${heardPct}%`;
    el.btnPlay.textContent = el.audio.paused ? '▶' : '❚❚';
    el.timeNow.textContent = formatTime(el.audio.currentTime || 0);
    el.timeTotal.textContent = formatTime(el.audio.duration || dur);

    const max = el.audio.duration || dur || 1;
    el.seek.max = String(max);
    el.seek.value = String(Math.min(el.audio.currentTime || 0, max));
    el.speed.value = String(el.audio.playbackRate || 1);
    el.volume.value = String(el.audio.volume);
  }

  function togglePlay() {
    if (el.audio.paused) {
      el.audio.play().catch(() => {
        el.audioError.classList.add('show');
        el.audioErrorText.textContent = 'Playback was blocked or the file is missing. Check the audio path, then press play again.';
      });
    } else {
      el.audio.pause();
    }
  }

  function replay5() {
    el.audio.currentTime = Math.max(0, el.audio.currentTime - 5);
    if (el.audio.paused) el.audio.play().catch(() => {});
  }

  /* ------------------------------------------------------------------ */
  /* listening-time tracking                                             */
  /* ------------------------------------------------------------------ */

  function startListening() {
    const clip = CLIPS[current];
    const row = getRowState(clip, true);
    if (listeningActive) stopListening();
    listeningRow = row;
    listeningActive = true;
    playStartedAt = performance.now();
    row.plays = (Number(row.plays) || 0) + 1;
    if (!row.firstListenAt) row.firstListenAt = new Date().toISOString();
    saveState();
    updatePlayer();
  }

  function stopListening() {
    if (!listeningActive) return;
    const delta = Math.max(0, performance.now() - playStartedAt);
    if (listeningRow) {
      listeningRow.listenMs = (Number(listeningRow.listenMs) || 0) + delta;
      listeningRow.lastSavedAt = new Date().toISOString();
    }
    listeningActive = false;
    listeningRow = null;
    playStartedAt = 0;
    saveState();
    updatePlayer();
  }

  /* ------------------------------------------------------------------ */
  /* sidebar + progress                                                  */
  /* ------------------------------------------------------------------ */

  function renderSidebar() {
    if (!state) return;
    const q = (el.clipSearch.value || '').trim().toLowerCase();
    const curEp = CLIPS[current] && CLIPS[current].ep;
    const items = CLIPS.filter((c) => {
      if (c.ep !== curEp) return false;
      const r = getRowState(c);
      if (sidebarFilter === 'todo' && r && r.reviewed) return false;
      if (sidebarFilter === 'done' && !(r && r.reviewed)) return false;
      if (sidebarFilter === 'edited' && !(r && r.edited)) return false;
      if (q) {
        const hay = `${c.row.segment_id} ${c.row.speaker} ${shortSpeaker(c.row.speaker)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const prevScroll = el.clipList.scrollTop;
    el.clipList.innerHTML = items.length
      ? items.map((c) => {
          const r = getRowState(c);
          const active = c.index === current ? ' active' : '';
          const status = r && r.reviewed
            ? '<span class="done">✓</span>'
            : (r && r.label ? '<span class="label-dot">●</span>' : '');
          const edit = r && r.edited ? ' <span class="edit-mark">✎</span>' : '';
          return `<button class="clip-row${active}" data-index="${c.index}" type="button">
            <span class="clip-num">${String(c.row.segment_id).padStart(3, '0')}</span>
            <span class="clip-speaker">${shortSpeaker(c.row.speaker)}</span>
            <span class="clip-dur">${Math.round(Number(c.row.duration_s))}s</span>
            <span class="clip-status">${status}${edit}</span>
          </button>`;
        }).join('')
      : '<div class="clip-empty">No clips match this filter.</div>';

    el.filterCount.textContent = String(items.length);
    const active = el.clipList.querySelector('.clip-row.active');
    if (active) {
      el.clipList.scrollTop = Math.max(0, active.offsetTop - el.clipList.clientHeight / 2 + active.offsetHeight / 2);
    } else {
      el.clipList.scrollTop = prevScroll;
    }
  }

  function updateSidebarItem(clip) {
    const btn = el.clipList.querySelector(`[data-index="${clip.index}"]`);
    if (!btn) return;
    const r = getRowState(clip);
    const status = btn.querySelector('.clip-status');
    if (!status) return;
    const done = r && r.reviewed
      ? '<span class="done">✓</span>'
      : (r && r.label ? '<span class="label-dot">●</span>' : '');
    const edit = r && r.edited ? ' <span class="edit-mark">✎</span>' : '';
    status.innerHTML = done + edit;
  }

  function renderProgress() {
    if (!state) return;
    let labeled = 0, reviewed = 0, edited = 0, listenMs = 0;
    for (const ep of EPISODES) {
      const e = state.episodes[ep.episode];
      if (!e || !e.rows) continue;
      for (const row of ep.rows) {
        const r = e.rows[row.segment_id];
        if (!r) continue;
        if (r.label) labeled++;
        if (r.reviewed) reviewed++;
        if (r.edited) edited++;
        listenMs += Number(r.listenMs) || 0;
      }
    }
    const total = CLIPS.length;
    el.progressBig.textContent = String(labeled);
    el.progressTotal.textContent = String(total);
    el.progressLabeledText.textContent = `${labeled} · ${pct(labeled, total)}%`;
    el.progressLabeledBar.style.width = pct(labeled, total) + '%';
    el.progressReviewedText.textContent = `${reviewed} · ${pct(reviewed, total)}%`;
    el.progressReviewedBar.style.width = pct(reviewed, total) + '%';
    el.progressEditedText.textContent = String(edited);
    el.progressEditedBar.style.width = pct(edited, total) + '%';
    el.progressDetail.textContent = `${Math.round(listenMs / 60000)}m listened · ${total - labeled} unlabeled`;

    EPISODES.forEach((ep, ei) => {
      const c = episodeCounts(ep);
      const span = el.epTabs.querySelector(`[data-ep-prog="${ei}"]`);
      if (span) span.textContent = `${c.labeled}/${c.total}`;
    });
  }

  /* ------------------------------------------------------------------ */
  /* navigation + review                                                 */
  /* ------------------------------------------------------------------ */

  function goNext() {
    if (current >= CLIPS.length - 1) {
      toast('This is the last clip.', 'warn');
      return;
    }
    loadClip(current + 1);
  }

  function goPrev() {
    if (current <= 0) {
      toast('This is the first clip.', 'warn');
      return;
    }
    loadClip(current - 1);
  }

  function markReviewedAndNext() {
    if (!annotator) return;
    const clip = CLIPS[current];
    const row = getRowState(clip, true);
    if (!row.label) {
      toast('Choose an emotion first.', 'warn');
      return;
    }
    row.reviewed = true;
    row.lastSavedAt = new Date().toISOString();
    saveState();

    if (current < CLIPS.length - 1) {
      loadClip(current + 1);
      if (state.settings.autoNext !== false) {
        el.audio.play().catch(() => {});
      }
      toast('Marked reviewed.', 'ok');
    } else {
      renderClip();
      renderSidebar();
      renderProgress();
      renderTabs();
      toast('Marked reviewed. This is the last clip.', 'ok');
    }
  }

  function resetTranscript() {
    const clip = CLIPS[current];
    const row = getRowState(clip, true);
    if (row.transcript === clip.row.transcript) {
      toast('Already identical to the original.');
      return;
    }
    if (!confirm('Reset your transcript to the original Whisper text?')) return;
    row.transcript = clip.row.transcript;
    row.edited = false;
    saveState();
    el.transcriptEditor.value = row.transcript;
    autoHeight(el.transcriptEditor);
    updateTranscriptStatus(row, clip);
    updateSidebarItem(clip);
    toast('Transcript reset.', 'ok');
  }

  /* ------------------------------------------------------------------ */
  /* event wiring                                                        */
  /* ------------------------------------------------------------------ */

  function wireEvents() {
    el.btnPlay.addEventListener('click', togglePlay);
    el.btnReplay.addEventListener('click', replay5);
    el.btnPrev.addEventListener('click', goPrev);
    el.btnNext.addEventListener('click', goNext);
    el.btnReviewedNext.addEventListener('click', markReviewedAndNext);
    el.btnClearLabel.addEventListener('click', clearLabel);
    el.btnResetTranscript.addEventListener('click', resetTranscript);

    el.seek.addEventListener('input', () => {
      const v = Number(el.seek.value);
      if (Number.isFinite(v)) el.audio.currentTime = v;
    });

    el.speed.addEventListener('change', () => {
      const rate = Number(el.speed.value) || 1;
      el.audio.playbackRate = rate;
      state.settings.rate = rate;
      saveState();
    });

    el.volume.addEventListener('input', () => {
      const v = clamp(Number(el.volume.value), 0, 1);
      el.audio.volume = v;
      state.settings.volume = v;
      saveSoon();
    });

    el.autoNext.addEventListener('change', () => {
      state.settings.autoNext = !!el.autoNext.checked;
      saveSoon();
    });

    el.transcriptEditor.addEventListener('input', () => {
      if (!annotator) return;
      const clip = CLIPS[current];
      const row = getRowState(clip, true);
      row.transcript = el.transcriptEditor.value;
      row.edited = row.transcript !== clip.row.transcript;
      row.lastSavedAt = new Date().toISOString();
      updateTranscriptStatus(row, clip);
      autoHeight(el.transcriptEditor);
      updateSidebarItem(clip);
      saveSoon();
    });

    el.notesEditor.addEventListener('input', () => {
      if (!annotator) return;
      const row = getRowState(CLIPS[current], true);
      row.notes = el.notesEditor.value;
      row.lastSavedAt = new Date().toISOString();
      saveSoon();
    });

    el.genreSelect.addEventListener('change', () => {
      if (!annotator) return;
      const clip = CLIPS[current];
      const e = getEpState(clip.ep.episode, true);
      e.genre = el.genreSelect.value;
      saveState();
      el.genreNote.textContent = e.genre
        ? `Saved for all ${clip.ep.rows.length} clips in this file.`
        : 'One genre for the whole podcast file. It is copied to every row on export.';
      renderProgress();
      toast(e.genre ? `Genre: ${e.genre}` : 'Genre cleared.', e.genre ? 'ok' : '');
    });

    el.filterBtns.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-filter]');
      if (!b) return;
      sidebarFilter = b.dataset.filter;
      el.filterBtns.querySelectorAll('[data-filter]').forEach((x) => {
        x.classList.toggle('active', x === b);
      });
      renderSidebar();
    });

    let searchTimer = null;
    el.clipSearch.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(renderSidebar, 120);
    });

    el.clipList.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-index]');
      if (b) loadClip(Number(b.dataset.index));
    });

    el.epTabs.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-ei]');
      if (b) jumpToEpisode(Number(b.dataset.ei));
    });

    el.annotatorBadge.addEventListener('click', openStartOverlay);

    el.btnRules.addEventListener('click', () => { el.helpModal.hidden = false; });
    el.btnStartRules.addEventListener('click', () => { el.helpModal.hidden = false; });
    el.btnCloseHelp.addEventListener('click', () => { el.helpModal.hidden = true; });
    el.helpModal.addEventListener('click', (ev) => {
      if (ev.target === el.helpModal) el.helpModal.hidden = true;
    });

    el.btnImport.addEventListener('click', () => el.fileImport.click());
    el.btnStartImport.addEventListener('click', () => el.fileImport.click());
    el.fileImport.addEventListener('change', () => {
      const file = el.fileImport.files && el.fileImport.files[0];
      if (file) importBackup(file);
      el.fileImport.value = '';
    });

    el.btnExportCsv.addEventListener('click', exportCSV);
    el.btnExportJson.addEventListener('click', exportJSON);

    el.audio.addEventListener('play', startListening);
    el.audio.addEventListener('pause', stopListening);
    el.audio.addEventListener('ended', () => { stopListening(); updatePlayer(); });
    el.audio.addEventListener('timeupdate', updatePlayer);
    el.audio.addEventListener('loadedmetadata', updatePlayer);
    el.audio.addEventListener('durationchange', updatePlayer);
    el.audio.addEventListener('error', checkAudioError);

    document.addEventListener('keydown', (ev) => {
      if (ev.ctrlKey && ev.key === 'Enter') {
        ev.preventDefault();
        markReviewedAndNext();
        return;
      }
      if (ev.key === 'Escape') {
        if (!el.helpModal.hidden) el.helpModal.hidden = true;
        return;
      }
      if (!el.helpModal.hidden || !el.startOverlay.hidden) return;
      const t = ev.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (!annotator) return;

      const key = ev.key;
      if (key === ' ') { ev.preventDefault(); togglePlay(); return; }
      if (key === 'r' || key === 'R') { ev.preventDefault(); replay5(); return; }
      if (key === 'j' || key === 'J') { ev.preventDefault(); goPrev(); return; }
      if (key === 'k' || key === 'K') { ev.preventDefault(); goNext(); return; }
      if (key === '?') { ev.preventDefault(); el.helpModal.hidden = false; return; }

      const map = {};
      EMOTIONS.forEach((e) => { map[e.key] = e.id; });
      if (map[key]) { ev.preventDefault(); setLabel(map[key]); return; }
      if (key === '+') { ev.preventDefault(); setLabel('hopeful'); }
    });

    window.addEventListener('beforeunload', () => {
      stopListening();
      if (annotator) saveState();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !el.audio.paused) el.audio.pause();
    });
  }

  /* ------------------------------------------------------------------ */
  /* export                                                              */
  /* ------------------------------------------------------------------ */

  function buildExportRows() {
    const rows = [];
    for (const ep of EPISODES) {
      const e = state.episodes[ep.episode] || {};
      for (const row of ep.rows) {
        const st = (e.rows && e.rows[row.segment_id]) || {};
        const transcript = typeof st.transcript === 'string' ? st.transcript : row.transcript;
        const label = st.label || '';
        rows.push({
          episode: row.episode,
          segment_id: row.segment_id,
          speaker: row.speaker,
          start_s: row.start_s,
          end_s: row.end_s,
          duration_s: row.duration_s,
          audio_file: row.audio_file,
          source_audio: row.source_audio,
          transcript: row.transcript,
          audio_features: row.audio_features,
          llm_label: row.llm_label,
          llm_confidence: row.llm_confidence,
          llm_rationale: row.llm_rationale,
          annotated_with: row.annotated_with,
          human_label_1: annotator === '1' ? label : '',
          human_label_2: annotator === '2' ? label : '',
          human_transcript: transcript,
          genre: e.genre || '',
          reviewed: st.reviewed ? 'TRUE' : 'FALSE',
          human_notes: st.notes || ''
        });
      }
    }
    return rows;
  }

  function csvEscape(value) {
    const s = String(value == null ? '' : value);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function buildCSV(rows) {
    const lines = [OUT_COLUMNS.join(',')];
    for (const r of rows) {
      lines.push(OUT_COLUMNS.map((c) => csvEscape(r[c])).join(','));
    }
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function exportCSV() {
    if (!annotator) return;
    stopListening();
    const rows = buildExportRows();
    const labeled = rows.filter((r) => r.human_label_1 || r.human_label_2).length;
    if (!labeled && !confirm('You have not labeled any clips yet. Export the blank template anyway?')) return;
    download(`phase1_annotator${annotator}.csv`, buildCSV(rows), 'text/csv;charset=utf-8');
    saveState();
    toast(`CSV exported (${labeled} labels). Move it into completed/annotator${annotator}/.`, 'ok');
  }

  function buildAudit() {
    const audit = {
      annotator,
      exportedAt: new Date().toISOString(),
      totalClips: CLIPS.length,
      labeled: 0,
      reviewed: 0,
      editedTranscripts: 0,
      listenedSeconds: 0,
      episodes: {},
      rows: {}
    };
    let labeled = 0, reviewed = 0, edited = 0, listenedSeconds = 0;

    for (const ep of EPISODES) {
      const e = state.episodes[ep.episode] || {};
      const epAudit = {
        genre: e.genre || '',
        total: ep.rows.length,
        labeled: 0,
        reviewed: 0,
        edited: 0,
        listenedSeconds: 0
      };
      const rows = {};
      for (const row of ep.rows) {
        const st = e.rows && e.rows[row.segment_id];
        if (!st) continue;
        const rec = {
          label: st.label || '',
          reviewed: !!st.reviewed,
          listenSeconds: Math.round((Number(st.listenMs) || 0) / 1000),
          plays: Number(st.plays) || 0,
          transcriptEdited: !!st.edited,
          firstListenAt: st.firstListenAt || null,
          lastSavedAt: st.lastSavedAt || null,
          notes: st.notes || ''
        };
        rows[row.segment_id] = rec;
        if (rec.label) { epAudit.labeled++; labeled++; }
        if (rec.reviewed) { epAudit.reviewed++; reviewed++; }
        if (rec.transcriptEdited) { epAudit.edited++; edited++; }
        epAudit.listenedSeconds += rec.listenSeconds;
        listenedSeconds += rec.listenSeconds;
      }
      audit.episodes[ep.episode] = epAudit;
      audit.rows[ep.episode] = rows;
    }

    audit.labeled = labeled;
    audit.reviewed = reviewed;
    audit.editedTranscripts = edited;
    audit.listenedSeconds = listenedSeconds;
    return audit;
  }

  function exportJSON() {
    if (!annotator) return;
    stopListening();
    const backup = {
      schema: 1,
      type: 'dlp-phase1-backup',
      annotator,
      exportedAt: new Date().toISOString(),
      state,
      audit: buildAudit()
    };
    download(`phase1_annotator${annotator}_backup.json`, JSON.stringify(backup, null, 2), 'application/json');
    toast('Backup exported. Keep it safe.', 'ok');
  }

  /* ------------------------------------------------------------------ */
  /* import                                                              */
  /* ------------------------------------------------------------------ */

  function importBackup(file) {
    stopListening();
    el.audio.pause();
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = parsed && parsed.state ? parsed.state : parsed;
        if (!incoming || typeof incoming !== 'object' || !incoming.episodes) {
          throw new Error('Not a Phase 1 backup file.');
        }
        const a = parsed.annotator || incoming.annotator || annotator;
        if (a !== '1' && a !== '2') throw new Error('Unknown annotator.');

        if (annotator && a !== annotator) {
          if (!confirm(`This backup belongs to ${a === '1' ? 'Hamza (label_1)' : 'Talha (label_2)'}. Switch to that annotator and replace its saved data?`)) return;
        } else if (annotator && !confirm('Replace the current saved data with this backup?')) {
          return;
        }

        annotator = a;
        state = incoming;
        normalizeState();
        state.annotator = a;
        el.autoNext.checked = state.settings.autoNext !== false;
        localStorage.setItem(STORAGE_PREFIX + a, JSON.stringify(state));

        el.startOverlay.hidden = true;
        el.annotatorBadge.classList.toggle('a2', a === '2');
        el.annotatorBadgeText.textContent = a === '1' ? 'Hamza · label_1' : 'Talha · label_2';
        renderTabs();
        loadClip(clamp(Number(state.lastIndex) || 0, 0, CLIPS.length - 1), { scroll: false });
        saveState();
        toast('Backup restored.', 'ok');
      } catch (err) {
        console.error(err);
        alert('Could not import this file: ' + err.message);
      }
    };
    reader.onerror = () => alert('Could not read the file.');
    reader.readAsText(file, 'utf-8');
  }

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */

  function init() {
    el.startTotal.textContent = String(CLIPS.length);

    GENRES.forEach((g) => {
      const o = document.createElement('option');
      o.value = g;
      o.textContent = g;
      el.genreSelect.appendChild(o);
    });

    initEmotionButtons();
    wireEvents();
    renderStartOverlay();
    el.startOverlay.hidden = false;

    const params = new URLSearchParams(location.search);
    const a = params.get('a');
    if (a === '1' || a === '2') startSession(a);
  }

  init();
})();
