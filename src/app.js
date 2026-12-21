/* ============================================================
   PAPERCUT LYRICS — player, kinetic scene engine, controls
   ============================================================ */
(function () {
  'use strict';

  const L = window.PapercutLyrics;
  const api = window.papercut;

  const $ = (id) => document.getElementById(id);

  const els = {
    app: $('app'),
    stage: $('stage'),
    scene: $('scene'),
    staticLyrics: $('static-lyrics'),
    staticLyricsInner: $('static-lyrics-inner'),
    bgPrev: $('bg-prev'),
    bgCurrent: $('bg-current'),
    ghost: $('ghost'),
    ghost2: $('ghost2'),
    shapeBar: $('shape-bar'),
    shapeBlock: $('shape-block'),
    shapeLine: $('shape-line'),
    wipe: $('wipe'),
    flash: $('flash'),
    stageBloom: $('stage-bloom'),
    home: $('home'),
    loading: $('loading'),
    controls: $('controls'),
    toast: $('toast'),
    btnTitle: $('btn-title'),
    topArtist: $('top-artist'),
    topTitle: $('top-title'),
    topMode: $('top-mode'),
    topSource: $('top-source'),
    topTime: $('top-time'),
    bottomCurrent: $('bottom-current'),
    bottomProgressFill: $('bottom-progress-fill'),
    waveform: $('waveform'),
    lineCounter: $('line-counter'),
    btnPick: $('btn-pick'),
    btnDemo: $('btn-demo'),
    searchForm: $('song-search-form'),
    searchInput: $('song-search-input'),
    btnSearch: $('btn-search'),
    searchResults: $('song-results'),
    searchProgress: $('song-progress'),
    searchProgressLabel: $('song-progress-label'),
    searchProgressFill: $('song-progress-fill'),
    searchProgressNote: $('song-progress-note'),
    btnCookies: $('btn-cookies'),
    btnCookiesClear: $('btn-cookies-clear'),
    btnScFilter: $('btn-sc-filter'),
    btnPrevLine: $('btn-prev-line'),
    btnPlay: $('btn-play'),
    btnNextLine: $('btn-next-line'),
    btnOffsetDown: $('btn-offset-down'),
    btnOffsetUp: $('btn-offset-up'),
    ctlOffset: $('ctl-offset'),
    lyricChip: $('lyric-chip'),
    btnMute: $('btn-mute'),
    volume: $('volume'),
    btnLyrics: $('btn-lyrics'),
    btnChange: $('btn-change'),
    btnFullscreen: $('btn-fullscreen'),
    seek: $('seek'),
    timeCurrent: $('time-current'),
    timeTotal: $('time-total'),
    lyricPanel: $('lyric-panel'),
    lyricStatus: $('lyric-status'),
    panelTrackLabel: $('panel-track-label'),
    fieldArtist: $('field-artist'),
    fieldTitle: $('field-title'),
    btnLookup: $('btn-lookup'),
    lookupNote: $('lookup-note'),
    lyricsInput: $('lyrics-input'),
    btnApplyLyrics: $('btn-apply-lyrics'),
    panelOffsetMinus: $('panel-offset-minus'),
    panelOffsetPlus: $('panel-offset-plus'),
    panelOffsetReset: $('panel-offset-reset'),
    panelOffsetValue: $('panel-offset-value'),
    dropOverlay: $('drop-overlay')
  };

  const audio = $('audio');

  /* ---------- constants ---------- */

  const THEME_BG = { paper: '#edf0f1', cyan: '#15c1e8', ink: '#070d13' };
  const THEME_ORDER = ['paper', 'ink', 'cyan'];
  const THEME_PATTERN = ['paper', 'cyan', 'ink', 'ink', 'paper', 'ink', 'cyan', 'paper', 'ink', 'cyan', 'ink', 'paper'];

  // Every band gets its own colour family. Lyric words can pull the line to a mood hue.
  const DEFAULT_HUE = 192;
  const PALETTES = [
    { name: 'CYAN', hue: 192 }, { name: 'MAGENTA', hue: 322 }, { name: 'AMBER', hue: 26 },
    { name: 'LIME', hue: 98 }, { name: 'VIOLET', hue: 264 }, { name: 'CRIMSON', hue: 352 }
  ];
  const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'at', 'for', 'with', 'from', 'by', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'am', 'it', 'its', 'this', 'that', 'these', 'those', 'i', 'im', 'you', 'your', 'yours', 'we', 'us', 'our', 'he', 'she', 'they', 'them', 'their', 'my', 'me', 'mine', 'so', 'just', 'not', 'no', 'do', 'does', 'did', 'can', 'could', 'will', 'would', 'should', 'have', 'has', 'had', 'up', 'down', 'out', 'off', 'if', 'then', 'than', 'too', 'very', 'all', 'any', 'some', 'what', 'when', 'where', 'who', 'how', 'why', 'there', 'here', 'about', 'into', 'over', 'again', 'still', 'now', 'til', 'till', 'cause', 'got', 'get', 'let', 'say', 'said', 'onto', 'upon', 'been', 'being']);
  const POWER_WORDS = new Set(['loud', 'louder', 'fire', 'burn', 'burning', 'lightning', 'strike', 'free', 'freedom', 'bleed', 'papercut', 'scream', 'shout', 'alive', 'dead', 'love', 'hate', 'heart', 'blood', 'night', 'light', 'shine', 'glow', 'neon', 'static', 'noise', 'black', 'white', 'blue', 'red', 'gold', 'run', 'fly', 'fall', 'rise', 'break', 'broken', 'lost', 'found', 'home', 'dream', 'pain', 'fight', 'win', 'lose', 'die', 'live', 'crash', 'cut', 'deep', 'high', 'low', 'wild', 'every', 'nothing', 'everything', 'never', 'always', 'forever', 'tonight', 'volume', 'colors', 'colour', 'letters', 'frame', 'frames', 'screen', 'heartbeat', 'ghost', 'electric']);

  const VOLUME_MAX = 0.8;
  const VOLUME_CURVE = 2.2;

  // One timing table for both the animations and the lead-time planner.
  // Change a value here and the lead time follows it automatically.
  const ANIM = {
    wipeDur: 560,
    flashDur: 390,
    bgClipDur: 440,
    bgFadeDur: 460,
    ghostInMs: 820,
    leadMargin: 0.05,
    leadOverlap: 0.26,
    reducedScale: 0.45,
    cutInDelay: 70,
    softReturnDelay: 180,
    cut: {
      rowDur: 580, rowDelay: 40, rowStep: 65,
      wordDur: 460, wordDelay: 70, wordStagger: 32, wordMax: 6,
      chipDur: 540, chipDelay: 100, chipStep: 65,
      ruleDur: 760, ruleDelay: 170,
      capDur: 450, capDelay: 230, capStep: 60,
      barDur: 520, barDelay: 250, blockDur: 600, blockDelay: 200
    },
    sweep: {
      rowDur: 620, rowDelay: 30, rowStep: 85,
      wordDur: 460, wordDelay: 70, wordStagger: 28, wordMax: 6,
      ruleDur: 820, ruleDelay: 150
    }
  };

  const INTERLUDE_RETURN_MS = 780;
  const POS_BY_LAYOUT = { hero: 'left', stack: 'left', diagonal: 'center', chip: 'left', center: 'center', right: 'right' };
  const ROT_BY_LAYOUT = { hero: -1.7, stack: -3.0, diagonal: -5.2, chip: -2.0, center: -1.4, right: 2.6 };
  const RULE_FACTORS = { hero: .7, stack: .82, diagonal: .55, chip: .42, center: .66, right: .6 };
  const ROW_SCALES = [1, .95, .9, .86, .82, .78];
  // 1 = the line enters with a camera sweep, 0 = the line enters with a hard cut.
  const SWEEP_PATTERN = [0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1];
  // Cut styles for lyric frames. Title cards and interlude covers always use 'cut'.
  const CUT_STYLES = ['cut', 'snap', 'band', 'stamp', 'punch', 'slice', 'curtain', 'rise', 'glint', 'unfold'];
  const BAR_COUNT = 56;
  const AUDIO_EXT_RE = /\.(mp3|wav|m4a|flac|ogg|opus|aac|webm)$/i;
  const MIME_BY_EXT = {
    mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', flac: 'audio/flac',
    ogg: 'audio/ogg', opus: 'audio/ogg', aac: 'audio/aac', webm: 'audio/webm'
  };
  const prefersReducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- state ---------- */

  const state = {
    loadToken: 0,
    track: null,
    objectUrl: null,
    lines: [],
    lyricSourceText: '',
    lyricMeta: { source: 'none', hasTiming: false, format: 'none' },
    currentIndex: -2,
    currentVisual: null,
    hasScene: false,
    world: null,
    visualChain: null,
    currentCoverEl: null,
    coverFly: null,
    lastCutStyle: 'cut',
    staticMode: false,
    staticLines: [],
    currentIsTitleCard: false,
    introSwitch: null,
    titleCardShownKey: '',
    titleCardKey: '',
    palette: { baseHue: DEFAULT_HUE, name: 'CYAN', shift: 0 },
    moodHue: DEFAULT_HUE,
    renderCount: 0,
    currentLineEl: null,
    currentRuleEl: null,
    currentRowEls: [],
    currentWordEls: [],
    stageW: 1280,
    stageH: 720,
    playing: false,
    seeking: false,
    offset: 0,
    lookupBusy: false,
    picking: false,
    demoBusy: false,
    searchBusy: false,
    downloadBusy: false,
    hideSoundcloud: false,
    lastResults: [],
    panelOpen: false,
    resumeAfterPanel: false,
    midPulseDone: false,
    nextPulseAt: 0,
    ghostKickAt: 0,
    dragDepth: 0,
    fullscreen: false,
    audioT: 0,
    liveSignal: false,
    hasSignal: false,
    ghosts: { a: null, b: null },
    controlsTimer: 0,
    toastTimer: 0
  };

  let audioCtx = null;
  let mediaSource = null;
  let analyser = null;
  let outGain = null;
  let freqData = null;
  const energy = { bass: 0, level: 0 };
  const bars = [];
  const barLevels = new Array(BAR_COUNT).fill(0);
  const barLastHeights = new Array(BAR_COUNT).fill(0);
  let lastSeekPct = -1;
  let lastUiCheckAt = -1;
  let uiHidden = false;
  let uiWaveHidden = false;

  /* ============================================================
     SMALL HELPERS
     ============================================================ */

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad2 = (n) => String(n).padStart(2, '0');

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function isInterlude(index) {
    const line = state.lines[index];
    return Boolean(line && line.kind === 'interlude');
  }

  function isSweepInto(index) {
    if (prefersReducedMotion) return false;
    const line = state.lines[index];
    if (!line || index <= 0) return false;
    if (line.kind === 'outro' || line.kind === 'title') return false;
    return SWEEP_PATTERN[index % SWEEP_PATTERN.length] === 1;
  }

  /* ---------- colour palettes + mood ---------- */

  function hsl(h, s, l, a) {
    const hue = ((Math.round(h) % 360) + 360) % 360;
    return 'hsla(' + hue + ', ' + s + '%, ' + l + '%, ' + (a == null ? 1 : a) + ')';
  }

  function buildPalette(hue, theme) {
    const h = ((Math.round(hue) % 360) + 360) % 360;
    const hA = h + 8;
    const bg = { ink: hsl(h, 34, 5), cyan: hsl(h, 78, 50), paper: hsl(h, 24, 94) }[theme] || hsl(h, 24, 94);
    let vars;
    if (theme === 'ink') {
      vars = {
        '--c-bg': bg, '--c-primary': hsl(h, 16, 95), '--c-accent': hsl(hA, 92, 61),
        '--c-outline': hsl(hA, 60, 92, .58), '--c-ghost-stroke': hsl(hA, 90, 80, .26),
        '--c-ghost-fill-2': hsl(hA, 90, 80, .08), '--c-grid': hsl(h, 30, 90, .06),
        '--c-vignette': 'rgba(0, 0, 0, .62)', '--c-scan': 'rgba(255, 255, 255, .03)',
        '--wipe': hsl(hA, 92, 61), '--c-glow': hsl(hA, 92, 61, .38), '--c-fx': hsl(hA, 95, 66),
        '--bloom-a': hsl(hA, 92, 60, .52), '--bloom-b': hsl(h, 50, 92, .2)
      };
    } else if (theme === 'cyan') {
      vars = {
        '--c-bg': bg, '--c-primary': hsl(h, 62, 7), '--c-accent': hsl(h, 30, 97),
        '--c-outline': hsl(h, 30, 98, .76), '--c-ghost-stroke': hsl(h, 20, 100, .4),
        '--c-ghost-fill-2': hsl(h, 70, 12, .15), '--c-grid': hsl(h, 70, 8, .14),
        '--c-vignette': hsl(h, 80, 12, .3), '--c-scan': hsl(h, 70, 10, .07),
        '--wipe': hsl(h, 30, 97), '--c-glow': hsl(h, 85, 78, .44), '--c-fx': '#ffffff',
        '--bloom-a': hsl(h, 40, 97, .45), '--bloom-b': hsl(h, 60, 88, .25)
      };
    } else {
      vars = {
        '--c-bg': bg, '--c-primary': hsl(h, 62, 16), '--c-accent': hsl(h, 74, 40),
        '--c-outline': hsl(h, 62, 18, .56), '--c-ghost-stroke': hsl(h, 66, 30, .28),
        '--c-ghost-fill-2': hsl(h, 66, 30, .13), '--c-grid': hsl(h, 55, 16, .085),
        '--c-vignette': hsl(h, 55, 14, .24), '--c-scan': hsl(h, 55, 12, .055),
        '--wipe': hsl(h, 74, 40), '--c-glow': hsl(h, 60, 62, .28), '--c-fx': hsl(h, 55, 95),
        '--bloom-a': hsl(h, 70, 82, .4), '--bloom-b': hsl(h, 40, 98, .25)
      };
    }
    return { hue: h, bg, vars, fx: vars['--c-fx'] };
  }

  function applyPaletteVars(el, vars) {
    if (!el || !vars) return;
    Object.keys(vars).forEach((key) => el.style.setProperty(key, vars[key]));
  }

  // Once the cover colours are read, the whole theme follows the artwork.
  function applyCoverTheme(entry, url) {
    if (!entry || entry.hueA == null) return;
    if (!state.track || state.track.artwork !== url) return;
    state.palette.baseHue = entry.hueA;
    state.palette.hueB = entry.hueB;
    state.palette.cover = true;
    state.moodHue = entry.hueA;
    state.visualChain = null;
    // A title card has its own cover colours; do not rebuild it mid animation.
    if (state.currentIsTitleCard) return;
    if (els.app.dataset.view === 'player' && !state.world) {
      if (state.currentIndex >= 0 && state.lines[state.currentIndex]) {
        renderScene(state.currentIndex, { instant: true });
      } else if (state.currentIndex === -1) {
        renderScene(-1, { instant: true });
      }
    }
  }

  function setTrackPalette(track) {
    const key = [track.artist || '', track.title || '', track.album || '', track.filename || ''].join('|');
    const h = hashString(key || 'papercut');
    const p = PALETTES[h % PALETTES.length];
    state.palette = { baseHue: p.hue, hueB: null, cover: false, name: p.name, shift: (h >>> 3) % THEME_PATTERN.length };
    state.moodHue = p.hue;
    const url = track && track.artwork;
    if (url) {
      const entry = coverColorsFor(url);
      if (entry.ready) applyCoverTheme(entry, url);
      else entry.listeners.push((e) => applyCoverTheme(e, url));
    }
  }

  /* ---------- volume curve: low levels get most of the slider ---------- */

  function sliderVolume() {
    return clamp(parseFloat(els.volume.value) || 0, 0, 1);
  }

  function gainFromSlider(v) {
    return VOLUME_MAX * Math.pow(clamp(v, 0, 1), VOLUME_CURVE);
  }

  function setText(el, value) {
    if (el && el.textContent !== value) el.textContent = value;
  }

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function splitWords(text) {
    const parts = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return ['♪'];
    return parts.map((w) => w.toUpperCase());
  }

  function stripPunctuation(word) {
    const clean = String(word || '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    return clean || String(word || '');
  }

  function audioMime(filename) {
    const ext = String(filename || '').split('.').pop().toLowerCase();
    return MIME_BY_EXT[ext] || 'audio/mpeg';
  }

  function isAudioFile(file) {
    if (!file) return false;
    if (file.type && file.type.indexOf('audio/') === 0) return true;
    return AUDIO_EXT_RE.test(file.name || '');
  }

  function fallbackInfoFromFile(file) {
    const base = String(file.name || 'Untitled').replace(/\.[^.]+$/, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
    const parts = base.split(/\s+[-–—]\s+/);
    let artist = '';
    let title = base;
    if (parts.length >= 2) {
      artist = parts[0].trim();
      title = parts.slice(1).join(' - ').trim();
    }
    return { title: title || base, artist, album: '', filename: file.name, duration: 0 };
  }

  function getFiniteDuration() {
    const d = Number(audio.duration);
    return Number.isFinite(d) && d > 0 ? d : 0;
  }

  function showToast(message, ms) {
    if (!message) return;
    els.toast.textContent = message;
    els.toast.classList.add('is-on');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => els.toast.classList.remove('is-on'), ms || 3600);
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function waitForAudioMetadata(el, timeoutMs) {
    return new Promise((resolve) => {
      if (el.readyState >= 1) return resolve();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        el.removeEventListener('loadedmetadata', finish);
        el.removeEventListener('error', finish);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(finish, timeoutMs || 2600);
      el.addEventListener('loadedmetadata', finish);
      el.addEventListener('error', finish);
    });
  }

  /* ============================================================
     AUDIO GRAPH + RANGE HELPERS
     ============================================================ */

  async function ensureAudioGraph() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        audioCtx = new AC();
        mediaSource = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.72;
        // Wide 75 dB window: quiet parts stay low and loud peaks do not pin at the top.
        analyser.minDecibels = -90;
        analyser.maxDecibels = -15;
        freqData = new Uint8Array(analyser.frequencyBinCount);
        const nyquist = audioCtx.sampleRate / 2;
        specTopBin = Math.max(4, Math.min(freqData.length - 1, Math.floor(Math.min(16000, nyquist) / nyquist * (freqData.length - 1))));
        outGain = audioCtx.createGain();
        // The analyser sits before the volume gain, so the visualiser always sees the full signal.
        mediaSource.connect(analyser);
        analyser.connect(outGain);
        outGain.connect(audioCtx.destination);
        applyAudioGain();
      } catch (error) {
        console.warn('Audio analyser unavailable:', error.message);
        analyser = null;
        outGain = null;
        freqData = null;
        if (mediaSource && audioCtx) {
          try { mediaSource.connect(audioCtx.destination); } catch (connectError) { /* ignore */ }
        }
        applyAudioGain();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      try { await audioCtx.resume(); } catch (error) { /* sound will still play when possible */ }
    }
  }

  // Loudness is set after the analyser when the graph exists. Before that it goes to the element.
  function applyAudioGain() {
    const target = audio.muted ? 0 : gainFromSlider(sliderVolume());
    if (outGain && audioCtx) {
      audio.volume = 1;
      try { outGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.015); } catch (error) { outGain.gain.value = target; }
    } else {
      audio.volume = target;
    }
  }

  function setRangePct(el, pct) {
    el.style.setProperty('--pct', clamp(pct, 0, 100).toFixed(2) + '%');
  }

  function updateVolumeUI() {
    setRangePct(els.volume, sliderVolume() * 100);
    els.controls.classList.toggle('is-muted', Boolean(audio.muted || sliderVolume() === 0));
  }

  function updateSeekBounds() {
    const dur = (state.track && state.track.duration) || getFiniteDuration() || 0;
    els.seek.max = String(Math.max(0.1, dur));
    els.seek.value = '0';
    setText(els.timeTotal, L.formatClock(dur));
    setText(els.timeCurrent, '0:00');
    els.bottomProgressFill.style.width = '0%';
    lastSeekPct = -1;
  }

  /* ============================================================
     TOP/BOTTOM CHROME + CHIPS
     ============================================================ */

  function setTopTrack(track, mode) {
    setText(els.topArtist, track.artist || 'UNKNOWN ARTIST');
    setText(els.topTitle, track.title || 'UNTITLED');
    setText(els.topMode, mode || 'TYPE IN MOTION');
  }

  function setTopSource(text) {
    if (text) {
      setText(els.topSource, text);
      els.topSource.classList.add('is-on');
    } else {
      els.topSource.classList.remove('is-on');
    }
  }

  function updateLyricChip(kind) {
    els.lyricChip.classList.remove('is-warn', 'is-muted');
    if (kind === 'synced') setText(els.lyricChip, 'SYNCED');
    else if (kind === 'auto') { setText(els.lyricChip, 'AUTO-TIMED'); els.lyricChip.classList.add('is-warn'); }
    else if (kind === 'instrumental') setText(els.lyricChip, 'INSTRUMENTAL');
    else if (kind === 'static') { setText(els.lyricChip, 'STATIC'); els.lyricChip.classList.add('is-muted'); }
    else if (kind === 'none') { setText(els.lyricChip, 'NO LYRICS'); els.lyricChip.classList.add('is-warn'); }
    else setText(els.lyricChip, 'CUSTOM');
  }

  function updateOffsetUI() {
    const label = (state.offset > 0 ? '+' : '') + state.offset.toFixed(1) + 's';
    setText(els.ctlOffset, 'OFFSET ' + label);
    setText(els.panelOffsetValue, label);
  }

  function updateCounter() {
    if (els.app.dataset.view !== 'player') return;
    const total = state.lines.length;
    if (state.currentIndex >= 0 && state.lines[state.currentIndex]) {
      setText(els.lineCounter, pad2(state.currentIndex + 1) + ' / ' + pad2(total));
    } else {
      setText(els.lineCounter, '00 / ' + pad2(total));
    }
  }

  /* ============================================================
     WAVEFORM + ENERGY
     ============================================================ */

  const SPEC_FLOOR = 0.1;
  let specTopBin = 170;

  // One normalized 0..1 level from the live spectrum. frac 0 = bass, frac 1 = treble.
  // The curve leaves room at the top, so bars only reach full height on real peaks.
  function spectrumLevel(frac, power) {
    if (!freqData || !freqData.length) return 0;
    const top = clamp(specTopBin, 4, freqData.length - 1);
    const f = Math.pow(clamp(frac, 0, 1), power || 1.7);
    const bin = clamp(Math.round(1 + f * (top - 1)), 1, top);
    const span = Math.max(1, Math.round(bin * 0.09));
    const end = Math.min(top + 1, bin + span);
    let sum = 0;
    let count = 0;
    for (let b = bin; b < end; b++) { sum += freqData[b] || 0; count++; }
    const v = (count ? sum / count : 0) / 255;
    const shaped = Math.pow(v, 2.1);
    return clamp((shaped - SPEC_FLOOR) / (1 - SPEC_FLOOR), 0, 1);
  }

  function buildWaveform() {
    els.waveform.innerHTML = '';
    bars.length = 0;
    for (let i = 0; i < BAR_COUNT; i++) {
      const bar = document.createElement('i');
      els.waveform.appendChild(bar);
      bars.push(bar);
    }
  }

  function updateEnergy(now, time) {
    let sum = 0;
    let rawBass = 0;
    let rawMid = 0;
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      for (let i = 1; i <= 92 && i < freqData.length; i++) {
        const v = freqData[i] || 0;
        sum += v;
        if (i <= 10) rawBass += v;
        else if (i <= 46) rawMid += v;
      }
      rawBass /= (10 * 255);
      rawMid /= (36 * 255);
    }
    const hasSignal = sum > 650;
    // Use live analyser data for the whole song. A small floor in the waveform
    // keeps it alive in quiet passages without switching to synthetic bars.
    const live = Boolean(state.playing && analyser && freqData);
    state.liveSignal = live;
    state.hasSignal = hasSignal;

    let targetBass = 0;
    let targetLevel = 0;
    if (live) {
      targetBass = clamp(rawBass * 1.12 + rawMid * 0.14, 0, 1);
      targetLevel = clamp(rawMid * 0.85 + rawBass * 0.2, 0, 1);
    } else if (state.playing) {
      const beat = Math.pow(0.5 + 0.5 * Math.sin((time || 0) * 5.25), 2);
      targetBass = 0.2 + 0.32 * beat;
      targetLevel = 0.24 + 0.18 * beat;
    }
    energy.bass += (targetBass - energy.bass) * (targetBass > energy.bass ? 0.4 : 0.13);
    energy.level += (targetLevel - energy.level) * 0.28;
  }

  function updateWaveform(now) {
    for (let i = 0; i < BAR_COUNT; i++) {
      const fraction = i / (BAR_COUNT - 1);
      let target;
      const window = 0.58 + 0.42 * Math.sin(Math.PI * fraction);
      if (state.liveSignal && freqData) {
        target = (0.08 + spectrumLevel(fraction, 1.7) * 0.95) * window;
      } else if (state.playing) {
        const t = state.audioT || 0;
        const beat = 0.5 + 0.5 * Math.sin(t * 5.6 + i * 0.23);
        const wave = 0.5 + 0.5 * Math.sin(t * 1.9 + i * 0.52);
        target = (0.2 + 0.62 * beat * (0.55 + 0.45 * wave)) * window;
      } else {
        target = 0.085 + 0.07 * (0.5 + 0.5 * Math.sin(now / 1000 * 1.9 + i * 0.43));
      }
      target = clamp(target, 0, 1);
      barLevels[i] += (target - barLevels[i]) * (state.playing ? 0.42 : 0.1);
      const h = clamp(0.08 + barLevels[i] * 0.94, 0.08, 1);
      if (Math.abs(h - barLastHeights[i]) > 0.012) {
        bars[i].style.transform = 'scaleY(' + h.toFixed(2) + ')';
        barLastHeights[i] = h;
      }
    }
  }

  /* ============================================================
     TEXT LAYOUT ENGINE
     ============================================================ */

  function rowUnits(words) {
    let total = 0;
    for (let i = 0; i < words.length; i++) {
      if (i > 0) total += 0.2;
      const word = words[i];
      for (const ch of word) {
        if (ch === ' ') total += 0.22;
        else if (/[\u2E80-\u9FFF\uAC00-\uD7AF\u3040-\u30FF]/.test(ch)) total += 1.0;
        else if ('.,:;!|\'`’‘“”'.indexOf(ch) !== -1) total += 0.2;
        else if (ch === 'M' || ch === 'W' || ch === 'm' || ch === 'w') total += 0.74;
        else if (ch === 'I' || ch === '1' || ch === 'i') total += 0.26;
        else if (ch === '♪' || ch === '♫') total += 0.8;
        else total += 0.49;
      }
    }
    return Math.max(0.6, total);
  }

  function scorePartition(rows) {
    const units = rows.map(rowUnits);
    const sum = units.reduce((a, b) => a + b, 0);
    const max = Math.max.apply(null, units);
    const min = Math.min.apply(null, units);
    const avg = sum / rows.length;
    let score = max + (max - min) * 0.36 + (rows.length > 1 ? 0.4 : 0);
    rows.forEach((row, i) => {
      if (row.length === 1) score += 1.7;
      if (units[i] < avg * 0.5) score += 2.0;
    });
    return score;
  }

  function partitionRows(words, count) {
    const n = words.length;
    const k = clamp(count, 1, n);
    if (k === 1) return [words.slice()];
    let best = null;
    let bestScore = Infinity;

    function rec(start, left, acc) {
      if (left === 1) {
        const rows = acc.concat([words.slice(start)]);
        const sc = scorePartition(rows);
        if (sc < bestScore) { bestScore = sc; best = rows; }
        return;
      }
      for (let cut = start + 1; cut <= n - left + 1; cut++) {
        acc.push(words.slice(start, cut));
        rec(cut, left - 1, acc);
        acc.pop();
      }
    }
    rec(0, k, []);
    return best || [words.slice()];
  }

  function chooseRowCount(words, layout, kind) {
    const units = rowUnits(words);
    // Lyrics stack vertically: one word per row, up to the row cap. Shorter rows
    // let the text grow much larger while every word still reads in order.
    if (state.stageW < 560) {
      if (words.length === 1) return 1;
      if (kind === 'title' || kind === 'outro') return clamp(Math.ceil(units / 7), 1, Math.min(words.length, 3));
      return Math.min(words.length, 5);
    }
    if (kind === 'title' || kind === 'outro') {
      if (words.length <= 3 && units <= 16) return 1;
      if (words.length <= 6 && units <= 32) return 2;
      return Math.min(3, words.length);
    }
    if (words.length === 1) return 1;
    if (words.length === 2) return 2;
    return Math.min(words.length, 4);
  }

  // An interlude (instrumental break) gets an empty frame: its palette alternates, no lyric text.
  function interludeVisual(index) {
    let ordinal = 0;
    for (let j = 0; j < index; j++) if (state.lines[j] && state.lines[j].kind === 'interlude') ordinal++;
    const theme = ordinal % 2 === 0 ? 'ink' : 'cyan';
    const palette = buildPalette(state.palette ? state.palette.baseHue : DEFAULT_HUE, theme);
    return { layout: 'center', theme, pos: 'center', rot: 0, seed: (index * 53 + 17) % 997, hue: palette.hue, palette, kind: 'interlude' };
  }

  function chooseVisual(line, seedIndex, prev) {
    if (line.kind === 'interlude') return interludeVisual(seedIndex);
    const words = splitWords(line.text);
    const units = rowUnits(words);
    const seed = hashString(line.text + '|' + seedIndex + '|' + (line.kind || 'line'));
    let layout;
    let theme;

    if (line.kind === 'title') {
      layout = 'hero';
      theme = 'paper';
    } else if (line.kind === 'outro') {
      theme = seed % 2 ? 'ink' : 'cyan';
      if (prev && prev.theme === theme) theme = theme === 'ink' ? 'cyan' : 'ink';
      layout = prev && prev.layout === 'hero' ? 'stack' : 'hero';
    } else {
      let candidates;
      if (words.length <= 2) candidates = ['diagonal', 'right', 'chip', 'hero', 'center', 'stack'];
      else if (words.length >= 7 || units > 36) candidates = ['stack', 'chip', 'center', 'diagonal', 'hero', 'right'];
      else candidates = ['hero', 'stack', 'diagonal', 'chip', 'center', 'right'];
      const pick = (seed + seedIndex) % candidates.length;
      layout = candidates[pick];
      if (prev && prev.layout === layout) layout = candidates[(pick + 1) % candidates.length];
      const shift = state.palette ? state.palette.shift : 0;
      theme = THEME_PATTERN[(seedIndex + shift + (seed % 2)) % THEME_PATTERN.length];
      if (prev && prev.theme === theme) theme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
    }

    let rot = ROT_BY_LAYOUT[layout];
    if (layout === 'diagonal' && seed % 2 === 0) rot = -rot * 0.92;
    if (layout === 'right') rot = seed % 2 ? 2.6 : -2.3;
    if (layout === 'hero') rot = seed % 3 === 0 ? 1.3 : -1.8;

    // Colour comes from the band palette, pulled toward the mood of this line.
    const baseHue = state.palette ? state.palette.baseHue : DEFAULT_HUE;
    let hue = baseHue;
    if (state.palette && state.palette.cover && state.palette.hueB != null) {
      // Colour comes from the cover: most lines use its lead hue, some use its second hue.
      if ((seed + seedIndex) % 3 === 1) hue = state.palette.hueB;
    }
    const palette = buildPalette(hue, theme);

    return {
      layout,
      theme,
      pos: POS_BY_LAYOUT[layout],
      rot,
      seed: seed % 997,
      hue,
      palette
    };
  }

  // Highlight words that carry the line: long, rare, repeated, shouty, emotional or last.
  function applyEmphasis(cls, rows, originalText) {
    for (let r = 0; r < cls.length; r++) {
      for (let w = 0; w < cls[r].length; w++) {
        if (cls[r][w] === 'w-accent') cls[r][w] = 'w-fill';
      }
    }
    const flat = [];
    for (let r = 0; r < rows.length; r++) {
      for (let w = 0; w < rows[r].length; w++) flat.push({ r, w, word: rows[r][w], clean: stripPunctuation(rows[r][w]).toLowerCase() });
    }
    if (flat.length === 0) return;

    const origTokens = String(originalText || '').trim().split(/\s+/).filter(Boolean);
    const counts = {};
    flat.forEach((f) => { counts[f.clean] = (counts[f.clean] || 0) + 1; });
    const lastIdx = flat.length - 1;
    flat.forEach((f, i) => {
      const w = f.clean;
      const tok = origTokens[i] || '';
      const core = stripPunctuation(tok);
      let s = Math.min(w.length, 10) * 0.85;
      if (STOP_WORDS.has(w) || w.length <= 2) s -= 4.5;
      if (POWER_WORDS.has(w)) s += 3.2;
      if (counts[w] > 1) s += 2.6;
      if (i === 0) s += 0.7;
      if (i === lastIdx) s += 1.5;
      if (/[!?]$/.test(tok)) s += 1.3;
      if (i > 0 && core.length > 1 && /[A-Z]/.test(core) && core === core.toUpperCase()) s += 1.6;
      if (/['’]/.test(w)) s += 0.4;
      f.score = s;
    });

    const order = flat.map((_, i) => i).sort((a, b) => flat[b].score - flat[a].score);
    const best = flat[order[0]];
    if (!best || best.score < 1.0) return;
    const maxAccents = flat.length <= 4 ? 1 : 2;
    const picked = [];
    for (let k = 0; k < order.length && picked.length < maxAccents; k++) {
      const idx = order[k];
      const f = flat[idx];
      if (cls[f.r][f.w] === 'w-chip') continue;
      if (f.score < 1.0) continue;
      if (picked.length > 0 && best.score - f.score > 4.2) continue;
      if (picked.length > 0 && f.r === best.r && counts[f.clean] === 1 && flat.length > 4) continue;
      picked.push(idx);
    }
    picked.forEach((idx) => {
      const f = flat[idx];
      cls[f.r][f.w] = 'w-accent';
    });
  }

  function decorateLayout(rows, layout, kind) {
    const Lr = rows.length;
    const cls = rows.map((row) => row.map(() => 'w-fill'));

    function setRow(r, c) {
      if (r < 0 || r >= Lr) return;
      cls[r] = cls[r].map(() => c);
    }
    function set(r, w, c) {
      if (r < 0 || r >= Lr || w < 0 || w >= cls[r].length) return;
      cls[r][w] = c;
    }

    if (layout === 'chip') {
      const chipRow = Lr === 1 ? 0 : 1;
      setRow(chipRow, 'w-chip');
      for (let r = 0; r < Lr; r++) {
        if (r === chipRow) continue;
        if (r === Lr - 1 && Lr >= 3) {
          setRow(r, 'w-outline');
        } else {
          setRow(r, 'w-fill');
          if (r === 0) set(0, rows[0].length - 1, rows[0].length > 1 ? 'w-accent' : 'w-fill');
        }
      }
      return cls;
    }

    if (Lr === 1) {
      setRow(0, 'w-fill');
      const n = rows[0].length;
      if (kind === 'title' || kind === 'outro') {
        if (n >= 2) set(0, n - 1, 'w-outline');
      } else if (n >= 2) {
        set(0, n - 1, 'w-accent');
        if (n >= 5) set(0, Math.floor(n / 2), 'w-fill');
      }
      return cls;
    }

    if (layout === 'hero' || layout === 'center') {
      const n0 = rows[0].length;
      setRow(0, 'w-fill');
      if (n0 >= 2) {
        if (kind === 'title' || layout === 'center') set(0, n0 - 1, 'w-outline');
        else set(0, n0 - 1, 'w-accent');
      } else {
        set(0, 0, layout === 'center' ? 'w-fill' : 'w-accent');
      }
      for (let r = 1; r < Lr; r++) setRow(r, 'w-outline');
      return cls;
    }

    if (layout === 'stack') {
      setRow(0, 'w-fill');
      set(0, rows[0].length - 1, 'w-accent');
      if (Lr === 2) {
        setRow(1, 'w-outline');
      } else {
        setRow(1, 'w-outline');
        setRow(Lr - 1, 'w-fill');
        set(Lr - 1, rows[Lr - 1].length - 1, 'w-accent');
      }
      return cls;
    }

    if (layout === 'diagonal') {
      setRow(0, 'w-fill');
      const n0 = rows[0].length;
      set(0, n0 >= 3 ? 1 : n0 - 1, 'w-accent');
      for (let r = 1; r < Lr; r++) setRow(r, r === Lr - 1 ? 'w-outline' : 'w-fill');
      if (Lr >= 3) set(1, rows[1].length - 1, 'w-accent');
      return cls;
    }

    if (layout === 'right') {
      setRow(0, 'w-fill');
      set(0, 0, 'w-accent');
      for (let r = 1; r < Lr; r++) setRow(r, r === Lr - 1 ? 'w-outline' : 'w-fill');
      return cls;
    }

    for (let r = 1; r < Lr; r++) setRow(r, 'w-outline');
    return cls;
  }

  function decorateRows(rows, layout, kind, originalText) {
    const cls = decorateLayout(rows, layout, kind);
    applyEmphasis(cls, rows, originalText);
    return cls;
  }

  /* ============================================================
     GHOST WORDS, SHAPES, WIPE
     ============================================================ */

  // Copy a live decor word into a short-lived layer that fades out, so the old word
  // never vanishes in one frame when a new scene sets its own ghost.
  function retireGhost(el) {
    if (!el || !el.textContent || !el.parentNode || prefersReducedMotion) return;
    let cur = parseFloat(el.style.opacity);
    let tf = el.style.transform || '';
    try {
      const cs = getComputedStyle(el);
      if (cs) {
        const co = parseFloat(cs.opacity);
        if (Number.isFinite(co)) cur = co;
        if (cs.transform && cs.transform !== 'none') tf = cs.transform;
      }
    } catch (error) { /* ignore */ }
    if (!Number.isFinite(cur) || cur <= 0.02) return;
    const clone = el.cloneNode(false);
    clone.removeAttribute('id');
    clone.classList.add('ghost--out');
    clone.style.cssText = el.style.cssText;
    clone.style.opacity = String(cur);
    clone.style.transform = tf || 'none';
    clone.style.pointerEvents = 'none';
    el.parentNode.insertBefore(clone, el);
    const anim = clone.animate([
      { opacity: cur, transform: tf || 'none', filter: 'blur(0px)' },
      { opacity: 0, transform: (tf ? tf + ' ' : '') + 'translate3d(0, -14px, 0)', filter: 'blur(4px)' }
    ], { duration: 340, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
    const drop = () => { if (clone.parentNode) clone.parentNode.removeChild(clone); };
    anim.onfinish = drop;
    anim.oncancel = drop;
  }

  // Copy a shape into a fading layer before the live shape gets new geometry.
  function retireShape(el) {
    if (!el || !el.parentNode || prefersReducedMotion) return;
    let cs = null;
    try { cs = getComputedStyle(el); } catch (error) { cs = null; }
    if (!cs || cs.display === 'none') return;
    const op = parseFloat(cs.opacity);
    const w = parseFloat(cs.width) || 0;
    if (!(op > 0.02) || w < 1) return;
    const clone = el.cloneNode(false);
    clone.removeAttribute('id');
    clone.classList.add('shape--out');
    clone.style.cssText = el.style.cssText;
    const tf = cs.transform && cs.transform !== 'none' ? cs.transform : '';
    clone.style.opacity = String(op);
    clone.style.transform = tf || 'none';
    clone.style.display = 'block';
    clone.style.width = w + 'px';
    if (cs.height) clone.style.height = cs.height;
    clone.style.pointerEvents = 'none';
    el.parentNode.appendChild(clone);
    const anim = clone.animate([
      { opacity: op, transform: tf || 'none' },
      { opacity: 0, transform: (tf ? tf + ' ' : '') + 'translate3d(0, -10px, 0) scale(.96)' }
    ], { duration: 300, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
    const drop = () => { if (clone.parentNode) clone.parentNode.removeChild(clone); };
    anim.onfinish = drop;
    anim.oncancel = drop;
  }

  function setGhost(key, cfg) {
    const el = key === 'a' ? els.ghost : els.ghost2;
    const prev = state.ghosts[key];
    if (prev && prev.el && prev.el.textContent) retireGhost(prev.el);
    state.ghosts[key] = {
      el,
      text: cfg.text || '',
      x: cfg.x || 0,
      y: cfg.y || 0,
      rot: cfg.rot || 0,
      size: cfg.size || 160,
      opacity: cfg.opacity == null ? 0.9 : cfg.opacity,
      drift: cfg.drift == null ? 14 : cfg.drift,
      phase: cfg.phase || 0,
      speed: cfg.speed || 0.2,
      dur: cfg.dur || ANIM.ghostInMs,
      enterAt: cfg.enterAt == null ? performance.now() : cfg.enterAt
    };
    if (cfg.text) {
      el.textContent = cfg.text;
      el.style.fontSize = cfg.size + 'px';
    } else {
      el.textContent = '';
      el.style.opacity = '0';
    }
  }

  function tickGhosts(now) {
    ['a', 'b'].forEach((key) => {
      const g = state.ghosts[key];
      if (!g) return;
      const el = g.el;
      if (!g.text) { el.style.opacity = '0'; return; }
      const age = clamp((now - g.enterAt) / g.dur, 0, 1);
      const e = 1 - Math.pow(1 - age, 3);
      const t = now / 1000;
      const dx = Math.sin(t * g.speed + g.phase) * g.drift;
      const dy = Math.cos(t * g.speed * 0.77 + g.phase * 1.3) * g.drift * 0.55;
      const scale = 0.94 + 0.06 * e + energy.bass * (key === 'a' ? 0.034 : 0.024);
      const rot = g.rot + (1 - e) * -6 + Math.sin(t * g.speed * 0.5 + g.phase) * 1.15;
      el.style.transform = 'translate3d(' + (g.x + dx).toFixed(1) + 'px, ' + (g.y + dy).toFixed(1) + 'px, 0) rotate(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(4) + ')';
      el.style.opacity = (g.opacity * e).toFixed(3);
      // Motion blur while the ghost word flies in; clear it after so CSS filters take over again.
      const inBlur = (1 - e) * 9;
      el.style.filter = inBlur > 0.08 ? 'blur(' + inBlur.toFixed(2) + 'px)' : '';
    });
  }

  function ghostData(line, visual, words, index) {
    const sw = state.stageW;
    const sh = state.stageH;
    const layout = visual.layout;
    const seed = visual.seed || 0;

    const sorted = words.map((w) => stripPunctuation(w)).filter(Boolean).sort((a, b) => b.length - a.length);
    const primary = sorted[0] || stripPunctuation(line.text) || 'NOISE';
    let secondary = sorted[1];
    if (line.kind === 'title' || line.kind === 'outro') {
      secondary = (state.track && state.track.artist ? state.track.artist.split(/\s+/).slice(0, 2).join(' ') : secondary || 'SIDE A').toUpperCase();
    }
    if (!secondary || secondary === primary) secondary = state.track && state.track.artist ? state.track.artist.split(/\s+/)[0].toUpperCase() : 'NOISE';

    let a = { x: 0, y: 0, size: sh * 0.96, rot: -4 };
    let b = { x: -sw * 0.02, y: -sh * 0.15, size: sh * 0.4, rot: 3 };
    if (layout === 'hero') {
      a = { x: sw * 0.49, y: sh * 0.61, size: sh * 0.98, rot: -4.5 };
      b = { x: -sw * 0.015, y: -sh * 0.15, size: sh * 0.4, rot: 2.5 };
    } else if (layout === 'stack') {
      a = { x: sw * 0.53, y: -sh * 0.16, size: sh * 0.88, rot: 3.0 };
      b = { x: sw * 0.64, y: sh * 0.7, size: sh * 0.36, rot: -2.5 };
    } else if (layout === 'diagonal') {
      a = { x: sw * 0.24, y: sh * 0.48, size: sh * 0.9, rot: -8.0 };
      b = { x: sw * 0.64, y: -sh * 0.15, size: sh * 0.38, rot: 4.0 };
    } else if (layout === 'chip') {
      a = { x: sw * 0.5, y: sh * 0.61, size: sh * 0.96, rot: 3.2 };
      b = { x: -sw * 0.025, y: -sh * 0.15, size: sh * 0.42, rot: -2.5 };
    } else if (layout === 'center') {
      a = { x: -sw * 0.03, y: sh * 0.61, size: sh * 0.94, rot: -3.2 };
      b = { x: sw * 0.71, y: -sh * 0.16, size: sh * 0.4, rot: 4.0 };
    } else if (layout === 'right') {
      a = { x: -sw * 0.045, y: -sh * 0.16, size: sh * 0.94, rot: -4.5 };
      b = { x: sw * 0.07, y: sh * 0.69, size: sh * 0.4, rot: 3.0 };
    }

    return { primary, secondary, a, b };
  }

  function placeSceneGhosts(line, visual, words, index) {
    const now = performance.now();
    const seed = visual.seed || 0;
    const g = ghostData(line, visual, words, index);
    const ms = moveScaleFor(index);
    setGhost('a', {
      text: g.primary, x: g.a.x, y: g.a.y, size: g.a.size, rot: g.a.rot,
      opacity: visual.theme === 'paper' ? 0.95 : 0.9, drift: 15 + (seed % 9),
      phase: (seed % 10) * 0.7, speed: 0.2 + (seed % 5) * 0.014, dur: ANIM.ghostInMs * ms, enterAt: now
    });
    setGhost('b', {
      text: g.secondary, x: g.b.x, y: g.b.y, size: g.b.size, rot: g.b.rot,
      opacity: 0.9, drift: 11 + (seed % 7), phase: 1.7 + (seed % 8) * 0.4,
      speed: 0.16 + (seed % 4) * 0.012, dur: ANIM.ghostInMs * ms, enterAt: now + 50 * ms
    });
  }

  function hideShapes() {
    [els.shapeBar, els.shapeBlock, els.shapeLine].forEach((el) => {
      if (!el) return;
      retireShape(el);
      el.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
      el.style.opacity = '0';
      el.style.width = '0px';
      el.style.display = 'none';
    });
  }

  // The sweep world carries its own ghosts and shapes inside each frame.
  function clearDecorInstant() {
    // Leave fading copies of the live decor, so the hand-off into the sweep world
    // never loses the old ghost words or accent shapes in a single frame.
    ['a', 'b'].forEach((key) => {
      const g = state.ghosts[key];
      if (!g || !g.el) return;
      if (g.el.textContent) retireGhost(g.el);
      g.text = '';
      g.el.textContent = '';
      g.el.style.opacity = '0';
    });
    [els.shapeBar, els.shapeBlock, els.shapeLine].forEach((el) => {
      if (!el) return;
      retireShape(el);
      el.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
      el.style.opacity = '0';
      el.style.width = '0px';
      el.style.height = '0px';
      el.style.display = 'none';
    });
  }

  // Remove fading hand-off layers when the player is reset or goes home.
  function clearOutLayers() {
    if (!els.stage) return;
    els.stage.querySelectorAll('.scene-out').forEach((n) => { if (n.parentNode) n.parentNode.removeChild(n); });
    els.stage.querySelectorAll('.ghost--out, .shape--out').forEach((n) => { if (n.parentNode) n.parentNode.removeChild(n); });
  }

  // Move the scene that is leaving into its own layer and fade it out under the
  // new scene. Every visual keeps a continuous exit instead of vanishing on frame change.
  function retireScene(prevVisual, oldKind) {
    if (!els.scene || !els.stage || !els.scene.children.length) return false;
    const world = state.world;
    const isWorld = Boolean(world && world.viewport && world.viewport.parentNode === els.scene);
    const layer = document.createElement('div');
    layer.className = 'scene-out';
    layer.setAttribute('aria-hidden', 'true');
    if (prevVisual && prevVisual.palette && prevVisual.palette.vars) applyPaletteVars(layer, prevVisual.palette.vars);
    els.stage.insertBefore(layer, els.scene);
    let activeFrame = null;
    if (isWorld) {
      // Keep the camera motion alive while the whole world fades out.
      activeFrame = world.activeFrame;
      state.world = null;
      layer.appendChild(world.viewport);
    } else {
      while (els.scene.firstChild) layer.appendChild(els.scene.firstChild);
    }
    if (prefersReducedMotion) { if (layer.parentNode) layer.parentNode.removeChild(layer); return true; }
    // Text leaves first, so the next scene never has to share the stage with readable old words.
    // The backdrop or cover layer underneath keeps fading on its own for a softer hand-off.
    const fadeTextFast = (nodes, duration) => {
      nodes.forEach((el) => {
        if (!el || !el.animate) return;
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
      });
    };
    let caption = null;
    let dur = 250;
    let frames;
    if (isWorld) {
      dur = 330;
      frames = [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.012)' }];
      if (activeFrame && activeFrame.el) fadeTextFast(Array.from(activeFrame.el.children), 130);
    } else if (oldKind === 'interlude') {
      dur = 480;
      frames = [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.018)' }];
      caption = layer.querySelector('.cover-caption');
    } else if (oldKind === 'title' && layer.querySelector('.title-card')) {
      dur = 300;
      frames = [{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }, { opacity: 0, transform: 'translate3d(0, -1.2%, 0) scale(.99)' }];
      fadeTextFast(Array.from(layer.querySelectorAll('.title-card-name, .scene-caption')), 160);
    } else {
      dur = 250;
      frames = [{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }, { opacity: 0, transform: 'translate3d(0, -1.4%, 0) scale(.986)' }];
      fadeTextFast(Array.from(layer.querySelectorAll('.lyric, .scene-caption')), 130);
    }
    const anim = layer.animate(frames, { duration: dur, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'both' });
    const drop = () => { if (layer.parentNode) layer.parentNode.removeChild(layer); };
    anim.onfinish = drop;
    anim.oncancel = drop;
    if (caption) caption.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, easing: 'ease-out', fill: 'both' });
    return true;
  }

  function placeSceneShapes(visual, instant, animScale) {
    const sw = state.stageW;
    const sh = state.stageH;
    const seed = visual.seed || 0;
    const anim = !instant && !prefersReducedMotion;
    const s = animScale || 1;

    [els.shapeBar, els.shapeBlock, els.shapeLine].forEach((el) => {
      if (!el) return;
      retireShape(el);
      el.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
      el.style.display = 'none';
      el.style.opacity = '0';
      el.style.width = '0px';
    });

    // Small accent bar under the top-left caption
    els.shapeBar.style.display = 'block';
    els.shapeBar.style.left = '52px';
    els.shapeBar.style.top = '62px';
    els.shapeBar.style.width = Math.round(sw * (0.036 + (seed % 3) * 0.012)) + 'px';
    els.shapeBar.style.height = '5px';
    els.shapeBar.style.opacity = '1';
    if (anim) {
      els.shapeBar.animate([
        { transform: 'scaleX(0)', filter: 'blur(7px)' },
        { transform: 'scaleX(1)', filter: 'blur(0px)' }
      ], { duration: ANIM.cut.barDur * s, delay: ANIM.cut.barDelay * s, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    } else {
      els.shapeBar.style.transform = 'scaleX(1)';
    }

    // Outline block in some layouts
    if (visual.layout === 'center' || visual.layout === 'chip' || visual.layout === 'diagonal') {
      const size = Math.round(sh * (0.115 + (seed % 3) * 0.018));
      els.shapeBlock.style.display = 'block';
      els.shapeBlock.style.width = size + 'px';
      els.shapeBlock.style.height = size + 'px';
      els.shapeBlock.style.left = Math.round(sw * (0.77 - (seed % 3) * 0.028)) + 'px';
      els.shapeBlock.style.top = Math.round(sh * (0.2 + (seed % 4) * 0.085)) + 'px';
      els.shapeBlock.style.transform = 'rotate(' + ((seed % 2 ? 1 : -1) * (6 + (seed % 7))) + 'deg)';
      els.shapeBlock.style.opacity = '0.45';
      if (anim) {
        els.shapeBlock.animate([
          { opacity: 0, transform: 'rotate(0deg) scale(.8)', filter: 'blur(9px)' },
          { opacity: 0.45, transform: els.shapeBlock.style.transform + ' scale(1)', filter: 'blur(0px)' }
        ], { duration: ANIM.cut.blockDur * s, delay: ANIM.cut.blockDelay * s, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
      }
    }
  }

  function cutStyleFor(line, index) {
    if (!line || line.kind === 'title' || line.kind === 'interlude' || prefersReducedMotion) return 'cut';
    const base = hashString((line.text || '') + '|' + index + '|cut');
    return CUT_STYLES[Math.abs(base + index * 7) % CUT_STYLES.length];
  }

  function resetWipeSurface() {
    els.wipe.style.background = '';
    els.wipe.style.transform = '';
    els.wipe.style.clipPath = '';
  }

  function cancelWipeFlash() {
    els.wipe.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.flash.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.wipe.style.opacity = '0';
    els.flash.style.opacity = '0';
    resetWipeSurface();
  }

  function triggerCut(cutStyle, visual, animScale, softFlip) {
    if (cutStyle === 'cut' || cutStyle === 'slice') {
      if (!softFlip) {
        triggerWipe((visual.seed || 0) + (cutStyle === 'slice' ? 1 : 0), animScale);
        if (cutStyle === 'cut') emitStageBurst(visual, animScale);
        return;
      }
      // A dark/light flip never shows the full-colour wipe. It uses only a soft flash.
      cancelWipeFlash();
      if (cutStyle === 'cut') emitStageBurst(visual, animScale);
      if (prefersReducedMotion) return;
      const flipScale = animScale || 1;
      els.flash.animate([{ opacity: 0 }, { opacity: 0.2 }, { opacity: 0 }], { duration: 240 * flipScale, easing: 'ease-out' });
      return;
    }
    cancelWipeFlash();
    if (prefersReducedMotion) return;
    const s = animScale || 1;
    if (cutStyle === 'band') {
      // A thick colour band sweeps across the stage once. It is softer over a dark/light flip.
      const forward = (visual.seed || 0) % 2 === 0;
      const bandAlpha = softFlip ? 0.55 : 1;
      const frames = forward
        ? [{ clipPath: 'inset(0 100% 0 0)', opacity: bandAlpha }, { clipPath: 'inset(0 58% 0 28%)', opacity: bandAlpha, offset: 0.5 }, { clipPath: 'inset(0 0 0 100%)', opacity: bandAlpha }]
        : [{ clipPath: 'inset(0 0 0 100%)', opacity: bandAlpha }, { clipPath: 'inset(0 28% 0 58%)', opacity: bandAlpha, offset: 0.5 }, { clipPath: 'inset(0 100% 0 0)', opacity: bandAlpha }];
      els.wipe.animate(frames, { duration: 340 * s, easing: 'cubic-bezier(.7,0,.3,1)' });
      els.flash.animate([{ opacity: 0 }, { opacity: 0.14 }, { opacity: 0 }], { duration: 240 * s, easing: 'ease-out' });
    } else if (cutStyle === 'glint') {
      // A soft diagonal light bar sweeps across the text once.
      const forward = (visual.seed || 0) % 2 === 0;
      const alpha = softFlip ? 0.34 : 0.5;
      els.wipe.style.background = 'linear-gradient(112deg, transparent 36%, rgba(255,255,255,' + alpha + ') 50%, transparent 64%)';
      els.wipe.style.opacity = '1';
      const a = els.wipe.animate(forward ? [
        { transform: 'translate3d(-115%, 0, 0)', opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: 'translate3d(115%, 0, 0)', opacity: 1, offset: 1 }
      ] : [
        { transform: 'translate3d(115%, 0, 0)', opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: 'translate3d(-115%, 0, 0)', opacity: 1, offset: 1 }
      ], { duration: 420 * s, easing: 'cubic-bezier(.3,0,.2,1)' });
      emitStageBurst(visual, animScale, 0.55);
      const clearGlint = () => {
        // A newer wipe or cut owns the surface now; leave it alone.
        if (els.wipe.getAnimations().some((x) => x !== a)) return;
        els.wipe.style.opacity = '0';
        resetWipeSurface();
      };
      a.onfinish = clearGlint;
      a.oncancel = clearGlint;
      els.flash.animate([{ opacity: 0 }, { opacity: 0.14 }, { opacity: 0 }], { duration: 230 * s, easing: 'ease-out' });
    } else if (cutStyle === 'punch') {
      emitStageBurst(visual, animScale, 0.7);
      els.scene.animate([{ transform: 'scale(1.055)' }, { transform: 'scale(1)' }], { duration: 300 * s, easing: 'cubic-bezier(.16,1,.3,1)' });
      els.flash.animate([{ opacity: 0 }, { opacity: 0.18 }, { opacity: 0 }], { duration: 220 * s, easing: 'ease-out' });
    } else if (cutStyle === 'curtain') {
      els.flash.animate([{ opacity: 0 }, { opacity: 0.16 }, { opacity: 0 }], { duration: 250 * s, easing: 'ease-out' });
    } else if (cutStyle === 'unfold') {
      els.flash.animate([{ opacity: 0 }, { opacity: 0.13 }, { opacity: 0 }], { duration: 230 * s, easing: 'ease-out' });
    } else if (cutStyle === 'rise') {
      els.flash.animate([{ opacity: 0 }, { opacity: 0.14 }, { opacity: 0 }], { duration: 230 * s, easing: 'ease-out' });
    } else {
      emitStageBurst(visual, animScale, 0.65);
      const peak = cutStyle === 'snap' ? 0.4 : 0.24;
      els.flash.animate([{ opacity: 0 }, { opacity: peak }, { opacity: 0 }], { duration: (cutStyle === 'snap' ? 170 : 230) * s, easing: 'ease-out' });
    }
  }

  function triggerWipe(seed, animScale) {
    els.wipe.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.flash.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.wipe.style.opacity = '0';
    els.flash.style.opacity = '0';
    resetWipeSurface();
    if (prefersReducedMotion) return;
    const s = animScale || 1;
    const vertical = seed % 2 === 0;
    const forward = seed % 4 < 2;
    let enterFrom;
    let exitTo;
    if (vertical) {
      enterFrom = forward ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)';
      exitTo = forward ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)';
    } else {
      enterFrom = forward ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
      exitTo = forward ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    }
    els.wipe.animate([
      { clipPath: enterFrom, opacity: 1, offset: 0 },
      { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: 0.46 },
      { clipPath: exitTo, opacity: 1, offset: 1 }
    ], { duration: ANIM.wipeDur * s, easing: 'cubic-bezier(.76,0,.24,1)' });
    els.flash.animate([
      { opacity: 0, offset: 0 },
      { opacity: 0.34, offset: 0.22 },
      { opacity: 0, offset: 1 }
    ], { duration: ANIM.flashDur * s, easing: 'ease-out' });
  }

  /* ============================================================
     SCENE RENDERING + ANIMATION
     ============================================================ */

  function placeholderLine() {
    const track = state.track || {};
    return { text: track.title || 'Loading', kind: 'title', artist: track.artist || '', start: 0, end: 1 };
  }

  function setBackground(visual, prevVisual, instant, animScale, forceFade) {
    const s = animScale || 1;
    const newBg = (visual.palette && visual.palette.bg) || THEME_BG[visual.theme] || THEME_BG.paper;
    const oldBg = prevVisual ? ((prevVisual.palette && prevVisual.palette.bg) || THEME_BG[prevVisual.theme] || THEME_BG.paper) : newBg;
    els.bgPrev.style.background = oldBg;
    els.bgCurrent.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.bgCurrent.style.background = newBg;
    els.bgCurrent.style.clipPath = 'inset(0 0 0 0)';
    els.bgCurrent.style.opacity = '1';
    if (!instant && state.hasScene && prevVisual && oldBg !== newBg && !prefersReducedMotion) {
      const darkFlip = (prevVisual.theme === 'ink') !== (visual.theme === 'ink');
      const themeChanged = prevVisual.theme !== visual.theme;
      if (forceFade || darkFlip || !themeChanged) {
        // A dark/light flip never snaps. The new background fades in over the old one through the middle tone.
        els.bgCurrent.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: ANIM.bgFadeDur * s,
          easing: 'cubic-bezier(.4,0,.2,1)'
        });
      } else {
        const dir = (state.renderCount + (visual.seed || 0)) % 4;
        const from = dir === 0 ? 'inset(0 0 100% 0)' : dir === 1 ? 'inset(0 0 0 100%)' : dir === 2 ? 'inset(100% 0 0 0)' : 'inset(0 100% 0 0)';
        els.bgCurrent.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }], {
          duration: ANIM.bgClipDur * s,
          easing: 'cubic-bezier(.72,0,.2,1)'
        });
      }
    }
  }

  function buildLyricInto(host, line, visual, index, total, opts) {
    opts = opts || {};
    const placeholder = Boolean(opts.placeholder);
    if (line.kind === 'interlude' || !String(line.text || '').trim()) {
      // Empty frame for an instrumental break: no lyric text, no rule.
      const emptyLyric = document.createElement('div');
      emptyLyric.className = 'lyric lyric--empty';
      emptyLyric.dataset.pos = visual.pos;
      emptyLyric.dataset.layout = visual.layout;
      const emptyRule = document.createElement('span');
      emptyRule.className = 'rule';
      emptyRule.style.display = 'none';
      emptyLyric.appendChild(emptyRule);
      host.appendChild(emptyLyric);
      return { lyricEl: emptyLyric, ruleEl: emptyRule, rowEls: [], wordEls: [], words: [] };
    }
    const words = splitWords(line.text);
    const rowCount = chooseRowCount(words, visual.layout, line.kind || 'line');
    const rows = partitionRows(words, rowCount);
    const scales = rows.map((_, r) => ROW_SCALES[Math.min(r, ROW_SCALES.length - 1)]);
    const sw = state.stageW;
    const sh = state.stageH;
    const narrow = sw < 560;

    const fitW = sw * (visual.layout === 'diagonal' ? 0.8 : 0.84);
    const chipRow = visual.layout === 'chip' ? (rows.length === 1 ? 0 : 1) : -1;
    let maxUnits = 0;
    rows.forEach((row, r) => {
      let units = rowUnits(row) + (r === chipRow ? 0.22 : 0);
      units *= scales[r];
      if (units > maxUnits) maxUnits = units;
    });
    const sumScale = scales.reduce((a, b) => a + b, 0);
    const heightFactor = rows.length === 1
      ? (line.kind === 'title' || line.kind === 'outro' ? 0.66 : 0.55)
      : (visual.layout === 'diagonal' ? 0.385 : (visual.layout === 'stack' ? 0.4 : 0.415));
    const heightFit = (sh * 0.78) / (sumScale * 0.82 + 0.17);
    let fontSize = Math.floor(Math.min(fitW / Math.max(maxUnits, 1), heightFit, sh * heightFactor));
    fontSize = Math.max(narrow ? 16 : 32, fontSize);

    const lyric = document.createElement('div');
    lyric.className = 'lyric';
    lyric.dataset.pos = visual.pos;
    lyric.dataset.layout = visual.layout;
    lyric.style.setProperty('--line-size', fontSize + 'px');
    lyric.style.setProperty('--rot', ((visual.rot || 0) * (narrow ? 0.35 : 1)) + 'deg');
    lyric.style.setProperty('--bass', '0');
    lyric.style.setProperty('--swell', '0');
    lyric.style.setProperty('--tilt', '0deg');
    lyric.style.setProperty('--drift-y', '0px');
    lyric.style.setProperty('--drift-x', '0px');

    const wordClasses = decorateRows(rows, visual.layout, line.kind || 'line', line.text);
    const rowEls = [];
    const wordEls = [];

    rows.forEach((rowWords, r) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'row' + (r === 0 ? '' : ' row--s' + Math.min(r + 1, 6));
      if (r === chipRow) rowEl.classList.add('row--chip');

      let ml = 0;
      if (visual.layout === 'diagonal' && visual.pos === 'center') ml = [-3.5, 9, 2, -6][r] || 0;
      else if (visual.layout === 'stack') ml = [0, 9, 4, 0][r] || 0;
      else if (visual.layout === 'hero' && r > 0) ml = [0, 5, 1, 0][r] || 0;
      else if (visual.layout === 'chip' && r === chipRow) ml = rows.length > 1 ? 3.5 : 0;
      else if (visual.layout === 'right') ml = [8, -2, 5, 0][r] || 0;
      if (ml) rowEl.style.marginLeft = (narrow ? ml * 0.25 : ml) + '%';

      rowWords.forEach((word, wi) => {
        const span = document.createElement('span');
        span.className = 'word ' + wordClasses[r][wi];
        span.textContent = word;
        rowEl.appendChild(span);
        wordEls.push(span);
      });
      rowEls.push(rowEl);
      lyric.appendChild(rowEl);
    });

    const ruleEl = document.createElement('span');
    ruleEl.className = 'rule';
    lyric.appendChild(ruleEl);

    host.appendChild(lyric);

    function layoutRule() {
      // offsetWidth measures the layout width without camera-frame transforms.
      const contentW = Math.max.apply(null, rowEls.map((el) => Math.max(el.offsetWidth || 0, el.scrollWidth || 0)).concat([0]));
      const factor = RULE_FACTORS[visual.layout] || 0.65;
      const ruleW = Math.max(0, Math.min(lyric.clientWidth, contentW * factor));
      const ruleTop = Math.round(fontSize * 0.105);
      ruleEl.style.width = ruleW + 'px';
      ruleEl.style.top = 'calc(100% + ' + ruleTop + 'px)';
      if (visual.pos === 'center') ruleEl.style.left = Math.max(0, (lyric.clientWidth - ruleW) / 2) + 'px';
      else if (visual.pos === 'right') ruleEl.style.left = Math.max(0, lyric.clientWidth - ruleW) + 'px';
      else ruleEl.style.left = '0px';
      if (ruleW < 20) ruleEl.style.display = 'none';
    }

    // Measure the real rows and shrink the font until every row stays inside the stage.
    // This runs for every stage size, so wide views never cut words off at the sides.
    function fitRows() {
      if (lyric.isConnected === false) return;
      const sidePad = sw * (narrow ? 0.075 : (visual.layout === 'diagonal' ? 0.1 : 0.088));
      const safeW = Math.max(40, sw - sidePad * 2);
      // Reserve room for lyric tilt, bass swell and the tilted camera frames in the sweep world.
      const reserve = narrow ? 0.96 : 0.9;
      for (let pass = 0; pass < 8; pass++) {
        const lyricW = lyric.clientWidth || sw * 0.87;
        const lyricLeft = visual.pos === 'right' ? sw * 0.066 : (visual.pos === 'center' ? sw * 0.065 : sw * 0.064);
        let ratio = 1;
        rowEls.forEach((el) => {
          let cs = null;
          try { cs = getComputedStyle(el); } catch (error) { /* ignore */ }
          const ml = cs ? (parseFloat(cs.marginLeft) || 0) : 0;
          const mr = cs ? (parseFloat(cs.marginRight) || 0) : 0;
          // scrollWidth also sees text that a max-width (chip) row lets overflow.
          const w = Math.max(el.offsetWidth || 0, el.scrollWidth || 0, 1);
          let allowed;
          if (visual.pos === 'right') {
            const rowRight = lyricLeft + lyricW - mr;
            allowed = rowRight - (sidePad + sw * 0.012);
          } else if (visual.pos === 'center') {
            allowed = safeW - ml - mr;
          } else {
            const rowLeft = lyricLeft + ml;
            allowed = (sw - sidePad - sw * 0.012) - rowLeft;
          }
          const target = allowed * reserve;
          if (target < w) ratio = Math.min(ratio, target / w);
        });
        if (ratio >= 0.995) break;
        const next = Math.max(narrow ? 12 : 24, Math.floor(fontSize * ratio));
        if (next >= fontSize) break;
        fontSize = next;
        lyric.style.setProperty('--line-size', fontSize + 'px');
      }
      layoutRule();
    }
    fitRows();
    // Re-fit when the display font finishes loading or the next frame settles.
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(fitRows).catch(() => {});
    }
    requestAnimationFrame(fitRows);

    layoutRule();

    return { lyricEl: lyric, ruleEl, rowEls, wordEls, words };
  }

  /* ---------- interlude cover art ---------- */

  const coverColorCache = new Map();

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return { h: h * 60, s, l };
  }

  function applyCoverColors(el, entry) {
    if (!el || !entry) return;
    if (entry.a) el.style.setProperty('--cover-a', entry.a);
    if (entry.b) el.style.setProperty('--cover-b', entry.b);
  }

  // Pull an average colour and an accent colour out of the cover image.
  // If the browser blocks canvas reading, the CSS fallback colours stay in place.
  function coverColorsFor(url) {
    const cached = coverColorCache.get(url);
    if (cached) return cached;
    const entry = { ready: false, a: '', b: '', hueA: null, hueB: null, targets: [], listeners: [] };
    coverColorCache.set(url, entry);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 24;
        c.height = 24;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, 24, 24);
        const px = g.getImageData(0, 0, 24, 24).data;
        let ar = 0, ag = 0, ab = 0, n = 0;
        for (let i = 0; i < px.length; i += 4) {
          ar += px[i]; ag += px[i + 1]; ab += px[i + 2]; n++;
        }
        if (!n) return;
        ar /= n; ag /= n; ab /= n;
        let br = ar, bg = ag, bb = ab, bestScore = -1;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], gg = px[i + 1], b = px[i + 2];
          const dist = Math.hypot(r - ar, gg - ag, b - ab) / 255;
          const mx = Math.max(r, gg, b);
          const sat = mx > 0 ? (mx - Math.min(r, gg, b)) / mx : 0;
          const score = dist * (0.5 + sat);
          if (score > bestScore) { bestScore = score; br = r; bg = gg; bb = b; }
        }
        const rgb = (r, gg, b) => 'rgb(' + Math.round(r) + ', ' + Math.round(gg) + ', ' + Math.round(b) + ')';
        entry.a = rgb(ar, ag, ab);
        entry.b = rgb(br, bg, bb);
        // Theme hues: the lead hue is the most colourful pixel, the second is the average colour.
        const avgHsl = rgbToHsl(ar, ag, ab);
        const accHsl = rgbToHsl(br, bg, bb);
        if (accHsl.s > 0.1 || avgHsl.s > 0.08) {
          entry.hueA = Math.round(accHsl.s > 0.12 ? accHsl.h : avgHsl.h) % 360;
          entry.hueB = (avgHsl.s > 0.12 && Math.abs(avgHsl.h - entry.hueA) > 16)
            ? Math.round(avgHsl.h) % 360
            : (entry.hueA + 32) % 360;
        }
        entry.ready = true;
        entry.targets.forEach((el) => applyCoverColors(el, entry));
        entry.targets.length = 0;
        entry.listeners.forEach((fn) => { try { fn(entry); } catch (error) { /* ignore */ } });
      } catch (error) { /* cover colours blocked: keep the palette fallback */ }
    };
    img.src = url;
    return entry;
  }

  // Interlude frame: the cover sits as a rounded card over a large, heavily
  // blurred copy of the same cover that fills the frame as the background.
  // The cover flies between the Papercut sidebar slot and this center spot.
  function buildCoverInto(host, visual, index) {
    const url = state.track && state.track.artwork;
    if (!url) return null;
    const sw = state.stageW;
    const sh = state.stageH;
    const cover = document.createElement('div');
    cover.className = 'cover-scene';
    cover.dataset.index = String(index);
    cover.setAttribute('aria-hidden', 'true');
    const wideCover = sw >= 640;
    const size = Math.round(wideCover ? Math.min(sw * 0.44, sh * 0.50) : Math.min(sw * 0.74, sh * 0.60));
    cover.style.setProperty('--cover-size', size + 'px');
    const titleSize = Math.round(clamp(Math.min(sw * 0.058, sh * 0.082), 18, 52));
    cover.style.setProperty('--cover-title-size', titleSize + 'px');
    cover.style.setProperty('--cover-caption-max', Math.round(Math.min(sw * (wideCover ? 0.62 : 0.86), 820)) + 'px');
    const seed = visual.seed || 0;
    const rot = ((seed % 3) - 1) * 1.5 + (seed % 2 ? -1.1 : 1.1);
    cover.style.setProperty('--cover-rot', rot.toFixed(2) + 'deg');
    cover.style.setProperty('--cover-img', 'url("' + String(url).replace(/"/g, '%22').replace(/\\/g, '%5C') + '")');

    const title = String((state.track && state.track.title) || '').trim();
    const artist = String((state.track && state.track.artist) || '').trim();
    const ambient = document.createElement('div');
    ambient.className = 'cover-ambient';
    const wash = document.createElement('div');
    wash.className = 'cover-wash';

    const poster = document.createElement('div');
    poster.className = 'cover-poster';
    const art = document.createElement('div');
    art.className = 'cover-art';
    poster.appendChild(art);
    // Song name and artist under the cover, shown during instrumental breaks.
    if (title) {
      const caption = document.createElement('div');
      caption.className = 'cover-caption';
      const titleEl = document.createElement('div');
      titleEl.className = 'cover-title';
      titleEl.textContent = title;
      caption.appendChild(titleEl);
      if (artist) {
        const subEl = document.createElement('div');
        subEl.className = 'cover-sub';
        subEl.textContent = artist;
        caption.appendChild(subEl);
      }
      poster.appendChild(caption);
    }
    const vignette = document.createElement('div');
    vignette.className = 'cover-vignette';
    cover.appendChild(ambient);
    cover.appendChild(wash);
    cover.appendChild(poster);
    cover.appendChild(vignette);
    host.appendChild(cover);

    const entry = coverColorsFor(url);
    if (entry.ready) applyCoverColors(cover, entry);
    else entry.targets.push(cover);
    return cover;
  }

  function setSideBreak(on) {
    const side = $('pcx-sidebar');
    if (side) side.classList.toggle('is-break', Boolean(on));
  }

  // Where the center cover rests and where the sidebar cover slot sits, in flight-layer pixels.
  // The flight layer and sidebar slot exist only in the Spicetify extension.
  function coverFlightInfo(coverEl) {
    const flight = $('pcx-flight');
    const slot = $('pcx-side-art-slot');
    if (!flight || !slot) return null;
    const fr = flight.getBoundingClientRect();
    const sr = els.stage.getBoundingClientRect();
    const ar = slot.getBoundingClientRect();
    if (!fr.width || !fr.height || ar.width < 24 || ar.height < 24) return null;
    const cs = getComputedStyle(coverEl);
    const size = parseFloat(cs.getPropertyValue('--cover-size')) || 300;
    const rot = parseFloat(cs.getPropertyValue('--cover-rot')) || 0;
    // .cover-scene is inset -14% and the poster sits at 46% of its height.
    const restY = 0.46 * 1.28 - 0.14;
    const center = {
      x: sr.left - fr.left + sr.width * 0.50,
      y: sr.top - fr.top + sr.height * restY,
      size: size,
      rot: rot
    };
    const side = {
      x: ar.left + ar.width / 2 - fr.left,
      y: ar.top + ar.height / 2 - fr.top,
      size: Math.min(ar.width, ar.height),
      rot: 0
    };
    return { flight: flight, center: center, side: side, scale: side.size / center.size };
  }

  function createFlyCover(info) {
    const el = document.createElement('div');
    el.className = 'pc-fly-cover';
    el.setAttribute('aria-hidden', 'true');
    const url = String((state.track && state.track.artwork) || '');
    if (url) el.style.backgroundImage = 'url("' + url.replace(/"/g, '%22').replace(/\\/g, '%5C') + '")';
    el.style.width = info.center.size + 'px';
    el.style.height = info.center.size + 'px';
    info.flight.appendChild(el);
    return el;
  }

  function flyTransform(info, x, y, scale, rot) {
    const half = info.center.size / 2;
    // Keep sub-pixel positions: the landing clone must sit on the exact same pixel
    // grid as the real cover, or the hand-off shows a thin edge shift.
    return 'translate3d(' + (x - half).toFixed(2) + 'px, ' + (y - half).toFixed(2) + 'px, 0) rotate(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(5) + ')';
  }

  function cancelAnims(el) {
    if (!el) return;
    el.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
  }

  let flightSeq = 0;

  function removeCoverFlight(clearSideBreak) {
    flightSeq++;
    const fly = state.coverFly;
    state.coverFly = null;
    if (fly) {
      if (fly.anim) {
        fly.anim.onfinish = null;
        fly.anim.oncancel = null;
        try { fly.anim.cancel(); } catch (error) { /* ignore */ }
      }
      if (fly.el && fly.el.parentNode) fly.el.parentNode.removeChild(fly.el);
    }
    // Also drop any cover that is still fading out after its landing.
    const flight = $('pcx-flight');
    if (flight) { while (flight.firstChild) flight.removeChild(flight.firstChild); }
    if (clearSideBreak) setSideBreak(false);
  }

  // Interlude entrance: the sidebar cover lifts out of its slot and flies to the
  // center. The sidebar shows a soft placeholder until the cover returns.
  function animateCoverIn(coverEl, animScale) {
    if (!coverEl || prefersReducedMotion) return;
    const s = animScale || 1;
    const ambient = coverEl.querySelector('.cover-ambient');
    const wash = coverEl.querySelector('.cover-wash');
    const vignette = coverEl.querySelector('.cover-vignette');
    const poster = coverEl.querySelector('.cover-poster');
    if (wash) wash.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 640 * s, easing: 'ease-out', fill: 'both' });
    if (ambient) ambient.animate([{ opacity: 0 }, { opacity: 0.9 }], { duration: 820 * s, easing: 'ease-out', fill: 'both' });
    if (vignette) vignette.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 740 * s, easing: 'ease-out', fill: 'both' });
    if (!poster) return;
    const art = poster.querySelector('.cover-art');
    const caption = poster.querySelector('.cover-caption');
    const info = coverFlightInfo(coverEl);
    if (!info) {
      // Desktop app (no sidebar slot): the cover fades and lifts into the center.
      cancelAnims(poster);
      poster.animate([
        { opacity: 0, transform: 'translate(-50%, -50%) rotate(calc(var(--cover-rot) - 5deg)) scale(1.07)', filter: 'blur(12px)' },
        { opacity: 1, transform: 'translate(-50%, -50%) rotate(var(--cover-rot)) scale(1)', filter: 'blur(0px)' }
      ], { duration: Math.max(620, Math.round(760 * s)), delay: 70 * s, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
      if (caption) {
        cancelAnims(caption);
        caption.style.opacity = '';
        caption.animate([
          { opacity: 0, transform: 'translate3d(-50%, 14px, 0)' },
          { opacity: 1, transform: 'translate3d(-50%, 0px, 0)' }
        ], { duration: 480 * s, delay: 420 * s, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
      }
      return;
    }
    removeCoverFlight(false);
    setSideBreak(true);
    cancelAnims(poster);
    cancelAnims(art);
    cancelAnims(caption);
    if (art) art.style.opacity = '0';
    if (caption) caption.style.opacity = '0';
    const token = ++flightSeq;
    const el = createFlyCover(info);
    const c = info.center;
    const sd = info.side;
    const sc = clamp(info.scale, 0.18, 1.05);
    const rot = c.rot;
    const dur = Math.max(900, Math.round(1020 * clamp(s, 0.9, 1)));
    const anim = el.animate([
      { transform: flyTransform(info, sd.x, sd.y, sc, 0), borderRadius: '8px', offset: 0 },
      { transform: flyTransform(info, sd.x - 4, sd.y - 6, sc * 1.018, 0.5), borderRadius: '9.5px', offset: 0.14 },
      { transform: flyTransform(info, sd.x + (c.x - sd.x) * 0.55, sd.y + (c.y - sd.y) * 0.55 - 16, sc + (1 - sc) * 0.52, rot * 0.42), borderRadius: '13px', offset: 0.58 },
      { transform: flyTransform(info, c.x - 2, c.y - 6, 1.012, rot - 0.5), borderRadius: '17px', offset: 0.88 },
      { transform: flyTransform(info, c.x, c.y, 1, rot), borderRadius: '18px', offset: 1 }
    ], { duration: dur, easing: 'cubic-bezier(.4,.06,.2,1)', fill: 'both' });
    state.coverFly = { token: token, dir: 'in', el: el, anim: anim };
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (flightSeq !== token || !state.coverFly || state.coverFly.token !== token) return;
      state.coverFly = null;
      if (!coverEl.isConnected) { if (el.parentNode) el.parentNode.removeChild(el); return; }
      // Reveal the real cover first, then drop the clone of the exact same size and
      // place in the same frame, so the handoff never blinks.
      if (art) art.style.opacity = '1';
      if (caption) {
        caption.style.opacity = '';
        cancelAnims(caption);
        caption.animate([
          { opacity: 0, transform: 'translate3d(-50%, 14px, 0)' },
          { opacity: 1, transform: 'translate3d(-50%, 0px, 0)' }
        ], { duration: 460, delay: 60, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
      }
      // Melt the clone onto the real cover, which is already in the same place.
      if (prefersReducedMotion) { if (el.parentNode) el.parentNode.removeChild(el); return; }
      const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
      const drop = () => { if (el.parentNode) el.parentNode.removeChild(el); };
      fade.onfinish = drop;
      fade.oncancel = drop;
    };
    anim.onfinish = finish;
    anim.oncancel = () => { if (el.parentNode) el.parentNode.removeChild(el); };
    setTimeout(finish, dur + 90);
  }

  // The interlude is over: the cover flies from the center back into the sidebar
  // slot. The next lyric enters at once under this flight; the sidebar placeholder
  // clears when the cover lands.
  function animateCoverReturn(coverEl) {
    if (!coverEl) { setSideBreak(false); return; }
    const info = coverFlightInfo(coverEl);
    if (prefersReducedMotion || !info) { removeCoverFlight(false); setSideBreak(false); return; }
    removeCoverFlight(false);
    const poster = coverEl.querySelector('.cover-poster');
    const art = poster ? poster.querySelector('.cover-art') : null;
    if (art) { cancelAnims(art); art.style.opacity = '0'; }
    const token = ++flightSeq;
    const el = createFlyCover(info);
    const c = info.center;
    const sd = info.side;
    const sc = clamp(info.scale, 0.18, 1.05);
    const rot = c.rot;
    const dur = INTERLUDE_RETURN_MS;
    const anim = el.animate([
      { transform: flyTransform(info, c.x, c.y, 1, rot), borderRadius: '18px', offset: 0 },
      { transform: flyTransform(info, c.x - 3, c.y - 6, 1.018, rot + 0.8), borderRadius: '17.5px', offset: 0.16 },
      { transform: flyTransform(info, c.x + (sd.x - c.x) * 0.5, c.y + (sd.y - c.y) * 0.5 - 14, 1 - (1 - sc) * 0.48, rot * 0.35), borderRadius: '14px', offset: 0.56 },
      { transform: flyTransform(info, sd.x, sd.y, sc, 0), borderRadius: '8px', offset: 1 }
    ], { duration: dur, easing: 'cubic-bezier(.34,.32,.2,1)', fill: 'both' });
    state.coverFly = { token: token, dir: 'out', el: el, anim: anim };
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (flightSeq !== token || !state.coverFly || state.coverFly.token !== token) return;
      state.coverFly = null;
      // The sidebar cover is already sharp under the clone. Clear the placeholder
      // at once, then melt the clone onto the sharp cover over a short fade.
      setSideBreak(false);
      if (prefersReducedMotion) { if (el.parentNode) el.parentNode.removeChild(el); return; }
      const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
      const drop = () => { if (el.parentNode) el.parentNode.removeChild(el); };
      fade.onfinish = drop;
      fade.oncancel = drop;
    };
    anim.onfinish = finish;
    setTimeout(finish, dur + 90);
  }

  /* ---------- cover + song name title card (start and end of every song) ---------- */

  // One fixed title size for every song and both ends of a song. The cover size,
  // cover place and title size never change during a song switch.
  function titleFontSizeFor(sw, sh) {
    return Math.round(clamp(Math.min(sw * 0.098, sh * 0.082), 22, 56));
  }

  function planTitleRows(words, fontSize, room) {
    const list = words.length ? words : ['OUTRO'];
    const maxRows = Math.min(Math.max(1, list.length), 4);
    let best = null;
    for (let k = 1; k <= maxRows; k++) {
      const rows = partitionRows(list, k);
      best = rows;
      const widest = Math.max.apply(null, rows.map((row) => rowUnits(row) * fontSize * 0.92));
      if (widest <= room) return rows;
    }
    return best || [list.slice()];
  }

  // Read the title card that is on screen now, so the next song can move its letters.
  function captureTitleCardInfo() {
    const info = {
      title: state.track ? (state.track.title || '') : '',
      artwork: state.track ? (state.track.artwork || '') : '',
      chars: [], valid: false
    };
    const card = els.scene.querySelector('.title-card');
    if (!card) return info;
    const cardRect = card.getBoundingClientRect();
    const nameEl = card.querySelector('.title-card-name');
    const nameRect = nameEl ? nameEl.getBoundingClientRect() : cardRect;
    info.nameLeft = nameRect.left - cardRect.left;
    info.nameTop = nameRect.top - cardRect.top;
    info.chars = Array.from(card.querySelectorAll('.title-letter')).filter((el) => !el.classList.contains('title-letter--out')).map((el) => {
      const r = el.getBoundingClientRect();
      return { ch: el.textContent || '', left: r.left - cardRect.left, top: r.top - cardRect.top };
    });
    info.valid = info.chars.length > 0;
    return info;
  }

  function buildTitleCardInto(host, line, index, opts) {
    opts = opts || {};
    const url = state.track && state.track.artwork;
    if (!url) return null;
    const sw = state.stageW;
    const sh = state.stageH;
    const card = document.createElement('div');
    card.className = 'title-card';
    card.dataset.index = String(index);
    card.setAttribute('aria-hidden', 'true');
    card.style.setProperty('--title-img', 'url("' + String(url).replace(/"/g, '%22').replace(/\\/g, '%5C') + '")');
    const posterSize = Math.round(Math.min(sw * 0.46, sh * 0.32));
    card.style.setProperty('--title-cover', posterSize + 'px');

    const swInfo = opts.switchInfo || null;
    let oldBg = null;
    let oldPoster = null;
    const bg = document.createElement('div');
    bg.className = 'title-card-bg';
    card.appendChild(bg);
    // Old cover layer sits over the new one and fades out in place.
    if (swInfo && swInfo.artwork && swInfo.artwork !== url) {
      const oldImg = 'url("' + String(swInfo.artwork).replace(/"/g, '%22').replace(/\\/g, '%5C') + '")';
      oldBg = document.createElement('div');
      oldBg.className = 'title-card-bg title-card-bg--old';
      oldBg.style.setProperty('--title-img-old', oldImg);
      card.appendChild(oldBg);
    }
    const wash = document.createElement('div');
    wash.className = 'title-card-wash';
    card.appendChild(wash);

    const poster = document.createElement('div');
    poster.className = 'title-card-poster';
    const art = document.createElement('div');
    art.className = 'title-card-art';
    poster.appendChild(art);
    card.appendChild(poster);
    if (swInfo && swInfo.artwork && swInfo.artwork !== url) {
      const oldImg = 'url("' + String(swInfo.artwork).replace(/"/g, '%22').replace(/\\/g, '%5C') + '")';
      oldPoster = document.createElement('div');
      oldPoster.className = 'title-card-poster title-card-poster--old';
      oldPoster.style.setProperty('--title-img-old', oldImg);
      card.appendChild(oldPoster);
    }

    const name = document.createElement('div');
    name.className = 'title-card-name';
    const room = Math.round(sw * 0.84);
    name.style.width = room + 'px';
    const fontSize = titleFontSizeFor(sw, sh);
    name.style.setProperty('--title-size', fontSize + 'px');
    const words = splitWords(line.text);
    const rows = planTitleRows(words, fontSize, room);
    const rowEls = [];
    const letters = [];
    rows.forEach((rowWords) => {
      const row = document.createElement('div');
      row.className = 'title-row';
      rowWords.forEach((word) => {
        const wEl = document.createElement('span');
        wEl.className = 'title-word';
        Array.from(word).forEach((ch) => {
          const l = document.createElement('span');
          l.className = 'title-letter';
          l.textContent = ch;
          wEl.appendChild(l);
          letters.push(l);
        });
        row.appendChild(wEl);
      });
      name.appendChild(row);
      rowEls.push(row);
    });
    card.appendChild(name);
    host.appendChild(card);

    return { cardEl: card, nameEl: name, rowEls, letters, oldBg, oldPoster, poster, bgEl: bg, washEl: wash };
  }

  function animateTitleCard(cardInfo, opts) {
    if (!cardInfo) return;
    opts = opts || {};
    const swInfo = opts.switchInfo || null;
    const speed = opts.scale || 1;
    const hasOldCover = Boolean(swInfo && cardInfo.oldBg);
    const sameCover = Boolean(swInfo && swInfo.artwork && !cardInfo.oldBg);
    if (prefersReducedMotion) {
      // Reduced motion: show the finished card at once and drop old cover layers.
      if (cardInfo.oldBg) cardInfo.oldBg.style.opacity = '0';
      if (cardInfo.oldPoster) cardInfo.oldPoster.style.opacity = '0';
      return;
    }

    // Soft blurred cover backdrop: fade in when the card arrives fresh. On a song
    // switch the old cover layer sits above and fades out, so the new one stays ready.
    if (cardInfo.bgEl && (!swInfo || !swInfo.artwork)) {
      cardInfo.bgEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 660 * speed, easing: 'ease-out', fill: 'both' });
    }
    if (cardInfo.washEl && !swInfo) {
      cardInfo.washEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480 * speed, easing: 'ease-out', fill: 'both' });
    }
    // Cover crossfade in place: opacity only, no scale and no rotation change.
    if (hasOldCover) {
      cardInfo.oldBg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 760 * speed, easing: 'ease-out', fill: 'both' });
    }
    if (swInfo && cardInfo.oldPoster) {
      cardInfo.oldPoster.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 680 * speed, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
    }
    if (cardInfo.poster && !sameCover) {
      cardInfo.poster.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 520 * speed,
        delay: (swInfo && cardInfo.oldPoster ? 120 : 40) * speed,
        easing: 'ease-out',
        fill: 'both'
      });
    }
    if (!prefersReducedMotion && opts.skipLetters && cardInfo.nameEl) {
      cardInfo.nameEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380 * speed, easing: 'ease-out', fill: 'both' });
    }
    if (opts.skipLetters) return;

    const cardRect = cardInfo.cardEl.getBoundingClientRect();
    const nameEl = cardInfo.nameEl;
    const nameRect = nameEl.getBoundingClientRect();
    const oldChars = (swInfo && Array.isArray(swInfo.chars) && swInfo.valid) ? swInfo.chars : [];
    const oldCount = oldChars.length;
    const letters = cardInfo.letters;
    const dur = 500 * speed;
    const step = 15;
    const ease = 'cubic-bezier(.3,.7,.3,1)';

    letters.forEach((el, i) => {
      const newCh = el.textContent;
      const nr = el.getBoundingClientRect();
      const nx = nr.left - cardRect.left;
      const ny = nr.top - cardRect.top;
      const delay = (40 + i * step) * speed;
      const old = i < oldCount ? oldChars[i] : null;
      if (old) {
        const dx = old.left - nx;
        const dy = old.top - ny;
        if (old.ch !== newCh) {
          el.textContent = old.ch;
          setTimeout(() => { if (el.isConnected) el.textContent = newCh; }, delay + dur * 0.5);
        }
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          // Move the old letter to its new slot while it flips.
          el.animate([
            { transform: 'translate(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px) perspective(620px) rotateX(0deg)', opacity: 1, offset: 0 },
            { transform: 'translate(' + (dx * 0.3).toFixed(2) + 'px, ' + (dy * 0.3).toFixed(2) + 'px) perspective(620px) rotateX(-90deg)', opacity: 1, offset: 0.44 },
            { transform: 'translate(0px, 0px) perspective(620px) rotateX(90deg)', opacity: 1, offset: 0.56 },
            { transform: 'translate(0px, 0px) perspective(620px) rotateX(0deg)', opacity: 1, offset: 1 }
          ], { duration: dur, delay, easing: ease, fill: 'both' });
        } else {
          el.animate([
            { transform: 'perspective(620px) rotateX(0deg)', opacity: 1 },
            { transform: 'perspective(620px) rotateX(-90deg)', opacity: 1, offset: 0.48 },
            { transform: 'perspective(620px) rotateX(90deg)', opacity: 1, offset: 0.52 },
            { transform: 'perspective(620px) rotateX(0deg)', opacity: 1 }
          ], { duration: dur, delay, easing: ease, fill: 'both' });
        }
      } else {
        // A new letter flips in at its own slot.
        el.animate([
          { opacity: 0, transform: 'perspective(620px) rotateX(-95deg) translateY(0.05em)' },
          { opacity: 1, transform: 'perspective(620px) rotateX(0deg) translateY(0)' }
        ], { duration: 460 * speed, delay: delay + 60 * speed, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' });
      }
    });

    // Letters that the new title no longer has flip away at their old spot.
    for (let i = letters.length; i < oldCount; i++) {
      const old = oldChars[i];
      if (!old || !old.ch) continue;
      const ghost = document.createElement('span');
      ghost.className = 'title-letter title-letter--out';
      ghost.textContent = old.ch;
      ghost.style.left = (old.left - (nameRect.left - cardRect.left)).toFixed(2) + 'px';
      ghost.style.top = (old.top - (nameRect.top - cardRect.top)).toFixed(2) + 'px';
      nameEl.appendChild(ghost);
      const delay = (40 + i * step) * speed;
      const anim = ghost.animate([
        { transform: 'perspective(620px) rotateX(0deg)', opacity: 1 },
        { transform: 'perspective(620px) rotateX(-90deg)', opacity: 0 }
      ], { duration: 320 * speed, delay, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'both' });
      anim.finished.then(() => ghost.remove()).catch(() => ghost.remove());
    }
  }

  function addFrameCaptions(host, index, total, placeholder) {
    if (!state.track) return;
    const capLeft = document.createElement('div');
    capLeft.className = 'scene-caption';
    let caption = placeholder
      ? ((state.track.artist || 'PAPERCUT') + ' — ' + (state.track.title || ''))
      : ((state.track.artist || 'UNKNOWN ARTIST') + ' — ' + (state.track.album || state.track.title || ''));
    caption = caption.toUpperCase();
    if (caption.length > 46) caption = caption.slice(0, 45) + '…';
    capLeft.textContent = caption;
    host.appendChild(capLeft);

    const capRight = document.createElement('div');
    capRight.className = 'scene-caption scene-caption--right';
    capRight.textContent = 'FRAME ' + pad2(Math.max(0, index + 1)) + ' / ' + pad2(total);
    host.appendChild(capRight);
  }

  function renderScene(index, opts) {
    opts = opts || {};
    const requestedInstant = Boolean(opts.instant);
    const keepVisual = Boolean(opts.keepVisual);
    const softEnter = Boolean(opts.softEnter);
    const placeholder = index < 0;
    const now = performance.now();

    let line;
    let total;
    if (placeholder) {
      line = placeholderLine();
      total = state.lines.length;
    } else {
      line = state.lines[index];
      total = state.lines.length;
      if (!line) return;
    }

    // Clear stale cover flights before the next frame. An outbound return flight
    // keeps going over the next lyric until the cover lands in the sidebar.
    if (line.kind === 'interlude') removeCoverFlight(false);
    else if (state.coverFly && state.coverFly.dir !== 'out') removeCoverFlight(false);

    const isTitleCard = line.kind === 'title' && Boolean(state.track && state.track.artwork);
    const cardKey = isTitleCard ? [state.track.title || '', state.track.artist || '', state.track.filename || ''].join('|') + '|' + ((placeholder || index === 0) ? 'start' : 'end') : '';
    const seamlessTitle = isTitleCard && state.currentIsTitleCard && state.titleCardKey === cardKey && Boolean(els.scene.querySelector('.title-card'));
    const instant = requestedInstant || seamlessTitle;
    const titleSwitchInfo = isTitleCard ? state.introSwitch : null;

    const prevVisual = opts.prevVisual || state.currentVisual;
    let visual;
    if (keepVisual && prevVisual && !placeholder) visual = prevVisual;
    else if (placeholder) visual = { layout: 'hero', theme: 'paper', pos: 'left', rot: -1.8, seed: 7, palette: buildPalette(state.moodHue || DEFAULT_HUE, 'paper') };
    else if (line.kind === 'interlude') visual = interludeVisual(index);
    else visual = chooseVisual(line, index, prevVisual);

    if (!placeholder) {
      rememberVisual(index, visual);
      state.moodHue = visual.hue;
    }
    // The loading card and the intro title frame are the same card. When lyrics
    // arrive during a song-switch crossfade, keep the live card so that move can finish.
    if (seamlessTitle && !requestedInstant && !placeholder && state.currentIndex < 0) {
      state.currentVisual = visual;
      state.currentIndex = index;
      state.currentIsTitleCard = true;
      state.titleCardKey = cardKey;
      state.titleCardShownKey = cardKey;
      els.bottomCurrent.textContent = line.text;
      els.bottomCurrent.title = line.text;
      updateCounter();
      return;
    }
    // A track without artwork shows its name as plain placeholder type. The intro
    // title frame has the same words, so keep the live type instead of rebuilding it.
    const barePlaceholder = state.currentIndex < 0 && state.hasScene && !state.currentIsTitleCard && Boolean(els.scene.querySelector('.lyric'));
    if (barePlaceholder && !placeholder && index === 0 && line.kind === 'title' && !isTitleCard && !requestedInstant) {
      state.currentIndex = index;
      rememberVisual(index, state.currentVisual || visual);
      els.bottomCurrent.textContent = line.text;
      els.bottomCurrent.title = line.text;
      updateCounter();
      return;
    }
    els.app.dataset.theme = visual.theme;
    applyPaletteVars(els.app, visual.palette.vars);
    const animateCut = !instant && !prefersReducedMotion && (titleSwitchInfo ? true : (!placeholder && state.hasScene));
    const cutStyle = animateCut ? cutStyleFor(line, index) : 'cut';
    state.lastCutStyle = cutStyle;
    const moveScale = placeholder ? 1 : moveScaleFor(index);
    const softFlip = Boolean(animateCut && prevVisual && line.kind !== 'title' && line.kind !== 'interlude' && ((prevVisual.theme === 'ink') !== (visual.theme === 'ink')));

    setBackground(visual, prevVisual, instant || (placeholder && !titleSwitchInfo), moveScale);
    // Interludes bring their own cover hand-off animation, and the lyric after an
    // interlude enters softly under the return flight, so no wipe or flash covers it.
    if (animateCut && line.kind !== 'interlude' && !softEnter) { triggerCut(cutStyle, visual, moveScale, softFlip); }
    else { cancelWipeFlash(); }

    // Hand the leaving scene to a fading layer, then clear the live stage for the new one.
    const oldIdx = state.currentIndex;
    const oldLine = oldIdx >= 0 && state.lines[oldIdx] ? state.lines[oldIdx] : null;
    const oldKind = oldLine ? oldLine.kind : '';
    const canRetire = !instant && !prefersReducedMotion && !titleSwitchInfo && !seamlessTitle && state.hasScene && els.scene.children.length > 0;
    if (canRetire) retireScene(prevVisual, oldKind);
    else destroyCameraWorld();
    els.scene.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.scene.innerHTML = '';

    state.currentVisual = visual;
    state.currentIndex = index;
    state.hasScene = true;
    state.renderCount++;
    state.midPulseDone = false;
    state.nextPulseAt = 0;
    state.ghostKickAt = 0;

    let titleCard = null;
    let titleSwitch = null;
    let titleSkipLetters = false;
    let built = null;
    let coverEl = null;
    if (isTitleCard) {
      const alreadyShown = state.titleCardShownKey === cardKey;
      if (titleSwitchInfo && !alreadyShown) titleSwitch = titleSwitchInfo;
      titleCard = buildTitleCardInto(els.scene, line, index, { switchInfo: titleSwitch });
      if (titleCard) {
        titleSkipLetters = alreadyShown || seamlessTitle;
        state.titleCardShownKey = cardKey;
        state.titleCardKey = cardKey;
        if (titleSwitchInfo) state.introSwitch = null;
        const rule = document.createElement('span');
        rule.className = 'rule';
        rule.style.display = 'none';
        built = { lyricEl: titleCard.nameEl, ruleEl: rule, rowEls: [], wordEls: [], words: [] };
      }
    }
    if (!built) {
      built = buildLyricInto(els.scene, line, visual, index, total, { placeholder });
      coverEl = line.kind === 'interlude' ? buildCoverInto(els.scene, visual, index) : null;
    }
    if (!isTitleCard && (placeholder || line.kind === 'title')) state.introSwitch = null;
    if (line.kind === 'interlude') setSideBreak(true);
    else if (!state.coverFly || state.coverFly.dir !== 'out') setSideBreak(false);
    addFrameCaptions(els.scene, index, total, placeholder);
    if (line.kind === 'interlude' || titleCard) {
      setGhost('a', { text: '' });
      setGhost('b', { text: '' });
    } else {
      placeSceneGhosts(line, visual, built.words, index);
    }
    placeSceneShapes(visual, instant, moveScale);

    state.currentCoverEl = coverEl;
    state.currentIsTitleCard = Boolean(titleCard);
    state.currentLineEl = built.lyricEl;
    state.currentRuleEl = built.ruleEl;
    state.currentRowEls = built.rowEls;
    state.currentWordEls = built.wordEls;

    if (placeholder) {
      els.bottomCurrent.textContent = state.lookupBusy ? 'FINDING LYRICS…' : ((state.track.artist ? state.track.artist + ' — ' : '') + state.track.title);
    } else if (line.kind === 'interlude') {
      els.bottomCurrent.textContent = '♪  INSTRUMENTAL';
    } else {
      els.bottomCurrent.textContent = line.text;
    }
    els.bottomCurrent.title = els.bottomCurrent.textContent;
    updateCounter();

    if (instant) {
      built.ruleEl.style.opacity = '1';
      built.ruleEl.style.transform = 'scaleX(1)';
      if (titleCard && titleSwitch) animateTitleCard(titleCard, { switchInfo: titleSwitch, scale: 1 });
    } else {
      animateSceneIn(visual, moveScale, softEnter ? 'soft' : cutStyle, line.kind === 'interlude' || softEnter);
      if (coverEl) animateCoverIn(coverEl, moveScale);
      if (titleCard) animateTitleCard(titleCard, { switchInfo: titleSwitch, scale: moveScale, skipLetters: titleSkipLetters });
    }
  }

  function animateSceneIn(visual, animScale, cutStyle, gentle) {
    const dir = (visual.seed || 0) % 2 === 0 ? -1 : 1;
    const s = animScale || 1;
    const timeScale = prefersReducedMotion ? ANIM.reducedScale : 1;
    const rows = state.currentRowEls;
    const C = ANIM.cut;
    const style = cutStyle || 'cut';
    const easeOut = 'cubic-bezier(.16,1,.3,1)';

    // Each cut gets a small camera kick on the whole stage. The move settles fast, so the words stay clear.
    let kickSpec = {
      cut: [{ filter: 'blur(8px)', transform: 'scale(1.035)' }, { filter: 'blur(0px)', transform: 'scale(1)' }],
      snap: [{ transform: 'scale(.962) translate3d(0, -.9%, 0)' }, { transform: 'scale(1.01) translate3d(0, 0, 0)', offset: 0.62 }, { transform: 'none' }],
      band: [{ transform: 'translate3d(' + (dir * 2.6) + '%, 0, 0) scale(1.02)' }, { transform: 'none' }],
      stamp: [{ transform: 'scale(1.065)' }, { transform: 'scale(.994)', offset: 0.68 }, { transform: 'none' }],
      punch: [{ transform: 'scale(1.09)' }, { transform: 'scale(.995)', offset: 0.7 }, { transform: 'none' }],
      slice: [{ transform: 'skewX(' + (dir * 2.2) + 'deg) scale(1.025) translate3d(0, ' + (dir * 1.4) + '%, 0)' }, { transform: 'none' }],
      curtain: [{ transform: 'scaleX(.93) scaleY(1.045)' }, { transform: 'none' }],
      rise: [{ transform: 'translate3d(0, 2.8%, 0) scale(1.015)' }, { transform: 'none' }],
      glint: [{ transform: 'translate3d(' + (-dir * 1.8) + '%, 0, 0) scale(1.012)' }, { transform: 'none' }],
      unfold: [{ transform: 'perspective(900px) rotateX(5deg) scale(1.02)' }, { transform: 'none' }]
    }[style] || null;
    // Interlude frames and the lyric that follows them use only a light, smooth scene push.
    if (gentle && style === 'cut') kickSpec = [{ transform: 'scale(1.012)' }, { transform: 'scale(1)' }];
    if (kickSpec) els.scene.animate(kickSpec, { duration: Math.round(400 * timeScale * s), easing: easeOut });
    else if (gentle) els.scene.animate([{ transform: 'scale(1.008)' }, { transform: 'scale(1)' }], { duration: Math.round(700 * timeScale * s), easing: 'cubic-bezier(.22,1,.36,1)' });

    rows.forEach((row, r) => {
      const isChip = row.classList.contains('row--chip');
      if (style === 'snap') {
        // Fast lock-in with a small overshoot pop.
        row.animate([
          { opacity: 0, transform: 'translate3d(0, -.22em, 0) scale(1.08) skewX(' + (dir * 4) + 'deg)' },
          { opacity: 1, transform: 'translate3d(0, .035em, 0) scale(.985) skewX(0deg)', offset: 0.64 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) skewX(0deg)' }
        ], { duration: 310 * timeScale * s, delay: (r * 34) * s, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, -.38em, 0) scale(1.08) rotate(' + (dir * 3) + 'deg)' },
            { opacity: 1, transform: 'translate3d(0, .045em, 0) scale(.98) rotate(0deg)', offset: 0.68 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
          ], { duration: 330 * timeScale * s, delay: (r * 34 + Math.min(wi, 5) * 22) * s, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' });
        });
      } else if (style === 'band') {
        // Rows uncover from opposite sides while their words slide in.
        const fromLeft = (r % 2 === 0) === (dir < 0);
        row.animate([
          { clipPath: fromLeft ? 'inset(-15% 100% -15% -6%)' : 'inset(-15% -6% -15% 100%)', transform: 'translate3d(' + (fromLeft ? -2 : 2) + '%, 0, 0)' },
          { clipPath: 'inset(-15% -6% -15% -6%)', transform: 'translate3d(0, 0, 0)' }
        ], { duration: 440 * timeScale * s, delay: (r * 50) * s, easing: 'cubic-bezier(.72,0,.2,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(' + (dir * 12) + '%, .12em, 0) skewX(' + (dir * 6) + 'deg) scale(1.04)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) skewX(0deg) scale(1)' }
          ], { duration: 330 * timeScale * s, delay: (r * 50 + Math.min(wi, 5) * 24) * s, easing: easeOut, fill: 'both' });
        });
      } else if (style === 'stamp') {
        // Rows slam in like a stamp: big scale down, small tilt, quick lock.
        row.animate([
          { opacity: 0, transform: 'scale(1.16) rotate(' + (dir * 2.6) + 'deg)' },
          { opacity: 1, transform: 'scale(.955) rotate(' + (-dir * .4) + 'deg)', offset: 0.62 },
          { opacity: 1, transform: 'scale(1) rotate(0deg)' }
        ], { duration: 320 * timeScale * s, delay: (r * 42) * s, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, -.36em, 0) scale(1.07) rotate(' + (-dir * 3) + 'deg)' },
            { opacity: 1, transform: 'translate3d(0, .05em, 0) scale(.97) rotate(0deg)', offset: 0.68 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
          ], { duration: 300 * timeScale * s, delay: (r * 42 + Math.min(wi, 5) * 20) * s, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' });
        });
      } else if (style === 'slice') {
        // Alternating top and bottom blade reveal, with a fast skew settle.
        const fromTop = r % 2 === 0;
        row.animate([
          { opacity: 0, clipPath: fromTop ? 'inset(0 0 106% 0)' : 'inset(106% 0 0 0)', transform: 'translate3d(0, ' + (fromTop ? '-.26em' : '.26em') + ', 0) skewX(' + (dir * 5) + 'deg)' },
          { opacity: 1, clipPath: 'inset(0 0 0 0)', transform: 'translate3d(0, 0, 0) skewX(0deg)' }
        ], { duration: 400 * timeScale * s, delay: (r * 54) * s, easing: 'cubic-bezier(.72,0,.2,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, ' + (fromTop ? '-.32em' : '.32em') + ', 0) scale(1.06) rotate(' + (dir * 2.4) + 'deg)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
          ], { duration: 320 * timeScale * s, delay: (r * 54 + Math.min(wi, 5) * 26) * s, easing: easeOut, fill: 'both' });
        });
      } else if (style === 'curtain') {
        // Rows open from the centre line out to both sides with a springy stretch.
        row.animate([
          { opacity: 0, clipPath: 'inset(-15% 50% -15% 50%)', transform: 'scaleX(.76) translate3d(0, .1em, 0)' },
          { opacity: 1, clipPath: 'inset(-15% -6% -15% -6%)', transform: 'scaleX(1.035) translate3d(0, 0, 0)', offset: 0.72 },
          { opacity: 1, clipPath: 'inset(-15% -6% -15% -6%)', transform: 'scaleX(1) translate3d(0, 0, 0)' }
        ], { duration: 440 * timeScale * s, delay: (r * 50) * s, easing: 'cubic-bezier(.68,0,.2,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'scaleX(.62) scaleY(1.1) translate3d(0, .08em, 0)' },
            { opacity: 1, transform: 'scaleX(1.04) scaleY(.985) translate3d(0, 0, 0)', offset: 0.72 },
            { opacity: 1, transform: 'scaleX(1) scaleY(1) translate3d(0, 0, 0)' }
          ], { duration: 330 * timeScale * s, delay: (r * 50 + Math.min(wi, 5) * 22) * s, easing: 'cubic-bezier(.68,0,.2,1)', fill: 'both' });
        });
      } else if (style === 'rise') {
        // Rows spring up out of a bottom mask with a slight overshoot and tilt.
        row.animate([
          { opacity: 0, clipPath: 'inset(108% -6% -15% -6%)', transform: 'translate3d(0, .62em, 0) rotate(' + (dir * 2.2) + 'deg)' },
          { opacity: 1, clipPath: 'inset(-15% -6% -15% -6%)', transform: 'translate3d(0, -.045em, 0) rotate(' + (-dir * .5) + 'deg)', offset: 0.72 },
          { opacity: 1, clipPath: 'inset(-15% -6% -15% -6%)', transform: 'translate3d(0, 0, 0) rotate(0deg)' }
        ], { duration: 470 * timeScale * s, delay: (r * 50) * s, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, .48em, 0) scale(1.07) rotate(' + (dir * 2.5) + 'deg)' },
            { opacity: 1, transform: 'translate3d(0, -.05em, 0) scale(.985) rotate(0deg)', offset: 0.72 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
          ], { duration: 340 * timeScale * s, delay: (r * 50 + Math.min(wi, 5) * 24) * s, easing: 'cubic-bezier(.2,1,.3,1)', fill: 'both' });
        });
      } else if (style === 'glint') {
        // Rows sweep open from one side while the light bar passes over them.
        const fromLeft = dir < 0;
        row.animate([
          { opacity: 0, clipPath: fromLeft ? 'inset(-15% 100% -15% -6%)' : 'inset(-15% -6% -15% 100%)', transform: 'translate3d(' + (fromLeft ? -4 : 4) + '%, 0, 0) skewX(' + (-dir * 4) + 'deg)' },
          { opacity: 1, clipPath: 'inset(-15% -6% -15% -6%)', transform: 'translate3d(0, 0, 0) skewX(0deg)' }
        ], { duration: 410 * timeScale * s, delay: (r * 46) * s, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(' + (dir * -.4) + 'em, .08em, 0) scale(1.05) rotate(' + (dir * 2) + 'deg)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
          ], { duration: 300 * timeScale * s, delay: (r * 46 + Math.min(wi, 5) * 26) * s, easing: easeOut, fill: 'both' });
        });
      } else if (style === 'unfold') {
        // Rows fold down from their top edge like a poster unrolling, with a small bounce.
        row.animate([
          { opacity: 0, transform: 'perspective(900px) rotateX(-86deg) translate3d(0, -.14em, 0) scale(1.04)' },
          { opacity: 1, transform: 'perspective(900px) rotateX(9deg) translate3d(0, 0, 0) scale(1.01)', offset: 0.72 },
          { opacity: 1, transform: 'perspective(900px) rotateX(0deg) translate3d(0, 0, 0) scale(1)' }
        ], { duration: 460 * timeScale * s, delay: (r * 56) * s, easing: 'cubic-bezier(.2,.88,.25,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, -.32em, 0) scale(1.06) rotateX(-30deg)' },
            { opacity: 1, transform: 'translate3d(0, .03em, 0) scale(.985) rotateX(0deg)', offset: 0.72 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotateX(0deg)' }
          ], { duration: 330 * timeScale * s, delay: (r * 56 + Math.min(wi, 5) * 22) * s, easing: easeOut, fill: 'both' });
        });
      } else if (style === 'soft') {
        // Quiet rise and fade for the lyric that enters while the cover flies back.
        // It uses only transform and opacity, so the motion stays light and smooth.
        row.animate([
          { opacity: 0, transform: 'translate3d(0, .26em, 0) scale(.988)' },
          { opacity: 1, transform: 'translate3d(0, -.02em, 0) scale(1.004)', offset: 0.72 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
        ], { duration: 580 * timeScale * s, delay: (45 + r * 60) * s, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, .34em, 0) scale(1.015)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
          ], { duration: 520 * timeScale * s, delay: (45 + r * 60 + Math.min(wi, 5) * 28) * s, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
        });
      } else if (style === 'punch') {
        // Tight push-in with a big pop and a springy settle on the text.
        row.animate([
          { opacity: 0, transform: 'translate3d(0, .28em, 0) scale(1.1) rotate(' + (dir * 1.6) + 'deg)' },
          { opacity: 1, transform: 'translate3d(0, -.025em, 0) scale(.982) rotate(0deg)', offset: 0.68 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
        ], { duration: 390 * timeScale * s, delay: (r * 48) * s, easing: 'cubic-bezier(.18,.9,.25,1)', fill: 'both' });
        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, .3em, 0) scale(1.12) rotate(' + (-dir * 4) + 'deg)' },
            { opacity: 1, transform: 'translate3d(0, -.04em, 0) scale(.97) rotate(' + (dir * 1) + 'deg)', offset: 0.68 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
          ], { duration: 360 * timeScale * s, delay: (r * 48 + Math.min(wi, 5) * 26) * s, easing: 'cubic-bezier(.18,.9,.25,1)', fill: 'both' });
        });
      } else {
        const dx = (r === 0 ? dir * 6 : -dir * 5);
        row.animate([
          { opacity: 0, transform: 'translate3d(' + dx + '%, .3em, 0) skewX(' + (-dir * 6) + 'deg) scale(1.035)', filter: 'blur(14px)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) skewX(0deg) scale(1)', filter: 'blur(0px)' }
        ], { duration: (C.rowDur + 40) * timeScale * s, delay: (C.rowDelay + r * C.rowStep) * s, easing: easeOut, fill: 'both' });

        if (isChip) {
          row.animate([
            { clipPath: 'inset(0 100% 0 0)' },
            { clipPath: 'inset(0 0 0 0)' }
          ], { duration: C.chipDur * timeScale * s, delay: (C.chipDelay + r * C.chipStep) * s, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'both' });
        }

        row.querySelectorAll('.word').forEach((word, wi) => {
          if (isChip) return;
          word.animate([
            { opacity: 0, transform: 'translate3d(0, .5em, 0) rotate(' + (dir * 4) + 'deg) scale(1.07)', filter: 'blur(7px)' },
            { opacity: 1, transform: 'translate3d(0, -.035em, 0) rotate(' + (-dir * .6) + 'deg) scale(.985)', filter: 'blur(0px)', offset: 0.7 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)', filter: 'blur(0px)' }
          ], { duration: C.wordDur * timeScale * s, delay: (C.wordDelay + r * C.rowStep + Math.min(wi, C.wordMax) * C.wordStagger) * s, easing: easeOut, fill: 'both' });
        });
      }
    });

    const rule = state.currentRuleEl;
    if (rule && rule.style.display !== 'none') {
      const ruleDur = style === 'cut' ? C.ruleDur : (style === 'snap' ? 300 : 440);
      const ruleDelay = style === 'cut' ? C.ruleDelay : (style === 'snap' ? 60 : 120);
      rule.animate([
        { transform: 'scaleX(0)', opacity: 0, filter: style === 'cut' ? 'blur(5px)' : 'none', offset: 0 },
        { transform: 'scaleX(1.06)', opacity: 1, filter: style === 'cut' ? 'blur(2px)' : 'none', offset: 0.62 },
        { transform: 'scaleX(1)', opacity: 1, filter: 'blur(0px)', offset: 1 }
      ], { duration: ruleDur * timeScale * s, delay: ruleDelay * s, easing: easeOut, fill: 'both' });
    }

    // Let the leaving words fade first, then start the new row and word reveals.
    // This keeps two lines from sitting on top of each other during a quick cut.
    const d0 = style === 'soft'
      ? Math.round((ANIM.softReturnDelay || 0) * s)
      : Math.round((ANIM.cutInDelay || 0) * s);
    if (d0 > 0) {
      const shift = (el) => {
        if (!el) return;
        el.getAnimations({ subtree: true }).forEach((a) => {
          try {
            const timing = a.effect.getTiming();
            a.effect.updateTiming({ delay: (Number(timing.delay) || 0) + d0 });
          } catch (error) { /* ignore */ }
        });
      };
      rows.forEach(shift);
      shift(rule);
    }

    els.scene.querySelectorAll('.scene-caption').forEach((cap, i) => {
      cap.animate([
        { opacity: 0, transform: 'translateY(-6px)', filter: 'blur(4px)' },
        { opacity: 0.72, transform: 'translateY(0)', filter: 'blur(0px)' }
      ], { duration: C.capDur * s, delay: (C.capDelay + i * C.capStep) * s, easing: 'ease-out', fill: 'both' });
    });
  }

  let lastBloomLevel = -1;
  function updateStageBloom() {
    if (!els.stageBloom) return;
    const level = state.playing ? clamp(energy.bass * 0.95 + energy.level * 0.5, 0, 1) : 0.24;
    if (Math.abs(level - lastBloomLevel) < 0.008) return;
    lastBloomLevel = level;
    els.stageBloom.style.setProperty('--bloom', level.toFixed(3));
    if (els.stage) els.stage.style.setProperty('--energy', level.toFixed(3));
  }

  function pulseScene() {
    // Long frames stay alive through the slow drift, the bloom and the ghost words.
    // Do not restart any text animation here: a jump on a long line reads as a twitch.
  }

  function updateActiveMotion(now) {
    const lyric = state.currentLineEl;
    if (!lyric) return;
    const t = now / 1000;
    const bass = energy.bass;
    const level = energy.level;
    // The line floats and breathes with the beat. Moves stay small so the words remain easy to read.
    const driftY = Math.sin(t * 0.95) * 3.6 + Math.sin(t * 1.9 + 0.6) * 1.3 + bass * 9;
    const driftX = Math.sin(t * 0.55 + 1.2) * 3.1 + level * 2.2;
    const tilt = Math.sin(t * 0.72 + 0.5) * 0.85 * (0.35 + bass) + bass * Math.sin(t * 4.6) * 0.45;
    const swell = bass * 0.02 + level * 0.008;
    lyric.style.setProperty('--bass', bass.toFixed(3));
    lyric.style.setProperty('--swell', swell.toFixed(4));
    lyric.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
    lyric.style.setProperty('--drift-y', driftY.toFixed(2) + 'px');
    lyric.style.setProperty('--drift-x', driftX.toFixed(2) + 'px');
  }

  /* ============================================================
     PARTICLE + LIGHT FX
     Two soft particle fields: one behind the cut scenes, one in
     front of the camera world. Both react to the music.
     ============================================================ */

  const FX_DOTS_STAGE = 42;
  const FX_DOTS_WORLD = 56;
  const fx = { stage: null, sprites: new Map(), lastNow: 0 };

  function fxDpr() {
    return Math.min(window.devicePixelRatio || 1, 1.5);
  }

  // Cached soft dot sprite. "glow" is for light on dark themes, "ink" is for dark dots on light themes.
  function fxSprite(color, mode) {
    const key = mode + '|' + color;
    const hit = fx.sprites.get(key);
    if (hit) return hit;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (mode === 'glow') {
      grad.addColorStop(0, 'rgba(255, 255, 255, .95)');
      grad.addColorStop(0.32, color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      grad.addColorStop(0, color);
      grad.addColorStop(0.4, color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    fx.sprites.set(key, c);
    return c;
  }

  function fxColors(visual) {
    const theme = (visual && visual.theme) || 'ink';
    const h = (visual && (visual.hue != null ? visual.hue : (visual.palette && visual.palette.hue))) || DEFAULT_HUE;
    if (theme === 'paper') {
      return { mode: 'ink', a: 'hsla(' + h + ', 62%, 22%, .5)', b: 'hsla(' + ((h + 8) % 360) + ', 74%, 40%, .6)' };
    }
    if (theme === 'cyan') {
      return { mode: 'ink', a: 'hsla(' + h + ', 70%, 16%, .5)', b: 'hsla(' + ((h + 8) % 360) + ', 60%, 28%, .5)' };
    }
    return { mode: 'glow', a: 'hsla(' + ((h + 8) % 360) + ', 95%, 66%, .95)', b: 'rgba(255, 255, 255, .85)' };
  }

  function ensureStageFx() {
    if (!fx.stage) {
      const canvas = $('fx-canvas');
      if (!canvas) return null;
      const ctx = canvas.getContext('2d');
      const dots = [];
      for (let i = 0; i < FX_DOTS_STAGE; i++) {
        dots.push({
          x: Math.random(), y: Math.random(),
          r: 1.2 + Math.random() * 3.4,
          speed: 0.006 + Math.random() * 0.02,
          sway: 0.004 + Math.random() * 0.012,
          swaySpeed: 0.25 + Math.random() * 0.7,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.22 + Math.random() * 0.55,
          tint: Math.random() < 0.3 ? 1 : 0
        });
      }
      fx.stage = { canvas, ctx, dpr: 1, w: 0, h: 0, dots, bursts: [], cleared: true };
    }
    const f = fx.stage;
    const dpr = fxDpr();
    const w = state.stageW;
    const h = state.stageH;
    if (f.w !== w || f.h !== h || f.dpr !== dpr) {
      f.dpr = dpr;
      f.w = w;
      f.h = h;
      f.canvas.width = Math.round(w * dpr);
      f.canvas.height = Math.round(h * dpr);
      f.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return f;
  }

  function clearStageFx() {
    const f = fx.stage;
    if (!f) return;
    if (!f.cleared) {
      f.ctx.clearRect(0, 0, f.w, f.h);
      f.cleared = true;
    }
    if (f.bursts.length) f.bursts.length = 0;
  }

  // Short burst of sparks when a new cut scene lands.
  function emitStageBurst(visual, animScale, power) {
    if (prefersReducedMotion) return;
    const s = animScale || 1;
    const boost = power == null ? 1 : power;
    const f = ensureStageFx();
    if (!f) return;
    const seed = (visual && visual.seed) || 0;
    const pos = visual && visual.pos;
    const cx = state.stageW * (pos === 'right' ? 0.72 : (pos === 'center' ? 0.5 : 0.34));
    const cy = state.stageH * (0.46 + (seed % 5) * 0.03);
    const count = Math.round((20 + (seed % 5) * 3) * Math.max(0.45, boost));
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (seed % 7) * 0.34 + Math.random() * 0.3;
      const sp = (130 + Math.random() * 450) * (0.7 + boost * 0.5);
      f.bursts.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp * 0.72 - 26,
        r: 2 + Math.random() * 4.4,
        life: 0,
        maxLife: (0.5 + Math.random() * 0.5) * s,
        tint: i % 3 === 0 ? 1 : 0
      });
    }
  }

  function updateStageFx(now, dt) {
    const f = ensureStageFx();
    if (!f) return;
    f.cleared = false;
    const ctx = f.ctx;
    const w = f.w;
    const h = f.h;
    ctx.clearRect(0, 0, w, h);
    const colors = fxColors(state.currentVisual);
    const mode = colors.mode;
    ctx.globalCompositeOperation = mode === 'glow' ? 'lighter' : 'multiply';
    const t = now / 1000;
    const bass = energy.bass;
    const live = state.playing ? 1 : 0.5;
    const spA = fxSprite(colors.a, mode);
    const spB = fxSprite(colors.b, mode);

    for (let i = 0; i < f.dots.length; i++) {
      const d = f.dots[i];
      d.y -= d.speed * dt * live * (0.7 + bass * 2.2);
      if (d.y < -0.04) { d.y = 1.04; d.x = Math.random(); }
      d.x += Math.sin(t * d.swaySpeed + d.phase) * d.sway * dt;
      const x = d.x * w;
      const y = d.y * h;
      const r = d.r * (1 + bass * 0.9 + energy.level * 0.22);
      const twinkle = 0.72 + 0.28 * Math.sin(t * (0.9 + d.swaySpeed) + d.phase * 2);
      const alpha = clamp(d.alpha * twinkle * (0.7 + bass * 0.6) * (state.playing ? 1 : 0.55), 0, 1);
      ctx.globalAlpha = alpha;
      const sp = d.tint ? spB : spA;
      ctx.drawImage(sp, x - r * 2, y - r * 2, r * 4, r * 4);
    }

    for (let i = f.bursts.length - 1; i >= 0; i--) {
      const b = f.bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) { f.bursts.splice(i, 1); continue; }
      b.vy += 130 * dt;
      b.vx *= Math.exp(-2.6 * dt);
      b.vy *= Math.exp(-1.2 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const k = b.life / b.maxLife;
      const grow = 1 - Math.pow(1 - k, 2.2);
      const r = b.r * (0.5 + grow * 1.4);
      ctx.globalAlpha = clamp((1 - k) * (1 - k) * 0.85, 0, 1);
      const sp = b.tint ? spB : spA;
      // Stretch each spark along its travel direction: a cheap directional motion blur.
      const spd = Math.hypot(b.vx, b.vy);
      const stretch = 1 + clamp(spd / 130, 0, 5);
      const rw = r * 4 * stretch;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.drawImage(sp, -rw / 2, -r * 2, rw, r * 4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function createWorldFx() {
    const canvas = document.createElement('canvas');
    canvas.className = 'camera-particles';
    const ctx = canvas.getContext('2d');
    const dpr = fxDpr();
    const w = state.stageW;
    const h = state.stageH;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dots = [];
    for (let i = 0; i < FX_DOTS_WORLD; i++) {
      dots.push({
        x: Math.random() * w, y: Math.random() * h,
        z: 0.35 + Math.random() * 1.25,
        r: 1.1 + Math.random() * 3.0,
        vx: (Math.random() - 0.5) * 14,
        vy: -4 - Math.random() * 16,
        sway: 6 + Math.random() * 18,
        swaySpeed: 0.3 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.2 + Math.random() * 0.5,
        tint: Math.random() < 0.3 ? 1 : 0
      });
    }
    return { canvas, ctx, dpr, w, h, dots, rings: [] };
  }

  function updateWorldFx(now, dt) {
    const world = state.world;
    const f = world && world.fx;
    if (!f) return;
    const ctx = f.ctx;
    const w = f.w;
    const h = f.h;
    ctx.clearRect(0, 0, w, h);
    const visual = (world.activeFrame && world.activeFrame.visual) || state.currentVisual;
    const colors = fxColors(visual);
    const mode = colors.mode;
    ctx.globalCompositeOperation = mode === 'glow' ? 'lighter' : 'multiply';
    const t = now / 1000;
    const bass = energy.bass;
    const cam = world.camera || { cx: 0, cy: 0, z: 1, roll: 0, speed: 0 };
    const speed = clamp(cam.speed || 0, 0, 1);
    const live = state.playing ? 1 : 0.45;
    const spA = fxSprite(colors.a, mode);
    const spB = fxSprite(colors.b, mode);
    const pad = 28;
    const spanX = w + pad * 2;
    const spanY = h + pad * 2;
    const roll = (cam.roll || 0) * Math.PI / 180;
    const cosR = Math.cos(roll);
    const sinR = Math.sin(roll);
    const zoom = clamp(cam.z || 1, 0.5, 2);
    const cx0 = w / 2;
    const cy0 = h / 2;

    for (let i = 0; i < f.dots.length; i++) {
      const d = f.dots[i];
      d.x += d.vx * dt * live;
      d.y += d.vy * dt * live * (0.7 + bass * 2);
      // Depth parallax: the camera moves through the dust. Near dust moves more than far dust.
      const par = 0.28 + d.z * 0.62;
      let ux = d.x - cam.cx * par + Math.sin(t * d.swaySpeed + d.phase) * d.sway;
      let uy = d.y - cam.cy * par + Math.cos(t * d.swaySpeed * 0.8 + d.phase) * d.sway * 0.5;
      ux = ((ux + pad) % spanX + spanX) % spanX - pad;
      uy = ((uy + pad) % spanY + spanY) % spanY - pad;
      // Roll and zoom with the camera, around the stage centre.
      const ox = ux - cx0;
      const oy = uy - cy0;
      const sx = cx0 + zoom * (ox * cosR - oy * sinR);
      const sy = cy0 + zoom * (ox * sinR + oy * cosR);
      let mdx = 0;
      let mdy = 0;
      if (d.lx !== undefined) {
        mdx = sx - d.lx;
        mdy = sy - d.ly;
        // Dust that wrapped around an edge did not really move: skip its streak.
        if (Math.abs(mdx) > w * 0.35 || Math.abs(mdy) > h * 0.35) { mdx = 0; mdy = 0; }
      }
      d.lx = sx;
      d.ly = sy;
      const moveLen = Math.hypot(mdx, mdy);
      const r = d.r * (0.55 + d.z * 0.75) * (1 + bass * 0.7 + speed * 0.18);
      const twinkle = 0.7 + 0.3 * Math.sin(t * (0.8 + d.swaySpeed) + d.phase * 2);
      const alpha = clamp(d.alpha * twinkle * (0.7 + bass * 0.55 + speed * 0.2) * (state.playing ? 1 : 0.5), 0, 1);
      ctx.globalAlpha = alpha;
      const sp = d.tint ? spB : spA;
      const size = r * 4;
      if (moveLen > 0.6) {
        // Motion blur along the real screen movement, so the dust trails behind the camera move.
        const rw = size + Math.min(110, moveLen * 1.5);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.atan2(mdy, mdx));
        ctx.drawImage(sp, -rw / 2, -size / 2, rw, size);
        ctx.restore();
      } else {
        ctx.drawImage(sp, sx - size / 2, sy - size / 2, size, size);
      }
    }

    for (let i = f.rings.length - 1; i >= 0; i--) {
      const ring = f.rings[i];
      const k = (now - ring.start) / 720;
      if (k >= 1) { f.rings.splice(i, 1); continue; }
      if (k < 0) continue;
      const e = 1 - Math.pow(1 - k, 3);
      ctx.globalAlpha = (1 - k) * (1 - k) * 0.62;
      ctx.strokeStyle = colors.a;
      ctx.lineWidth = 1 + (1 - k) * 3.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, e * Math.min(w, h) * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function updateFx(now) {
    const dt = fx.lastNow ? clamp((now - fx.lastNow) / 1000, 0, 0.05) : 0.016;
    fx.lastNow = now;
    const allow = els.app.dataset.view === 'player' && state.track && !prefersReducedMotion && !state.staticMode;
    if (!allow) {
      clearStageFx();
      return;
    }
    if (state.world) {
      // The camera stage covers the cut canvas, so only its own particles run.
      clearStageFx();
      updateWorldFx(now, dt);
    } else {
      updateStageFx(now, dt);
    }
  }

  /* ============================================================
     CAMERA WORLD / SWEEP TRANSITIONS
     A small cinematic space. Lyric posters hang in depth, and the
     camera whips, orbits, pushes or rises to the next line with
     rack focus, motion blur, bloom, flare and speed streaks.
     ============================================================ */

    const SWEEP_MOVES = ['whip', 'orbit', 'push', 'rise', 'crane', 'swing', 'spiral', 'dolly', 'drift', 'barrel', 'swoop', 'drop'];
  const SWEEP_ENERGY = { whip: 1, orbit: 0.94, push: 0.82, rise: 0.9, crane: 0.88, swing: 1, spiral: 0.98, dolly: 0.78, drift: 0.7, barrel: 0.98, swoop: 1, drop: 0.94 };
  const SWEEP_ACCENT = { paper: '#f2fbff', cyan: '#ffffff', ink: '#3ce2ff' };
  // flare = angle of the lens flare, streak = angle of the speed streaks (aligned with the travel).
  const SWEEP_LENS = {
    whip:   { arc: 0.1,  roll: 3.5,  skew: 4.4, dip: 0.25, ease: 'quart', flare: -8,  streak: 0 },
    orbit:  { arc: 0.23, roll: 5.8,  skew: 2.2, dip: 0.27, ease: 'quart', flare: -16, streak: -12 },
    push:   { arc: 0.11, roll: 1.8,  skew: 1.1, dip: 0.16, ease: 'cubic', flare: -4,  streak: 0 },
    rise:   { arc: 0.13, roll: 2.6,  skew: 1.7, dip: 0.21, ease: 'cubic', flare: 62,  streak: 84 },
    crane:  { arc: 0.08, roll: 1.8,  skew: 1.1, dip: 0.19, ease: 'cubic', flare: 76,  streak: 90 },
    swing:  { arc: 0.29, roll: 6.6,  skew: 3.5, dip: 0.25, ease: 'quart', flare: 8,   streak: 6 },
    spiral: { arc: 0.35, roll: 9.0,  skew: 2.7, dip: 0.29, ease: 'quart', flare: -26, streak: -18 },
    dolly:  { arc: 0.06, roll: 1.0,  skew: 0.6, dip: 0.33, ease: 'cubic', flare: -3,  streak: 0 },
    drift:  { arc: 0.15, roll: 2.1,  skew: 0.9, dip: 0.12, ease: 'cubic', flare: -15, streak: -28 },
    barrel: { arc: 0.4,  roll: 12.0, skew: 1.3, dip: 0.23, ease: 'quart', flare: 24,  streak: 34 },
    swoop:  { arc: 0.42, roll: 8.0,  skew: 3.2, dip: 0.31, ease: 'quart', flare: -30, streak: 40 },
    drop:   { arc: 0.17, roll: 3.0,  skew: 1.5, dip: 0.23, ease: 'cubic', flare: 68,  streak: 96 }
  };
  const TARGET_APPARENT = 0.985;

  function easeInOutQuart(t) {
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
  }

  function sweepSeed(index) {
    const line = state.lines[index];
    return hashString(((line && line.text) || '') + '|' + index) % 97;
  }

  function destroyCameraWorld() {
    if (!state.world) return;
    const world = state.world;
    state.world = null;
    if (world.el) {
      world.el.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    }
    if (world.viewport && world.viewport.parentNode) world.viewport.parentNode.removeChild(world.viewport);
  }

  function applyFrameFilter(frame, blur, bright, sat) {
    // A neutral filter is removed, so the resting frame skips a full-frame filter pass.
    const neutral = blur <= 0.02 && Math.abs(bright - 1) < 0.006 && Math.abs(sat - 1) < 0.006;
    const str = neutral ? '' : 'blur(' + Math.max(0, blur).toFixed(2) + 'px) brightness(' + bright.toFixed(3) + ') saturate(' + sat.toFixed(3) + ')';
    if (frame.filterStr === str) return;
    frame.filterStr = str;
    frame.el.style.filter = str;
  }

  function addFrameDecor(frameEl, visual) {
    const sw = state.stageW;
    const sh = state.stageH;
    const seed = visual.seed || 0;

    const grid = document.createElement('div');
    grid.className = 'frame-grid';
    frameEl.appendChild(grid);

    const bar = document.createElement('span');
    bar.className = 'frame-bar';
    bar.style.left = '52px';
    bar.style.top = '62px';
    bar.style.width = Math.round(sw * (0.036 + (seed % 3) * 0.012)) + 'px';
    frameEl.appendChild(bar);

    if (visual.layout === 'center' || visual.layout === 'chip' || visual.layout === 'diagonal') {
      const size = Math.round(sh * (0.115 + (seed % 3) * 0.018));
      const block = document.createElement('span');
      block.className = 'frame-block';
      block.style.width = size + 'px';
      block.style.height = size + 'px';
      block.style.left = Math.round(sw * (0.77 - (seed % 3) * 0.028)) + 'px';
      block.style.top = Math.round(sh * (0.2 + (seed % 4) * 0.085)) + 'px';
      block.style.transform = 'rotate(' + ((seed % 2 ? 1 : -1) * (6 + (seed % 7))) + 'deg)';
      frameEl.appendChild(block);
    }
  }

  function addFrameGhost(frameEl, line, visual, words, index, beforeEl) {
    const g = ghostData(line, visual, words, index);
    const seed = visual.seed || 0;
    const defs = [
      { cls: 'ghost', cfg: g.a, text: g.primary, opacity: visual.theme === 'paper' ? 0.95 : 0.9, drift: 15 + (seed % 9), speed: 0.2 + (seed % 5) * 0.014, phase: (seed % 10) * 0.7 },
      { cls: 'ghost ghost--fill', cfg: g.b, text: g.secondary, opacity: 0.9, drift: 11 + (seed % 7), speed: 0.16 + (seed % 4) * 0.012, phase: 1.7 + (seed % 8) * 0.4 }
    ];
    const out = [];
    defs.forEach((def) => {
      if (!def.text) return;
      const el = document.createElement('div');
      el.className = def.cls;
      el.textContent = def.text;
      el.style.fontSize = def.cfg.size + 'px';
      el.style.transform = 'translate3d(' + def.cfg.x.toFixed(1) + 'px, ' + def.cfg.y.toFixed(1) + 'px, 0) rotate(' + def.cfg.rot + 'deg) scale(1.01)';
      el.style.opacity = String(def.opacity);
      frameEl.insertBefore(el, beforeEl);
      out.push({ el, x: def.cfg.x, y: def.cfg.y, rot: def.cfg.rot, drift: def.drift, speed: def.speed, phase: def.phase });
    });
    return out;
  }

  // A blurred copy of the lyric makes the type glow (bloom) inside the frame.
  function addFrameBloom(frameEl, lyricEl) {
    const bloom = lyricEl.cloneNode(true);
    bloom.classList.add('lyric-bloom');
    bloom.setAttribute('aria-hidden', 'true');
    frameEl.appendChild(bloom);
    return bloom;
  }

  // Full-bleed background for the camera stage, taken from the frame's own palette.
  // The frames themselves have no background and no border, so no card edge is ever visible.
  function frameBackdropBg(visual) {
    const theme = (visual && visual.theme) || 'ink';
    const bg = (visual && visual.palette && visual.palette.bg) || THEME_BG[theme] || THEME_BG.ink;
    const fx = (visual && visual.palette && visual.palette.fx) || SWEEP_ACCENT[theme] || '#ffffff';
    const glow = theme === 'ink' ? 34 : (theme === 'cyan' ? 22 : 14);
    const white = theme === 'paper' ? .05 : .07;
    return 'radial-gradient(ellipse 62% 70% at 36% 42%, color-mix(in srgb, ' + fx + ' ' + glow + '%, transparent), transparent 72%), ' +
      'radial-gradient(ellipse 46% 52% at 76% 70%, rgba(255, 255, 255, ' + white + '), transparent 72%), ' + bg;
  }

  function cssUrl(url) {
    return 'url("' + String(url).replace(/"/g, '%22').replace(/\\/g, '%5C') + '")';
  }

  // An interlude frame shows the cover. The camera backdrop shows the same blurred
  // cover behind it, so the frame melts into the stage with no hard edge.
  function worldBackdropCover(visual) {
    if (!visual || visual.kind !== 'interlude') return '';
    return (state.track && state.track.artwork) || '';
  }

  // Cross-fade the stage background to the new palette, so the change of scene is seamless.
  function setWorldBackdrop(world, visual, animate) {
    const prevBg = world.backdropBg || '#04070b';
    const prevCover = world.backdropCoverUrl || '';
    const nextBg = frameBackdropBg(visual);
    const nextCover = worldBackdropCover(visual);
    world.backdropBg = nextBg;
    world.backdropCoverUrl = nextCover;
    world.backdrop.style.background = nextBg;
    if (world.backdropCover) {
      world.backdropCover.style.backgroundImage = nextCover ? cssUrl(nextCover) : 'none';
      world.backdropCover.style.opacity = nextCover ? '1' : '0';
    }
    const fade = world.backdropFade;
    if (!fade) return;
    fade.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    if (animate && (prevBg !== nextBg || prevCover !== nextCover) && !prefersReducedMotion) {
      fade.style.background = prevBg;
      if (world.backdropFadeCover) {
        world.backdropFadeCover.style.backgroundImage = prevCover ? cssUrl(prevCover) : 'none';
        world.backdropFadeCover.style.opacity = prevCover ? '1' : '0';
      }
      fade.style.opacity = '1';
      const anim = fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 440, easing: 'ease-out' });
      anim.onfinish = () => { fade.style.opacity = '0'; };
      anim.oncancel = () => { fade.style.opacity = '0'; };
    } else {
      fade.style.opacity = '0';
    }
  }

  function createCameraViewport() {
    const viewport = document.createElement('div');
    viewport.className = 'camera-viewport';

    // Backdrop layers share one wrapper, so the whole background can fade in without
    // fading the lyric frames that sit above it.
    const backdropWrap = document.createElement('div');
    backdropWrap.className = 'camera-backdrop-wrap';
    viewport.appendChild(backdropWrap);

    const backdrop = document.createElement('div');
    backdrop.className = 'camera-backdrop';
    const backdropCover = document.createElement('div');
    backdropCover.className = 'camera-backdrop-cover';
    backdrop.appendChild(backdropCover);
    backdropWrap.appendChild(backdrop);

    const backdropFade = document.createElement('div');
    backdropFade.className = 'camera-backdrop camera-backdrop--fade';
    const backdropFadeCover = document.createElement('div');
    backdropFadeCover.className = 'camera-backdrop-cover';
    backdropFade.appendChild(backdropFadeCover);
    backdropWrap.appendChild(backdropFade);

    const worldFx = createWorldFx();

    const dust = document.createElement('div');
    dust.className = 'camera-dust';
    for (let i = 0; i < 18; i++) {
      const dot = document.createElement('i');
      const size = 2 + (i * 7) % 5;
      dot.style.left = ((i * 37 + 11) % 100) + '%';
      dot.style.top = ((i * 53 + 7) % 100) + '%';
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      dot.style.opacity = (0.16 + ((i * 13) % 10) * 0.035).toFixed(2);
      dot.style.animationDuration = (6 + (i % 5) * 1.6) + 's';
      dot.style.animationDelay = (-(i % 7) * 1.1) + 's';
      dust.appendChild(dot);
    }
    viewport.appendChild(dust);

    const worldEl = document.createElement('div');
    worldEl.className = 'camera-world';
    viewport.appendChild(worldEl);

    const leak = document.createElement('div');
    leak.className = 'camera-leak';
    viewport.appendChild(leak);

    const streaks = document.createElement('div');
    streaks.className = 'camera-streaks';
    for (let i = 0; i < 18; i++) {
      const streak = document.createElement('i');
      streak.style.top = (((i * 29 + 9) % 96) + 2) + '%';
      streak.style.width = (26 + ((i * 19) % 36)) + 'vw';
      streak.style.height = (1 + (i % 3)) + 'px';
      streak.style.opacity = (0.38 + ((i * 11) % 6) * 0.1).toFixed(2);
      streak.style.animationDuration = (0.36 + (i % 5) * 0.08).toFixed(2) + 's';
      streak.style.animationDelay = (-(i % 6) * 0.09).toFixed(2) + 's';
      if (i % 2 === 1) streak.style.animationDirection = 'reverse';
      streaks.appendChild(streak);
    }
    viewport.appendChild(streaks);

    const flare = document.createElement('div');
    flare.className = 'camera-flare';
    viewport.appendChild(flare);

    const bloom = document.createElement('div');
    bloom.className = 'camera-bloom';
    viewport.appendChild(bloom);

    viewport.appendChild(worldFx.canvas);

    return { viewport, backdropWrap, backdrop, backdropFade, backdropCover, backdropFadeCover, el: worldEl, fx: worldFx };
  }

  function framePlacement(prev, seed, order) {
    const sw = state.stageW;
    const sh = state.stageH;
    if (order === 0) return { move: 'cut', dir: 1, center: { x: 0, y: 0 }, rot: 0, tiltY: 0, tiltX: 0, scale: 1 };
    // Mixed from the line seed and the frame order, so every sweep type can show on any move.
    const move = SWEEP_MOVES[(((seed * 7) + (order - 1) * 5) % SWEEP_MOVES.length + SWEEP_MOVES.length) % SWEEP_MOVES.length];
    const dir = order % 2 === 0 ? 1 : -1;
    const vdir = (order + seed) % 2 === 0 ? 1 : -1;
    let dx;
    let dy;
    let scale;
    let rot;
    let tiltY;
    let tiltX;

    if (move === 'whip') {
      dx = dir * sw * (0.84 + (seed % 4) * 0.045);
      dy = vdir * sh * (0.08 + (seed % 4) * 0.04);
      scale = 0.84 - (seed % 3) * 0.03;
      rot = -dir * (5.2 + (seed % 4) * 1.2);
      tiltY = dir * (10 + (seed % 3) * 2.4);
      tiltX = vdir * (2.5 + (seed % 3) * 1.6);
    } else if (move === 'push') {
      dx = dir * sw * (0.22 + (seed % 3) * 0.05);
      dy = vdir * sh * (0.66 + (seed % 3) * 0.05);
      scale = 0.6 + (seed % 3) * 0.025;
      rot = dir * (3.6 + (seed % 4) * 1.4);
      tiltY = -dir * (13 + (seed % 3) * 2.2);
      tiltX = -vdir * (5 + (seed % 3) * 1.6);
    } else if (move === 'orbit') {
      dx = dir * sw * (0.58 + (seed % 3) * 0.06);
      dy = vdir * sh * (0.44 + (seed % 3) * 0.05);
      scale = 0.79 - (seed % 3) * 0.025;
      rot = dir * (8.5 + (seed % 4) * 1.4);
      tiltY = -dir * (17 + (seed % 3) * 2.4);
      tiltX = vdir * (3.6 + (seed % 3) * 1.6);
    } else if (move === 'rise') {
      dx = dir * sw * (0.3 + (seed % 3) * 0.05);
      dy = vdir * sh * (0.8 + (seed % 3) * 0.04);
      scale = 0.73 - (seed % 3) * 0.025;
      rot = -dir * (3.8 + (seed % 4) * 1.3);
      tiltY = dir * (7 + (seed % 3) * 2);
      tiltX = vdir * (10 + (seed % 3) * 2);
    } else if (move === 'crane') {
      // Tall vertical lift with a small sideways drift.
      dx = dir * sw * (0.1 + (seed % 3) * 0.05);
      dy = vdir * sh * (0.92 + (seed % 3) * 0.04);
      scale = 0.7 - (seed % 3) * 0.02;
      rot = -dir * (2.2 + (seed % 4) * 0.9);
      tiltY = dir * (4 + (seed % 3) * 1.6);
      tiltX = vdir * (15 + (seed % 3) * 2.4);
    } else if (move === 'swing') {
      // Wide side-to-side arc that curves back into the frame.
      dx = dir * sw * (0.92 + (seed % 3) * 0.05);
      dy = vdir * sh * (0.16 + (seed % 4) * 0.05);
      scale = 0.86 - (seed % 3) * 0.02;
      rot = dir * (9.5 + (seed % 4) * 1.5);
      tiltY = -dir * (20 + (seed % 3) * 2.4);
      tiltX = vdir * (4 + (seed % 3) * 1.4);
    } else if (move === 'dolly') {
      // Straight push through depth with a small sideways drift.
      dx = dir * sw * (0.05 + (seed % 3) * 0.025);
      dy = vdir * sh * (0.04 + (seed % 3) * 0.03);
      scale = 0.5 + (seed % 3) * 0.025;
      rot = -dir * (1.2 + (seed % 3) * 0.8);
      tiltY = dir * (3 + (seed % 3) * 1.2);
      tiltX = vdir * (2 + (seed % 3) * 1.1);
    } else if (move === 'drift') {
      // Light diagonal glide with a gentle tilt.
      dx = dir * sw * (0.32 + (seed % 3) * 0.05);
      dy = vdir * sh * (0.38 + (seed % 3) * 0.05);
      scale = 0.82 - (seed % 3) * 0.02;
      rot = dir * (2.2 + (seed % 4) * 1.0);
      tiltY = -dir * (6 + (seed % 3) * 1.6);
      tiltX = vdir * (4 + (seed % 3) * 1.4);
    } else if (move === 'barrel') {
      // Roll around the lens axis with a small circular travel.
      dx = dir * sw * (0.24 + (seed % 3) * 0.06);
      dy = vdir * sh * (0.2 + (seed % 3) * 0.05);
      scale = 0.78 - (seed % 3) * 0.02;
      rot = dir * (15 + (seed % 4) * 2.2);
      tiltY = dir * (7 + (seed % 3) * 1.6);
      tiltX = vdir * (5 + (seed % 3) * 1.4);
    } else if (move === 'swoop') {
      // Big curved dive from a lower corner back into the frame.
      dx = dir * sw * (0.7 + (seed % 3) * 0.06);
      dy = vdir * sh * (0.62 + (seed % 3) * 0.05);
      scale = 0.68 - (seed % 3) * 0.02;
      rot = -dir * (7.5 + (seed % 4) * 1.3);
      tiltY = -dir * (22 + (seed % 3) * 2.2);
      tiltX = vdir * (16 + (seed % 3) * 2.0);
    } else if (move === 'drop') {
      // Steep fall with the frame pitching forward as it drops.
      dx = dir * sw * (0.12 + (seed % 3) * 0.05);
      dy = vdir * sh * (0.96 + (seed % 3) * 0.04);
      scale = 0.72 - (seed % 3) * 0.02;
      rot = dir * (2.8 + (seed % 4) * 1.0);
      tiltY = -dir * (5 + (seed % 3) * 1.6);
      tiltX = -vdir * (22 + (seed % 3) * 2.4);
    } else {
      // Spiral: diagonal travel with a strong roll.
      dx = dir * sw * (0.52 + (seed % 3) * 0.06);
      dy = vdir * sh * (0.56 + (seed % 3) * 0.05);
      scale = 0.74 - (seed % 3) * 0.025;
      rot = dir * (12 + (seed % 4) * 1.4);
      tiltY = -dir * (21 + (seed % 3) * 2.2);
      tiltX = vdir * (13 + (seed % 3) * 2.0);
    }

    return {
      move, dir,
      center: { x: prev.center.x + dx, y: prev.center.y + dy },
      rot, tiltY, tiltX, scale
    };
  }

  function frameTransform(frame) {
    return 'translate3d(' + frame.center.x.toFixed(2) + 'px, ' + frame.center.y.toFixed(2) + 'px, 0) ' +
      'rotate(' + frame.rot.toFixed(2) + 'deg) scale(' + frame.scale.toFixed(4) + ') ' +
      'perspective(1500px) rotateY(' + frame.tiltY.toFixed(2) + 'deg) rotateX(' + frame.tiltX.toFixed(2) + 'deg)';
  }

  function addWorldFrame(world, index, visual) {
    const sw = state.stageW;
    const sh = state.stageH;
    const line = state.lines[index];
    const order = world.nextOrder != null ? world.nextOrder++ : world.order.length;
    const seed = sweepSeed(index);
    let center = { x: 0, y: 0 };
    let rot = 0;
    let tiltY = 0;
    let tiltX = 0;
    let scale = 1;
    let move = 'cut';
    let dir = 1;

    if (order > 0) {
      const pl = framePlacement(world.lastFrame, seed, order);
      center = pl.center;
      rot = pl.rot;
      tiltY = pl.tiltY;
      tiltX = pl.tiltX;
      scale = pl.scale;
      move = pl.move;
      dir = pl.dir;
    }

    const frameEl = document.createElement('div');
    frameEl.className = 'camera-frame';
    frameEl.dataset.theme = visual.theme;
    frameEl.dataset.layout = visual.layout;
    frameEl.dataset.frameIndex = String(index);
    frameEl.dataset.move = move;
    applyPaletteVars(frameEl, visual.palette && visual.palette.vars);
    frameEl.style.width = sw + 'px';
    frameEl.style.height = sh + 'px';
    frameEl.style.marginLeft = (-sw / 2) + 'px';
    frameEl.style.marginTop = (-sh / 2) + 'px';
    frameEl.style.zIndex = String(order + 1);
    world.el.appendChild(frameEl);

    addFrameDecor(frameEl, visual);
    let built;
    let coverEl = null;
    let titleCard = null;
    if (line.kind === 'title' && state.track && state.track.artwork) {
      titleCard = buildTitleCardInto(frameEl, line, index, {});
      const rule = document.createElement('span');
      rule.className = 'rule';
      rule.style.display = 'none';
      built = { lyricEl: titleCard ? titleCard.nameEl : rule, ruleEl: rule, rowEls: [], wordEls: [], words: [] };
    } else {
      built = buildLyricInto(frameEl, line, visual, index, state.lines.length, {});
      built.ruleEl.style.opacity = '1';
      built.ruleEl.style.transform = 'scaleX(1)';
      coverEl = line.kind === 'interlude' ? buildCoverInto(frameEl, visual, index) : null;
      if (coverEl) frameEl.classList.add('has-cover');
    }
    const ghosts = (line.kind === 'interlude' || titleCard) ? [] : addFrameGhost(frameEl, line, visual, built.words, index, built.lyricEl);
    const bloomEl = (line.kind === 'interlude' || titleCard) ? null : addFrameBloom(frameEl, built.lyricEl);
    addFrameCaptions(frameEl, index, state.lines.length, false);
    const bloomBase = visual.theme === 'paper' ? 0.42 : (visual.theme === 'cyan' ? 0.34 : 0.5);

    const frame = {
      index, line, visual, el: frameEl,
      lyricEl: built.lyricEl, ruleEl: built.ruleEl, coverEl,
      rowEls: built.rowEls, wordEls: built.wordEls,
      ghosts, bloomEl, bloomBase, floating: false,
      center, rot, tiltY, tiltX, scale, move, dir, order, filterStr: ''
    };
    frameEl.style.transform = frameTransform(frame);
    world.frames.set(index, frame);
    world.order.push(index);
    world.lastFrame = frame;
    world.lastIndex = index;
    world.lastVisual = visual;
    rememberVisual(index, visual);

    if (order > 0) applyFrameFilter(frame, 9, 0.74, 0.84);
    else applyFrameFilter(frame, 0, 1, 1);
    return frame;
  }

  function viewForFrame(frame) {
    if (frame.order === 0) return { cx: frame.center.x, cy: frame.center.y, z: 1, roll: 0, skew: 0, speed: 0 };
    return {
      cx: frame.center.x,
      cy: frame.center.y,
      z: TARGET_APPARENT / frame.scale,
      roll: -frame.rot * 0.56,
      skew: 0,
      speed: 0
    };
  }

  function applyCamera(view) {
    const world = state.world;
    if (!world) return;
    const v = view || world.camera;
    const roll = v.roll || 0;
    const r = roll * Math.PI / 180;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    const tx = -(v.z * (v.cx * cos - v.cy * sin));
    const ty = -(v.z * (v.cx * sin + v.cy * cos));
    world.el.style.transform = 'translate3d(' + tx.toFixed(2) + 'px, ' + ty.toFixed(2) + 'px, 0) rotate(' + roll.toFixed(3) + 'deg) skewX(' + (v.skew || 0).toFixed(3) + 'deg) scale(' + v.z.toFixed(4) + ')';
    world.viewport.style.setProperty('--speed', clamp(v.speed || 0, 0, 1).toFixed(3));
    world.viewport.style.setProperty('--px', clamp(-v.cx * 0.07, -170, 170).toFixed(1) + 'px');
    world.viewport.style.setProperty('--py', clamp(-v.cy * 0.07, -120, 120).toFixed(1) + 'px');
  }

  function cameraAt(world, now) {
    if (!world) return { cx: 0, cy: 0, z: 1, roll: 0, skew: 0, speed: 0 };
    const a = world.anim;
    if (!a) return world.camera;
    const t = clamp((now - a.start) / a.duration, 0, 1);
    const e = a.ease(t);
    const dx = a.to.cx - a.from.cx;
    const dy = a.to.cy - a.from.cy;
    const len = Math.hypot(dx, dy) || 1;
    const bell = Math.sin(Math.PI * e);
    const arc = bell * a.arc;
    const cx = lerp(a.from.cx, a.to.cx, e) + (-dy / len) * arc;
    const cy = lerp(a.from.cy, a.to.cy, e) + (dx / len) * arc;
    const z = lerp(a.from.z, a.to.z, e) * (1 - a.zoomDip * Math.sin(Math.PI * Math.pow(e, 0.85)));
    const roll = lerp(a.from.roll, a.to.roll, e) + bell * a.rollArc;
    // Speed follows the real travel speed of the easing curve, so the blur peaks at mid move.
    const deriv = a.easeName === 'quart'
      ? (t < 0.5 ? 32 * t * t * t : 32 * Math.pow(1 - t, 3)) / 4
      : (t < 0.5 ? 12 * t * t : 12 * Math.pow(1 - t, 2)) / 3;
    const speed = clamp(deriv, 0, 1) * a.energy;
    const skew = bell * a.skewArc;
    return { cx, cy, z, roll, skew, speed, t, e };
  }

  // Depth of field + rack focus + motion blur, driven by the camera path.
  function applyOptics(world, view, animating) {
    const sw = state.stageW;
    const active = world.activeFrame;
    const e = animating ? view.e : 1;
    const speed = animating ? view.speed : 0;

    world.frames.forEach((frame) => {
      if (frame === active && animating) {
        const sharp = clamp((e - 0.03) / 0.34, 0, 1);
        const soft = 1 - sharp;
        // Camera speed adds blur to the arriving frame too, so the whole stage smears during a whip.
        applyFrameFilter(frame, soft * soft * 10 + speed * 6.5, 0.76 + 0.26 * sharp, 0.78 + 0.24 * sharp);
        return;
      }
      if (frame === active) {
        applyFrameFilter(frame, 0, 1, 1);
        return;
      }
      const dist = Math.hypot(frame.center.x - view.cx, frame.center.y - view.cy);
      const far = clamp(dist / (sw * 0.95), 0, 1);
      const near = 1 - clamp(dist / (sw * 0.3), 0, 1);
      applyFrameFilter(
        frame,
        1.5 + far * 13 + speed * 13,
        clamp(0.84 - far * 0.07 - speed * 0.24 + near * 0.18, 0.5, 1.05),
        0.9
      );
    });
  }

  // Keep every frame in the camera world alive: past frames drift and breathe instead of freezing.
  function updateWorldFrames(now) {
    const world = state.world;
    if (!world) return;
    const t = now / 1000;
    const bass = energy.bass;
    const cam = world.camera || { cx: 0, cy: 0 };
    const cullDist = state.stageW * 1.45;
    world.frames.forEach((frame) => {
      const active = frame === world.activeFrame;
      if (!active) {
        // Do no work for frames that the camera cannot see, or that sit behind an
        // opaque cover frame at rest.
        const dist = Math.hypot(frame.center.x - cam.cx, frame.center.y - cam.cy);
        const behindCover = !world.anim && world.activeFrame && world.activeFrame.coverEl;
        if (dist > cullDist || behindCover) {
          if (!frame.culled) { frame.el.style.visibility = 'hidden'; frame.culled = true; }
          return;
        }
        if (frame.culled) { frame.el.style.visibility = 'visible'; frame.culled = false; }
      }
      if (active) {
        if (frame.floating) {
          frame.el.style.transform = frameTransform(frame);
          frame.floating = false;
        }
      } else if (frame.order > 0) {
        const ph = frame.order * 1.7 + (frame.visual.seed || 0) * 0.37;
        const fx = Math.sin(t * 0.52 + ph) * 9 + Math.sin(t * 0.21 + ph * 2.1) * 4;
        const fy = Math.cos(t * 0.44 + ph * 1.3) * 7 + Math.sin(t * 0.17 + ph) * 3;
        const fr = Math.sin(t * 0.36 + ph) * 0.55;
        const fs = 1 + bass * 0.022;
        frame.el.style.transform = 'translate3d(' + (frame.center.x + fx).toFixed(2) + 'px, ' + (frame.center.y + fy).toFixed(2) + 'px, 0) ' +
          'rotate(' + (frame.rot + fr).toFixed(2) + 'deg) scale(' + (frame.scale * fs).toFixed(4) + ') ' +
          'perspective(1500px) rotateY(' + frame.tiltY.toFixed(2) + 'deg) rotateX(' + frame.tiltX.toFixed(2) + 'deg)';
        frame.floating = true;
      }
      const ghosts = frame.ghosts;
      if (ghosts) {
        for (let i = 0; i < ghosts.length; i++) {
          const g = ghosts[i];
          const gx = Math.sin(t * g.speed + g.phase) * g.drift;
          const gy = Math.cos(t * g.speed * 0.77 + g.phase * 1.3) * g.drift * 0.55;
          const gr = g.rot + Math.sin(t * g.speed * 0.5 + g.phase) * 1.15;
          const gs = 1.01 + bass * (i === 0 ? 0.03 : 0.02);
          g.el.style.transform = 'translate3d(' + (g.x + gx).toFixed(1) + 'px, ' + (g.y + gy).toFixed(1) + 'px, 0) rotate(' + gr.toFixed(2) + 'deg) scale(' + gs.toFixed(4) + ')';
        }
      }
      if (frame.bloomEl) frame.bloomEl.style.opacity = (frame.bloomBase + bass * 0.16).toFixed(3);
      if (!active && frame.ruleEl && frame.ruleEl.style.display !== 'none') {
        frame.ruleEl.style.transform = 'scaleX(' + (1 + Math.sin(t * 0.7 + frame.order) * 0.016 + bass * 0.03).toFixed(4) + ')';
      }
    });
  }

  function updateCamera(now) {
    const world = state.world;
    if (!world) return;
    if (world.anim) {
      const a = world.anim;
      const view = cameraAt(world, now);
      world.camera = view;
      applyCamera(view);
      applyOptics(world, view, true);
      if (now >= a.start + a.duration) {
        world.anim = null;
        world.camera = a.to;
        applyCamera(a.to);
        applyOptics(world, a.to, false);
      }
    }
    updateWorldFrames(now);
  }

  // The arriving lyric wipes in while the camera is still flying. The base delay waits
  // until the leaving frame has faded, so two lyric lines never read at the same time.
  function revealFrameType(frame, baseDelay) {
    frame.lyricEl.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    const S = ANIM.sweep;
    const s = moveScaleFor(frame.index);
    const wait = Math.max(0, baseDelay || 0);
    const wdir = frame.dir || 1;
    frame.rowEls.forEach((row, r) => {
      const isChip = row.classList.contains('row--chip');
      row.animate([
        { opacity: 0, clipPath: 'inset(-15% 104% -15% -6%)', transform: 'translate3d(' + (wdir * 5) + '%, .14em, 0) skewX(' + (-wdir * 5) + 'deg) scale(1.03)', filter: 'blur(14px)' },
        { opacity: 1, clipPath: 'inset(-15% -6% -15% -6%)', transform: 'translate3d(' + (-wdir * 1.2) + '%, -.02em, 0) skewX(0deg) scale(1.005)', filter: 'blur(0px)', offset: 0.72 },
        { opacity: 1, clipPath: 'inset(-15% -6% -15% -6%)', transform: 'translate3d(0, 0, 0) skewX(0deg) scale(1)', filter: 'blur(0px)' }
      ], { duration: S.rowDur * s, delay: wait + (S.rowDelay + r * S.rowStep) * s, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
      if (!isChip) {
        row.querySelectorAll('.word').forEach((word, wi) => {
          word.animate([
            { opacity: 0, transform: 'translate3d(0, .46em, 0) rotate(' + (wdir * 3) + 'deg) scale(1.06)', filter: 'blur(8px)' },
            { opacity: 1, transform: 'translate3d(0, -.04em, 0) rotate(' + (-wdir * .5) + 'deg) scale(.985)', filter: 'blur(0px)', offset: 0.72 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)', filter: 'blur(0px)' }
          ], { duration: (S.wordDur + 40) * s, delay: wait + (S.wordDelay + r * S.rowStep + Math.min(wi, S.wordMax) * S.wordStagger) * s, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
        });
      }
    });
    const rule = frame.ruleEl;
    if (rule && rule.style.display !== 'none') {
      rule.animate([
        { transform: 'scaleX(.2)', opacity: 0, filter: 'blur(6px)', offset: 0 },
        { transform: 'scaleX(1.03)', opacity: 1, filter: 'blur(2px)', offset: 0.5 },
        { transform: 'scaleX(1)', opacity: 1, filter: 'blur(0px)', offset: 1 }
      ], { duration: S.ruleDur * s, delay: wait + S.ruleDelay * s, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    }
    if (frame.coverEl) animateCoverIn(frame.coverEl, s);
  }

  function frameOpacityNow(frame) {
    if (!frame || !frame.el) return 0;
    let cur = 1;
    try {
      const cs = getComputedStyle(frame.el);
      const v = parseFloat(cs.opacity);
      if (Number.isFinite(v)) cur = v;
    } catch (error) { cur = parseFloat(frame.el.style.opacity); }
    return Number.isFinite(cur) ? cur : 1;
  }

  // Fade one frame as a whole. Keeping the old frame fully gone before the new frame
  // starts means two sweeps never stack their words over each other.
  function setFrameOpacity(frame, from, to, delay, duration) {
    if (!frame || !frame.el) return;
    if (frame.opacityAnim) { try { frame.opacityAnim.cancel(); } catch (error) { /* ignore */ } frame.opacityAnim = null; }
    if (prefersReducedMotion || duration <= 0) {
      frame.el.style.opacity = String(to);
      return;
    }
    frame.el.style.opacity = String(from);
    const anim = frame.el.animate([{ opacity: from }, { opacity: to }], {
      duration: Math.max(1, duration), delay: Math.max(0, delay || 0),
      easing: to === 0 ? 'cubic-bezier(.4,0,.6,1)' : 'cubic-bezier(.22,.61,.36,1)',
      fill: 'both'
    });
    frame.opacityAnim = anim;
    anim.onfinish = () => {
      if (frame.opacityAnim === anim) frame.opacityAnim = null;
      frame.el.style.opacity = String(to);
      try { anim.cancel(); } catch (error) { /* ignore */ }
    };
    anim.oncancel = () => { if (frame.opacityAnim === anim) frame.opacityAnim = null; };
  }

  function activateWorldFrame(frame) {
    const world = state.world;
    if (world) {
      if (world.fx) {
        const ringNow = performance.now();
        world.fx.rings.push({ start: ringNow }, { start: ringNow + 110 });
      }
      // Keep the active lyric above its neighbours so no card covers its text.
      if (world.activeFrame && world.activeFrame !== frame) {
        world.activeFrame.el.style.zIndex = String(world.activeFrame.order + 1);
      }
      world.activeFrame = frame;
      frame.el.style.zIndex = '60';
      frame.el.style.visibility = 'visible';
      frame.culled = false;
      // Drop frames that are now far behind the active one: keep the active frame
      // and the two before it, so a sweep always has its starting frame.
      const cutoff = frame.order - 2;
      const stale = [];
      world.frames.forEach((f, idx) => { if (f.order < cutoff) stale.push(idx); });
      stale.forEach((idx) => {
        const f = world.frames.get(idx);
        if (!f || !f.el) return;
        f.el.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
        if (f.el.parentNode) f.el.parentNode.removeChild(f.el);
        world.frames.delete(idx);
        const oi = world.order.indexOf(idx);
        if (oi !== -1) world.order.splice(oi, 1);
      });
    }
    state.currentVisual = frame.visual;
    state.currentIndex = frame.index;
    state.hasScene = true;
    state.renderCount++;
    state.midPulseDone = false;
    state.nextPulseAt = 0;
    state.ghostKickAt = 0;
    state.currentLineEl = frame.lyricEl;
    state.currentRuleEl = frame.ruleEl;
    state.currentRowEls = frame.rowEls;
    state.currentWordEls = frame.wordEls;
    state.currentCoverEl = frame.coverEl || null;
    els.app.dataset.theme = frame.visual.theme;
    els.bottomCurrent.textContent = frame.line.text;
    els.bottomCurrent.title = frame.line.text;
    updateCounter();
  }

  function startCameraAnim(world, from, frame, duration, now) {
    const to = viewForFrame(frame);
    const dist = Math.hypot(to.cx - from.cx, to.cy - from.cy);
    if (frame.order === 0 || dist < 1) {
      world.anim = null;
      world.camera = to;
      applyCamera(to);
      applyOptics(world, to, false);
      return;
    }
    const move = SWEEP_LENS[frame.move] ? frame.move : 'whip';
    const lens = SWEEP_LENS[move];
    const sign = frame.dir || 1;
    if (world.viewport) {
      // Each move gets its own flare angle and streak angle, so the light follows the camera path.
      world.viewport.style.setProperty('--flare-rot', ((lens.flare || 0) * sign).toFixed(1) + 'deg');
      world.viewport.style.setProperty('--streak-angle', ((lens.streak || 0) * sign).toFixed(1) + 'deg');
    }
    world.anim = {
      from: { cx: from.cx, cy: from.cy, z: from.z, roll: from.roll || 0, skew: 0, speed: 0 },
      to,
      start: now,
      duration,
      ease: lens.ease === 'quart' ? easeInOutQuart : easeInOutCubic,
      easeName: lens.ease,
      arc: dist * lens.arc * sign,
      rollArc: lens.roll * sign,
      skewArc: lens.skew * sign,
      zoomDip: lens.dip,
      energy: SWEEP_ENERGY[move] || 0.85,
      move,
      toIndex: frame.index
    };
    world.camera = from;
    applyCamera(from);
  }

  function enterSweep(prevIndex, index, now) {
    const lines = state.lines;
    if (!lines[prevIndex] || !lines[index]) return false;

    let world = state.world;
    const reusable = Boolean(world && world.frames.has(prevIndex) && world.targetIndex === prevIndex);
    let fresh = false;
    if (!reusable) {
      destroyCameraWorld();
      // The cut scene is rebuilt as frame 0 in the world. Let the old cut layer and
      // its decor fade out underneath while the camera backdrop fades in over it.
      let retired = false;
      if (!prefersReducedMotion && state.hasScene && els.scene.children.length) {
        retired = retireScene(state.currentVisual, (state.lines[prevIndex] && state.lines[prevIndex].kind) || '');
      }
      if (!retired) {
        els.scene.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
        while (els.scene.firstChild) els.scene.removeChild(els.scene.firstChild);
      }
      clearDecorInstant();
      const built = createCameraViewport();
      els.scene.appendChild(built.viewport);
      fresh = true;
      world = {
        viewport: built.viewport, backdropWrap: built.backdropWrap, backdrop: built.backdrop, backdropFade: built.backdropFade,
        backdropCover: built.backdropCover, backdropFadeCover: built.backdropFadeCover,
        fx: built.fx, backdropBg: '', backdropCoverUrl: '', el: built.el,
        frames: new Map(), order: [], nextOrder: 0,
        lastFrame: null, lastIndex: prevIndex - 1, lastVisual: null,
        camera: { cx: 0, cy: 0, z: 1, roll: 0, skew: 0, speed: 0 },
        targetIndex: prevIndex, anim: null, activeFrame: null
      };
      state.world = world;
      const firstVisual = state.currentVisual || visualFor(prevIndex) || chooseVisual(lines[prevIndex], prevIndex, null);
      const firstBg = frameBackdropBg(firstVisual);
      const firstCover = worldBackdropCover(firstVisual);
      world.backdrop.style.background = firstBg;
      world.backdropBg = firstBg;
      world.backdropCoverUrl = firstCover;
      if (built.backdropCover) {
        built.backdropCover.style.backgroundImage = firstCover ? cssUrl(firstCover) : 'none';
        built.backdropCover.style.opacity = firstCover ? '1' : '0';
      }
      if (!prefersReducedMotion) {
        built.backdropWrap.style.opacity = '0';
        const wrapAnim = built.backdropWrap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out', fill: 'both' });
        wrapAnim.onfinish = () => {
          built.backdropWrap.style.opacity = '1';
          try { wrapAnim.cancel(); } catch (error) { /* ignore */ }
        };
        const dustEl = built.viewport.querySelector('.camera-dust');
        if (dustEl) dustEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'both' });
      }
      addWorldFrame(world, prevIndex, firstVisual);
      world.camera = viewForFrame(world.frames.get(prevIndex));
      applyCamera(world.camera);
    }

    // Build only the frame we are moving to. No off-screen frames are made ahead of time.
    if (!world.frames.has(index)) {
      const vis = visualFor(index) || chooseVisual(lines[index], index, world.lastVisual || state.currentVisual);
      addWorldFrame(world, index, vis);
    }

    const targetFrame = world.frames.get(index);
    if (!targetFrame) return false;

    const from = world.anim ? cameraAt(world, now) : world.camera;
    world.anim = null;
    world.camera = from;
    from.speed = 0;
    from.skew = 0;
    applyCamera(from);

    // A sweep never uses the cut wipe.
    els.wipe.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.flash.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.wipe.style.opacity = '0';
    els.flash.style.opacity = '0';

    const prevVisual = state.currentVisual;
    els.app.dataset.theme = targetFrame.visual.theme;
    // A fresh sweep fades the page background under the world backdrop; a world that
    // is already up covers the page, so its background can switch at once.
    setBackground(targetFrame.visual, prevVisual, !fresh, moveScaleFor(index), fresh);
    world.targetIndex = index;
    world.viewport.style.setProperty('--fx', (targetFrame.visual.palette && targetFrame.visual.palette.fx) || SWEEP_ACCENT[targetFrame.visual.theme] || SWEEP_ACCENT.ink);
    setWorldBackdrop(world, targetFrame.visual, true);

    const duration = sweepDurationFor(index) * 1000 * moveScaleFor(index);
    const prevFrame = world.frames.get(prevIndex);
    const outDur = Math.round(clamp(duration * (fresh ? 0.34 : 0.3), fresh ? 170 : 130, fresh ? 270 : 220));
    const revealDelay = outDur;
    const inDur = Math.round(clamp(duration * 0.38, 190, 280));
    activateWorldFrame(targetFrame);
    if (prevFrame && prevFrame !== targetFrame) setFrameOpacity(prevFrame, frameOpacityNow(prevFrame), 0, 0, outDur);
    setFrameOpacity(targetFrame, 0, 1, revealDelay, inDur);
    revealFrameType(targetFrame, revealDelay);
    startCameraAnim(world, from, targetFrame, duration, now);
    return true;
  }

  /* ============================================================
     HOME + RESET
     ============================================================ */

  function placeHomeDecor(instant) {
    const sw = state.stageW;
    const sh = state.stageH;
    const now = performance.now();
    setGhost('a', {
      text: 'LOUD', x: sw * 0.49, y: sh * 0.6, size: sh * 0.98, rot: -5,
      opacity: 0.95, drift: 14, phase: 0.8, speed: 0.2, enterAt: instant ? now - 1200 : now
    });
    setGhost('b', {
      text: 'PLAY', x: -sw * 0.03, y: -sh * 0.17, size: sh * 0.44, rot: 3,
      opacity: 0.9, drift: 10, phase: 2.1, speed: 0.16, enterAt: instant ? now - 1200 : now + 60
    });
    hideShapes();
  }

  function showHomeDecor(instant) {
    clearOutLayers();
    const homePalette = buildPalette(DEFAULT_HUE, 'paper');
    els.app.dataset.theme = 'paper';
    els.app.dataset.view = 'home';
    applyPaletteVars(els.app, homePalette.vars);
    els.bgPrev.style.background = homePalette.bg;
    els.bgCurrent.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.bgCurrent.style.background = homePalette.bg;
    els.bgCurrent.style.clipPath = 'inset(0 0 0 0)';
    destroyCameraWorld();
    els.scene.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.scene.innerHTML = '';
    els.wipe.style.opacity = '0';
    els.flash.style.opacity = '0';

    clearStaticLyrics();
    state.currentCoverEl = null;
    state.currentIsTitleCard = false;
    state.titleCardKey = '';
    state.titleCardShownKey = '';
    state.introSwitch = null;
    state.currentVisual = null;
    state.currentIndex = -2;
    state.hasScene = false;
    state.currentLineEl = null;
    state.currentRuleEl = null;
    state.currentRowEls = [];
    state.currentWordEls = [];

    placeHomeDecor(instant);

    setText(els.topArtist, 'PAPERCUT');
    setText(els.topTitle, 'KINETIC LYRICS');
    setText(els.topMode, 'TYPE IN MOTION');
    setTopSource('');
    setText(els.topTime, '00:00.00');
    setText(els.bottomCurrent, 'CHOOSE A SONG TO BEGIN');
    els.bottomCurrent.title = '';
    setText(els.lineCounter, '00 / 00');
    els.bottomProgressFill.style.width = '0%';
    els.controls.classList.remove('is-visible', 'is-playing');
    els.loading.hidden = true;
    els.lyricPanel.hidden = true;
    state.panelOpen = false;
    document.title = 'Papercut Lyrics';
  }

  function resetForNewTrack() {
    removeCoverFlight(true);
    clearStaticLyrics();
    state.lines = [];
    state.lyricSourceText = '';
    state.lyricMeta = { source: 'none', hasTiming: false, format: 'none' };
    state.currentIndex = -2;
    state.currentVisual = null;
    state.hasScene = false;
    state.currentCoverEl = null;
    state.currentIsTitleCard = false;
    state.titleCardKey = '';
    state.titleCardShownKey = '';
    state.introSwitch = null;
    state.currentLineEl = null;
    state.currentRuleEl = null;
    state.currentRowEls = [];
    state.currentWordEls = [];
    state.playing = false;
    state.seeking = false;
    state.offset = 0;
    state.lookupBusy = false;
    state.resumeAfterPanel = false;
    state.panelOpen = false;
    state.midPulseDone = false;
    state.nextPulseAt = 0;
    state.ghostKickAt = 0;
    state.liveSignal = false;
    state.hasSignal = false;
    state.audioT = 0;
    energy.bass = 0;
    energy.level = 0;
    barLevels.fill(0);
    state.palette = { baseHue: DEFAULT_HUE, name: 'CYAN', shift: 0 };
    state.moodHue = DEFAULT_HUE;
    state.visualChain = null;

    clearTimeout(state.controlsTimer);
    els.controls.classList.remove('is-playing', 'is-visible', 'is-muted');
    els.lyricPanel.hidden = true;
    els.loading.hidden = true;
    els.dropOverlay.classList.remove('is-on');
    els.wipe.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.flash.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.wipe.style.opacity = '0';
    els.flash.style.opacity = '0';
    destroyCameraWorld();
    els.scene.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.scene.innerHTML = '';
    els.toast.classList.remove('is-on');
    hideShapes();
    updateOffsetUI();
    updateLyricChip('none');
  }

  async function goHome() {
    state.loadToken++;
    audio.pause();
    if (state.objectUrl) {
      URL.revokeObjectURL(state.objectUrl);
      state.objectUrl = null;
    }
    audio.removeAttribute('src');
    try { audio.load(); } catch (error) { /* ignore */ }
    resetForNewTrack();
    state.track = null;
    state.picking = false;
    state.demoBusy = false;
    showHomeDecor(false);
  }

  /* ============================================================
     PLAYBACK
     ============================================================ */

  function updatePlaybackUI() {
    els.controls.classList.toggle('is-playing', state.playing);
    updateVolumeUI();
  }

  async function playAudio() {
    if (!state.track) return;
    await ensureAudioGraph();
    try {
      await audio.play();
    } catch (error) {
      state.playing = false;
      updatePlaybackUI();
      showControls();
      showToast('PRESS PLAY WHEN YOU ARE READY.');
    }
  }

  function togglePlay() {
    if (!state.track) return;
    if (audio.paused) playAudio();
    else audio.pause();
    showControls();
  }

  function seekBy(seconds) {
    if (!state.track) return;
    const dur = state.track.duration || getFiniteDuration() || 0;
    audio.currentTime = clamp(audio.currentTime + seconds, 0, Math.max(0, dur - 0.03));
    showControls();
  }

  function seekToLyric(index) {
    if (!state.lines[index]) return;
    const line = state.lines[index];
    const dur = state.track.duration || getFiniteDuration() || 0;
    audio.currentTime = clamp(line.start + state.offset + 0.02, 0, Math.max(0, dur - 0.03));
    showControls();
  }

  function jumpLine(direction) {
    if (!state.track || state.lines.length === 0) return;
    const time = audio.currentTime - state.offset;
    let index = L.findLineIndex(state.lines, time);
    if (direction < 0) {
      if (index < 0) index = 0;
      else if (index > 0 && time - state.lines[index].start <= 1.2) index -= 1;
    } else {
      index = index < 0 ? 0 : Math.min(state.lines.length - 1, index + 1);
    }
    seekToLyric(index);
  }

  function nudgeOffset(delta) {
    if (!state.track) return;
    state.offset = Math.round(clamp(state.offset + delta, -10, 10) * 10) / 10;
    updateOffsetUI();
  }

  function toggleMute() {
    if (!state.track) return;
    audio.muted = !audio.muted;
    applyAudioGain();
    updateVolumeUI();
    showControls();
  }

  function showControls() {
    if (els.app.dataset.view !== 'player' || !state.track) return;
    if (!els.lyricPanel.hidden) return;
    els.controls.classList.add('is-visible');
    clearTimeout(state.controlsTimer);
    if (state.playing) {
      state.controlsTimer = setTimeout(() => {
        if (state.playing && els.lyricPanel.hidden && !state.seeking) els.controls.classList.remove('is-visible');
      }, 2800);
    }
  }

  /* ============================================================
     LYRICS APPLICATION + LOOKUP
     ============================================================ */

  // Every song ends on a short cover + title card, so the next song can switch to it smoothly.
  const END_CARD_SECONDS = 1;
  function withEndCard(lines, track, duration) {
    if (!track || !duration || duration < 1.2) return lines;
    const cardStart = duration - END_CARD_SECONDS;
    const last = lines[lines.length - 1];
    if (!last) return lines;
    // A song that ends on an interlude already shows the cover. Turn that closing
    // interlude into the cover + title card, so the ending card is shown at once
    // and the next song starts from the same card in the same place.
    if (last.kind === 'interlude' && (last.end || last.start) >= duration - 0.3) {
      last.kind = 'title';
      last.text = String(track.title || '').trim() || 'OUTRO';
      last.end = duration;
      return lines;
    }
    if (last.kind === 'title' && last.start >= cardStart - 0.2) return lines;
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (ln.start >= cardStart - 0.05) continue;
      if ((ln.end || ln.start) > cardStart) ln.end = cardStart;
      out.push(ln);
    }
    if (out.length === 0) return lines;
    const lastKept = out[out.length - 1];
    if ((lastKept.end || 0) - lastKept.start < 0.05) out.pop();
    if (out.length === 0) return lines;
    out.push({ start: cardStart, end: duration, text: String(track.title || '').trim() || 'OUTRO', kind: 'title' });
    return out;
  }

  // Interludes shorter than 3 seconds are skipped: the previous line holds instead.
  const MIN_INTERLUDE_SECONDS = 3;
  function dropShortInterludes(lines) {
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const span = Math.max(0, (ln.end || ln.start) - ln.start);
      if (ln.kind === 'interlude' && span < MIN_INTERLUDE_SECONDS) {
        // Let the previous line hold through the skipped break.
        if (out.length) out[out.length - 1].end = ln.end || ln.start;
        continue;
      }
      out.push(ln);
    }
    return out.length > 0 ? out : lines.slice();
  }

  function clearStaticLyrics() {
    state.staticMode = false;
    state.staticLines = [];
    if (els.staticLyrics) els.staticLyrics.hidden = true;
    if (els.staticLyricsInner) els.staticLyricsInner.innerHTML = '';
  }

  // All lines shown at once in a calm, scrollable sheet. Used when no synced lyrics exist.
  function renderStaticLyrics(rawLines) {
    destroyCameraWorld();
    clearOutLayers();
    els.scene.getAnimations({ subtree: true }).forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.scene.innerHTML = '';
    els.wipe.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.flash.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.wipe.style.opacity = '0';
    els.flash.style.opacity = '0';
    setGhost('a', { text: '' });
    setGhost('b', { text: '' });
    hideShapes();

    const lines = (rawLines || []).map((l) => String(l || '').replace(/\s+/g, ' ').trim());
    state.staticMode = true;
    state.staticLines = lines;
    state.lines = [];
    state.currentIndex = -2;
    state.currentIsTitleCard = false;
    state.currentVisual = null;
    state.currentLineEl = null;
    state.currentRuleEl = null;
    state.currentRowEls = [];
    state.currentWordEls = [];
    state.currentCoverEl = null;
    state.hasScene = true;
    state.titleCardKey = '';
    state.nextPulseAt = 0;
    state.ghostKickAt = 0;

    const visual = { theme: 'ink', palette: buildPalette((state.palette && state.palette.baseHue) || state.moodHue || DEFAULT_HUE, 'ink') };
    els.app.dataset.theme = 'ink';
    applyPaletteVars(els.app, visual.palette.vars);
    els.bgPrev.style.background = visual.palette.bg;
    els.bgCurrent.getAnimations().forEach((a) => { try { a.cancel(); } catch (error) { /* ignore */ } });
    els.bgCurrent.style.background = visual.palette.bg;
    els.bgCurrent.style.clipPath = 'inset(0 0 0 0)';

    const inner = els.staticLyricsInner;
    if (inner) {
      inner.innerHTML = '';
      let order = 0;
      lines.forEach((text) => {
        const line = document.createElement('div');
        line.className = 'static-line' + (text ? '' : ' static-line--gap');
        line.textContent = text || '\u00a0';
        if (!prefersReducedMotion && text) {
          line.style.animationDelay = Math.min(700, order * 20) + 'ms';
          order++;
        } else {
          line.style.animation = 'none';
          line.style.opacity = '1';
          line.style.transform = 'none';
        }
        inner.appendChild(line);
      });
    }
    if (els.staticLyrics) {
      els.staticLyrics.style.setProperty('--static-cover', (state.track && state.track.artwork) ? cssUrl(state.track.artwork) : 'none');
      els.staticLyrics.hidden = false;
      els.staticLyrics.scrollTop = 0;
    }
    setText(els.lineCounter, '00 / 00');
  }

  function applyLyricsText(text, meta) {
    if (!state.track) return { ok: false, error: 'No song is open.' };
    const raw = String(text == null ? '' : text);
    const trimmed = raw.trim();
    if (!trimmed) return { ok: false, error: 'Paste some lyrics first.' };

    const duration = Math.max(1, state.track.duration || getFiniteDuration() || 180);
    const instrumentalOnly = /^[♪♫\s]+$/.test(trimmed);
    const source = meta && meta.source ? meta.source : 'CUSTOM';
    let lines;
    let parsed;
    let hasTiming;

    if (instrumentalOnly) {
      lines = [{ start: 0, end: duration, text: '', kind: 'interlude' }];
      parsed = { ok: true, lines, hasTiming: true, format: 'instrumental' };
      hasTiming = true;
    } else {
      parsed = L.parseLyrics(raw, duration);
      if (!parsed.ok) return { ok: false, error: parsed.error || 'Could not read those lyrics.' };
      lines = L.withIntro(parsed.lines, state.track.title, state.track.artist, duration);
      hasTiming = parsed.hasTiming;
      if (meta && meta.hasTiming !== undefined) hasTiming = Boolean(meta.hasTiming) || parsed.hasTiming;
    }

    // No time stamps: show the whole lyric sheet at once, with little motion.
    if (!instrumentalOnly && !hasTiming) {
      state.visualChain = null;
      state.lyricSourceText = raw;
      state.lyricMeta = {
        source,
        hasTiming: false,
        format: parsed.format,
        trackName: meta && meta.trackName ? meta.trackName : '',
        artistName: meta && meta.artistName ? meta.artistName : ''
      };
      updateLyricChip('static');
      setText(els.topMode, 'LYRICS');
      setTopSource(source === 'LRCLIB' ? 'LRCLIB' : (source === 'CUSTOM' ? 'YOUR LYRICS' : source));
      renderStaticLyrics(raw.replace(/\r\n?/g, '\n').split('\n'));
      els.bottomCurrent.textContent = state.track.title || '';
      els.bottomCurrent.title = els.bottomCurrent.textContent;
      return { ok: true, lines: [], parsed };
    }

    clearStaticLyrics();
    lines = dropShortInterludes(lines);
    lines = withEndCard(lines, state.track, duration);
    state.lines = lines;
    state.visualChain = null;
    state.lyricSourceText = raw;
    state.lyricMeta = {
      source,
      hasTiming,
      format: parsed.format,
      trackName: meta && meta.trackName ? meta.trackName : '',
      artistName: meta && meta.artistName ? meta.artistName : ''
    };
    state.currentIndex = -2; // make the next tick rebuild the current frame
    state.midPulseDone = false;
    state.nextPulseAt = 0;
    state.ghostKickAt = 0;

    const firstReal = lines.find((line) => line.kind !== 'title' && line.kind !== 'interlude') || lines[0];
    const onlyInstrumental = lines.every((line) => line.kind === 'interlude' || line.kind === 'title');
    if (onlyInstrumental) {
      updateLyricChip('instrumental');
      setText(els.topMode, 'INSTRUMENTAL');
    } else if (hasTiming) {
      updateLyricChip('synced');
      setText(els.topMode, 'SYNCED LYRICS');
    } else {
      updateLyricChip('auto');
      setText(els.topMode, 'AUTO-TIMED LYRICS');
    }
    setTopSource(source === 'LRCLIB' ? 'LRCLIB' : (source === 'CUSTOM' ? 'YOUR LYRICS' : source));
    els.bottomCurrent.textContent = firstReal ? (firstReal.kind === 'interlude' ? '♪  INSTRUMENTAL' : firstReal.text) : '';
    return { ok: true, lines, parsed };
  }

  function handleInitialLookup(result) {
    if (!state.track) return;
    if (!result || !result.ok) {
      const err = (result && result.error) || 'Could not look up lyrics for this song.';
      state.lines = [];
      state.lyricMeta = { source: 'none', hasTiming: false, format: 'none' };
      state.currentIndex = -2;
      updateLyricChip('none');
      setText(els.topMode, 'NO LYRICS FOUND');
      setTopSource('');
      els.bottomCurrent.textContent = 'NO LYRICS YET — ADD THEM IN THE LYRICS PANEL';
      openPanel({ status: err + ' Search again or paste lyrics below.', kind: 'bad', focus: 'textarea' });
      return;
    }

    const item = result.result;
    if (item && (item.syncedLyrics || item.plainLyrics)) {
      const text = item.syncedLyrics || item.plainLyrics;
      const applied = applyLyricsText(text, {
        source: 'LRCLIB',
        hasTiming: Boolean(item.syncedLyrics),
        trackName: item.trackName || '',
        artistName: item.artistName || ''
      });
      if (applied.ok) {
        state.lyricSourceText = text;
        const timingNote = applied.parsed.hasTiming ? 'SYNCED' : 'STATIC — SCROLL VIEW';
        showToast('LYRICS FOUND — ' + timingNote + ' — ' + (item.artistName || state.track.artist || '') + ' · ' + (item.trackName || state.track.title || '').toUpperCase(), 3800);
        return;
      }
      openPanel({ status: applied.error || 'The lyrics result could not be read. Paste lyrics below.', kind: 'bad', focus: 'textarea' });
      return;
    }

    if (item && item.instrumental) {
      const applied = applyLyricsText('♪', { source: 'LRCLIB', hasTiming: true });
      if (applied.ok) {
        showToast('LRCLIB MARKS THIS TRACK AS INSTRUMENTAL. AN EMPTY FRAME PLAYS INSTEAD.', 3600);
        return;
      }
    }

    state.lines = [];
    state.lyricMeta = { source: 'none', hasTiming: false, format: 'none' };
    state.currentIndex = -2;
    updateLyricChip('none');
    setText(els.topMode, 'NO LYRICS FOUND');
    els.bottomCurrent.textContent = 'NO LYRICS YET — ADD THEM IN THE LYRICS PANEL';
    openPanel({ status: 'No lyrics were found automatically. Try Artist + Title again, or paste lyrics below.', kind: 'warn', focus: 'textarea' });
  }

  /* ============================================================
     EXTERNAL PLAYER BRIDGE
     Used by the Spicetify extension: show a song that is played
     somewhere else. The clock comes from the audio element, which
     the extension drives from Spotify playback.
     ============================================================ */

  function loadExternalTrack(info, text, meta) {
    if (!info) return { ok: false, error: 'No track.' };
    const prevTrack = state.track;
    const prevView = els.app.dataset.view;
    const prevKey = prevTrack ? [prevTrack.title || '', prevTrack.artist || '', prevTrack.uri || ''].join('|') : '';
    const prevTitleInfo = captureTitleCardInfo();
    const prevVisualSnapshot = state.currentVisual;
    const prevHasScene = state.hasScene;
    const prevIdx = state.currentIndex;
    const prevKind = prevIdx >= 0 && state.lines[prevIdx] ? state.lines[prevIdx].kind : '';
    const nextTrack = {
      title: info.title || 'Untitled',
      artist: info.artist || '',
      album: info.album || '',
      filename: '',
      duration: Math.max(1, Number(info.duration) || 180),
      artwork: info.artwork || info.artworkDataUrl || '',
      uri: info.uri || '',
      isDemo: false
    };
    const newKey = [nextTrack.title, nextTrack.artist, nextTrack.uri].join('|');
    const isSwitch = Boolean(prevTrack && prevView === 'player' && prevKey !== newKey);
    // A mid-song switch fades the old frame out under the arriving title card.
    // A title card can hand off in place only when the next track has artwork too.
    if (isSwitch && state.hasScene && !prefersReducedMotion && (!prevTitleInfo.valid || !nextTrack.artwork)) retireScene(prevVisualSnapshot, prevKind);
    resetForNewTrack();
    state.track = nextTrack;
    if (isSwitch) {
      state.introSwitch = Object.assign({}, prevTitleInfo, { title: prevTrack.title || '', artwork: prevTrack.artwork || '' });
      if (prevVisualSnapshot) state.currentVisual = prevVisualSnapshot;
      state.hasScene = prevHasScene;
    } else {
      state.introSwitch = null;
    }
    setTrackPalette(state.track);
    els.app.dataset.view = 'player';
    els.loading.hidden = true;
    els.controls.classList.remove('is-visible');
    updateSeekBounds();
    setText(els.topTime, '00:00.00');
    document.title = (state.track.artist ? state.track.artist + ' — ' : '') + state.track.title + ' · Papercut Lyrics';
    renderScene(-1, { instant: !isSwitch });
    let applied = { ok: false };
    if (text) {
      applied = applyLyricsText(text, meta || { source: 'LRCLIB', hasTiming: true });
      if (applied.ok && applied.parsed && applied.parsed.hasTiming === false) setText(els.topMode, 'AUTO-TIMED LYRICS');
    } else if (text === null) {
      applied = applyLyricsText('♪', { source: 'LRCLIB', hasTiming: true });
    } else if (meta && meta.noLyrics) {
      state.lines = [];
      state.lyricMeta = { source: 'none', hasTiming: false, format: 'none' };
      state.currentIndex = -2;
      updateLyricChip('none');
      setText(els.topMode, 'NO LYRICS FOUND');
      setTopSource('');
      els.bottomCurrent.textContent = 'NO LYRICS FOUND';
      els.bottomCurrent.title = '';
    } else {
      setTopTrack(state.track, 'FINDING LYRICS');
      setTopSource('LRCLIB');
      updateLyricChip('none');
    }
    state.lookupBusy = false;
    updatePlaybackUI();
    return { ok: applied.ok };
  }

  function unloadExternalTrack() {
    state.track = null;
    resetForNewTrack();
    showHomeDecor(true);
  }

  // Cover links can arrive a moment after the track metadata. Adopt the new
  // artwork without a hard redraw: an art-less placeholder or title card turns
  // into a full title card through the normal fade and letter-flip entrance.
  function updateTrackArtwork(info) {
    const track = state.track;
    if (!track || !info) return;
    const art = info.artwork || info.artworkDataUrl || '';
    if (!art || art === track.artwork) return;
    const hadArt = Boolean(track.artwork);
    track.artwork = art;
    if (hadArt) return;
    const entry = coverColorsFor(art);
    const applyColors = (e) => {
      if (!e || e.hueA == null || state.track !== track || track.artwork !== art) return;
      state.palette.baseHue = e.hueA;
      state.palette.hueB = e.hueB;
      state.palette.cover = true;
      state.moodHue = e.hueA;
      state.visualChain = null;
    };
    if (entry.ready) applyColors(entry);
    else entry.listeners.push(applyColors);
    if (els.app.dataset.view !== 'player') return;
    const idx = state.currentIndex;
    const line = idx >= 0 ? state.lines[idx] : null;
    if (idx !== -1 && !(line && line.kind === 'title')) return;
    if (prefersReducedMotion) {
      renderScene(idx === -1 ? -1 : idx, { instant: true });
      return;
    }
    const prevInfo = captureTitleCardInfo();
    prevInfo.artwork = '';
    state.introSwitch = prevInfo;
    if (state.hasScene && els.scene.children.length) {
      retireScene(state.currentVisual, state.currentIsTitleCard ? 'title' : (line ? line.kind : ''));
    }
    renderScene(idx === -1 ? -1 : idx, {});
  }

  /* ============================================================
     OPEN FILES / DEMO
     ============================================================ */

  async function openLocalTrack(info, file) {
    if (!info) return;
    const token = ++state.loadToken;
    const prevTrack = state.track;
    const prevView = els.app.dataset.view;
    const prevTitleInfo = captureTitleCardInfo();
    const prevVisualSnapshot = state.currentVisual;
    const prevHasScene = state.hasScene;

    audio.pause();
    if (state.objectUrl) {
      URL.revokeObjectURL(state.objectUrl);
      state.objectUrl = null;
    }
    resetForNewTrack();
    state.picking = false;
    state.loadToken = token;

    let blob = file || null;
    if (!blob && info.data) {
      const mime = audioMime(info.filename || info.title);
      blob = new Blob([info.data], { type: mime });
    }
    delete info.data;
    if (!blob) {
      showToast('COULD NOT READ THAT AUDIO FILE.');
      if (state.track) showHomeDecor(false);
      return;
    }

    const fallback = file ? fallbackInfoFromFile(file) : { title: info.filename || 'Untitled', artist: '', album: '' };
    const track = {
      title: info.title || fallback.title || 'Untitled',
      artist: info.artist || fallback.artist || '',
      album: info.album || '',
      filename: info.filename || fallback.filename || '',
      duration: Number(info.duration) || 0,
      artwork: info.artwork || info.artworkDataUrl || '',
      uri: info.uri || '',
      isDemo: false
    };

    const localSwitch = Boolean(prevTrack && prevView === 'player' && prevTrack.title !== track.title);
    state.introSwitch = localSwitch ? Object.assign({}, prevTitleInfo, { title: prevTrack.title || '', artwork: prevTrack.artwork || '' }) : null;
    state.track = track;
    setTrackPalette(track);
    state.objectUrl = URL.createObjectURL(blob);
    audio.src = state.objectUrl;
    audio.load();
    audio.muted = sliderVolume() === 0;
    applyAudioGain();

    els.app.dataset.view = 'player';
    state.lookupBusy = true;
    state.currentIndex = -2;
    state.currentVisual = localSwitch ? prevVisualSnapshot : null;
    state.hasScene = localSwitch ? prevHasScene : false;
    els.controls.classList.add('is-visible');
    updateLyricChip('none');
    setTopTrack(track, 'FINDING LYRICS');
    setTopSource('SEARCHING');
    setText(els.topTime, '00:00.00');
    document.title = (track.artist ? track.artist + ' — ' : '') + track.title + ' · Papercut Lyrics';

    // Show the title card while the audio loads and the lookup runs.
    renderScene(-1, { instant: !localSwitch });

    await waitForAudioMetadata(audio, 2600);
    if (token !== state.loadToken) return;
    if (!track.duration) {
      const d = getFiniteDuration();
      if (d > 0) track.duration = d;
    }
    updateSeekBounds();

    // Start the song right away, then drop the lyrics in as soon as they arrive.
    playAudio();

    const result = await api.lookupLyrics({
      title: track.title,
      artist: track.artist,
      album: track.album,
      duration: track.duration
    }).catch((error) => ({ ok: false, result: null, error: error.message || 'Could not reach the lyrics service.' }));
    if (token !== state.loadToken) return;
    state.lookupBusy = false;
    handleInitialLookup(result);
  }

  async function pickSongViaDialog() {
    if (state.picking) return;
    state.picking = true;
    try {
      // Unlock Web Audio while the click is still a fresh user gesture, before the OS dialog opens.
      await ensureAudioGraph();
      const info = await api.pickSong();
      if (!info) { state.picking = false; return; }
      await openLocalTrack(info, null);
    } catch (error) {
      console.error(error);
      state.picking = false;
      showToast('COULD NOT OPEN THAT FILE.');
    }
  }

  async function handleDroppedFile(file) {
    if (!file) return;
    if (!isAudioFile(file)) {
      showToast('THAT FILE IS NOT AUDIO. USE MP3, WAV, M4A, FLAC, OGG OR OPUS.');
      return;
    }
    ensureAudioGraph();
    let info = null;
    try {
      const p = api.pathForFile(file);
      if (p) info = await api.describePath(p);
    } catch (error) { /* fall back to filename */ }
    if (!info) info = fallbackInfoFromFile(file);
    info.filename = info.filename || file.name;
    await openLocalTrack(info, file);
  }

  /* ============================================================
     SONG SEARCH (YouTube via yt-dlp)
     ============================================================ */

  function formatSongDuration(seconds) {
    const total = Math.max(0, Math.round(Number(seconds) || 0));
    const min = Math.floor(total / 60);
    const sec = total % 60;
    return min + ':' + String(sec).padStart(2, '0');
  }

  function setSearchProgress(label, percent) {
    setText(els.searchProgressLabel, label);
    els.searchProgressFill.style.width = clamp(percent, 0, 100).toFixed(0) + '%';
  }

  function renderSearchResults(results) {
    const all = Array.isArray(results) ? results : [];
    const list = state.hideSoundcloud ? all.filter((item) => item.source !== 'soundcloud') : all;
    els.searchResults.innerHTML = '';
    if (list.length === 0) {
      if (all.length > 0) {
        const empty = document.createElement('div');
        empty.className = 'search-empty';
        empty.textContent = 'SOUNDCLOUD RESULTS ARE HIDDEN. CLICK SOUNDCLOUD: HIDDEN TO SHOW THEM.';
        els.searchResults.appendChild(empty);
        els.searchResults.hidden = false;
      } else {
        els.searchResults.hidden = true;
      }
      return;
    }
    list.forEach((item, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-result';
      const num = document.createElement('span');
      num.className = 'search-result-num';
      num.textContent = String(i + 1).padStart(2, '0');
      const copy = document.createElement('span');
      copy.className = 'search-result-copy';
      const title = document.createElement('b');
      title.textContent = item.title || 'Untitled';
      const sub = document.createElement('small');
      const sourceName = item.source === 'soundcloud' ? 'SOUNDCLOUD' : 'YOUTUBE';
      sub.textContent = sourceName + ' · ' + (item.channel ? item.channel + ' · ' : '') + formatSongDuration(item.duration);
      copy.append(title, sub);
      const arrow = document.createElement('span');
      arrow.className = 'search-result-arrow';
      arrow.textContent = '↓';
      btn.append(num, copy, arrow);
      btn.addEventListener('click', () => downloadSearchResult(item));
      els.searchResults.appendChild(btn);
    });
    els.searchResults.hidden = false;
  }

  async function doSongSearch(e) {
    if (e) e.preventDefault();
    const query = els.searchInput.value.trim();
    if (!query) {
      showToast('TYPE A SONG OR ARTIST NAME.');
      els.searchInput.focus();
      return;
    }
    if (state.searchBusy) return;
    if (!api || !api.searchSongs) {
      showToast('SONG SEARCH IS NOT AVAILABLE.');
      return;
    }
    state.searchBusy = true;
    els.btnSearch.disabled = true;
    els.btnSearch.textContent = 'SEARCHING';
    renderSearchResults([]);
    try {
      const res = await api.searchSongs(query);
      if (!res || !res.ok) {
        showToast(String((res && res.error) || 'THE SEARCH FAILED.').toUpperCase(), 4800);
        return;
      }
      state.lastResults = res.results || [];
      renderSearchResults(state.lastResults);
      if (state.lastResults.length === 0) showToast('NO SONGS FOUND. TRY OTHER WORDS.');
    } catch (error) {
      showToast('THE SEARCH FAILED. CHECK YOUR INTERNET CONNECTION.', 4800);
    } finally {
      state.searchBusy = false;
      els.btnSearch.disabled = false;
      els.btnSearch.textContent = 'SEARCH';
    }
  }

  async function downloadSearchResult(item) {
    if (state.downloadBusy || state.searchBusy) return;
    if (!api || !api.downloadSong) {
      showToast('SONG DOWNLOAD IS NOT AVAILABLE.');
      return;
    }
    state.downloadBusy = true;
    els.searchResults.classList.add('is-busy');
    // Unlock Web Audio while the click is still a fresh user gesture.
    await ensureAudioGraph();
    setText(els.searchProgressNote, (item.source === 'soundcloud' ? 'SOUNDCLOUD' : 'YOUTUBE') + ' · MP3 320 KBPS');
    els.searchProgress.hidden = false;
    els.searchProgress.classList.add('is-on');
    setSearchProgress('DOWNLOADING 0%', 0);
    try {
      const res = await api.downloadSong(item);
      if (!res || !res.ok) {
        showToast(String((res && res.error) || 'THE DOWNLOAD FAILED.').toUpperCase(), 5200);
        return;
      }
      if (res.info) await openLocalTrack(res.info, null);
    } catch (error) {
      showToast('THE DOWNLOAD FAILED. CHECK YOUR INTERNET CONNECTION.', 5200);
    } finally {
      state.downloadBusy = false;
      els.searchResults.classList.remove('is-busy');
      els.searchProgress.hidden = true;
      els.searchProgress.classList.remove('is-on');
    }
  }

  async function refreshCookieUI() {
    if (!api || !api.cookiesStatus) return;
    const res = await api.cookiesStatus().catch(() => null);
    const active = Boolean(res && res.active);
    setText(els.btnCookies, 'YOUTUBE COOKIES: ' + (active ? 'ON' : 'OFF'));
    els.btnCookies.classList.toggle('is-on', active);
    els.btnCookiesClear.hidden = !active;
  }

  async function pickCookies() {
    if (!api || !api.pickCookies) return;
    const res = await api.pickCookies().catch(() => ({ ok: false, error: 'Could not open the file window.' }));
    if (!res || res.canceled) return;
    if (!res.ok) {
      showToast(String(res.error || 'COULD NOT USE THAT FILE.').toUpperCase(), 4800);
      return;
    }
    await refreshCookieUI();
    showToast('COOKIES SAVED. YOUTUBE RESULTS CAN NOW DOWNLOAD.', 3600);
  }

  async function clearCookies() {
    if (!api || !api.clearCookies) return;
    await api.clearCookies().catch(() => null);
    await refreshCookieUI();
    showToast('COOKIES REMOVED.');
  }

  function refreshSoundcloudFilterUI() {
    setText(els.btnScFilter, 'SOUNDCLOUD: ' + (state.hideSoundcloud ? 'HIDDEN' : 'SHOWN'));
    els.btnScFilter.classList.toggle('is-on', state.hideSoundcloud);
  }

  function toggleSoundcloudFilter() {
    state.hideSoundcloud = !state.hideSoundcloud;
    try { localStorage.setItem('papercut.hideSoundcloud', state.hideSoundcloud ? '1' : '0'); } catch (error) { /* ignore */ }
    refreshSoundcloudFilterUI();
    if (state.lastResults.length > 0) renderSearchResults(state.lastResults);
  }

  function bindSongSearch() {
    if (!els.searchForm) return;
    els.searchForm.addEventListener('submit', doSongSearch);
    els.btnCookies.addEventListener('click', pickCookies);
    els.btnCookiesClear.addEventListener('click', clearCookies);
    els.btnScFilter.addEventListener('click', toggleSoundcloudFilter);
    try { state.hideSoundcloud = localStorage.getItem('papercut.hideSoundcloud') === '1'; } catch (error) { /* ignore */ }
    refreshSoundcloudFilterUI();
  }

  async function startDemo() {
    if (state.demoBusy) return;
    state.demoBusy = true;
    const token = ++state.loadToken;

    // Called from a click, so unlock audio before the async demo build starts.
    ensureAudioGraph();

    audio.pause();
    if (state.objectUrl) {
      URL.revokeObjectURL(state.objectUrl);
      state.objectUrl = null;
    }
    resetForNewTrack();
    state.loadToken = token;
    state.track = {
      title: 'Papercut', artist: 'The Type Machine', album: 'Side A',
      filename: 'papercut-demo.wav', duration: 42, isDemo: true
    };
    els.app.dataset.view = 'player';
    setTopTrack(state.track, 'BUILDING DEMO');
    setTopSource('BUILT-IN');
    els.loading.hidden = false;

    try {
      const demo = await window.PapercutDemo.createDemoTrack();
      if (token !== state.loadToken) return;
      state.objectUrl = URL.createObjectURL(demo.track.blob);
      state.track = demo.track;
      setTrackPalette(demo.track);
      audio.src = state.objectUrl;
      audio.load();
      audio.muted = sliderVolume() === 0;
      applyAudioGain();
      await waitForAudioMetadata(audio, 3000);
      if (token !== state.loadToken) return;

      state.lines = demo.lines;
      state.lyricSourceText = '';
      state.lyricMeta = { source: 'BUILT-IN', hasTiming: true, format: 'demo' };
      state.currentIndex = -2;
      state.currentVisual = null;
      state.hasScene = false;
      els.loading.hidden = true;
      updateSeekBounds();
      updateLyricChip('synced');
      setTopTrack(state.track, 'SYNCED LYRICS');
      setTopSource('DEMO');
      els.controls.classList.add('is-visible');
      document.title = 'The Type Machine — Papercut · Papercut Lyrics';
      playAudio();
    } catch (error) {
      console.error(error);
      if (token === state.loadToken) {
        els.loading.hidden = true;
        showToast('DEMO FAILED TO BUILD: ' + (error.message || 'UNKNOWN ERROR').toUpperCase());
        await goHome();
      }
    } finally {
      state.demoBusy = false;
    }
  }

  /* ============================================================
     LYRICS PANEL
     ============================================================ */

  function setPanelStatus(text, kind) {
    els.lyricStatus.textContent = text;
    els.lyricStatus.className = 'modal-status' + (kind ? ' is-' + kind : '');
  }

  function populatePanelFields() {
    if (!state.track) return;
    els.fieldArtist.value = state.track.artist || '';
    els.fieldTitle.value = state.track.title || '';
    els.panelTrackLabel.textContent = ((state.track.artist || 'UNKNOWN ARTIST') + ' — ' + (state.track.title || '')).toUpperCase();
    els.lookupNote.textContent = 'Uses the free LRCLIB database.';
  }

  function openPanel(options) {
    options = options || {};
    if (!state.track) return;
    if (!els.lyricPanel.hidden) return;

    state.resumeAfterPanel = state.playing;
    audio.pause();
    clearTimeout(state.controlsTimer);
    els.controls.classList.remove('is-visible');

    populatePanelFields();
    els.lyricsInput.value = state.lyricSourceText || '';
    if (options.status) setPanelStatus(options.status, options.kind || '');
    else if (state.lines.length) setPanelStatus('Current lyrics are loaded below. Search again, paste new lyrics, or nudge the sync.', '');
    else setPanelStatus('Search again or paste your own lyrics below.', '');

    els.lyricPanel.hidden = false;
    state.panelOpen = true;

    setTimeout(() => {
      if (els.lyricPanel.hidden) return;
      if (options.focus === 'textarea') els.lyricsInput.focus();
      else { els.fieldTitle.focus(); els.fieldTitle.select(); }
    }, 40);
  }

  function closePanel(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (els.lyricPanel.hidden) return;
    els.lyricPanel.hidden = true;
    state.panelOpen = false;
    const shouldResume = state.resumeAfterPanel;
    state.resumeAfterPanel = false;
    if (shouldResume && state.track && audio.currentTime < (state.track.duration || Infinity) - 0.15) {
      playAudio();
    } else {
      showControls();
    }
  }

  async function panelLookup() {
    if (!state.track) return;
    const artist = els.fieldArtist.value.trim();
    const title = els.fieldTitle.value.trim();
    if (!artist && !title) {
      setPanelStatus('Add an artist or a song title first.', 'bad');
      return;
    }
    els.btnLookup.disabled = true;
    els.lookupNote.textContent = 'SEARCHING LRCLIB…';
    setPanelStatus('Looking for a timed match…', '');

    try {
      const result = await api.lookupLyrics({
        title, artist, album: state.track.album || '', duration: state.track.duration || 0
      });
      if (els.lyricPanel.hidden) return;
      if (!result || !result.ok) {
        setPanelStatus((result && result.error) || 'Lookup failed.', 'bad');
        els.lookupNote.textContent = 'Check your connection or paste lyrics manually.';
        return;
      }
      const item = result.result;
      if (item && (item.syncedLyrics || item.plainLyrics)) {
        const text = item.syncedLyrics || item.plainLyrics;
        els.lyricsInput.value = text;
        const applied = applyLyricsText(text, {
          source: 'LRCLIB',
          hasTiming: Boolean(item.syncedLyrics),
          trackName: item.trackName || '',
          artistName: item.artistName || ''
        });
        if (!applied.ok) {
          setPanelStatus(applied.error || 'Could not read that lyrics result.', 'bad');
          return;
        }
        state.lyricSourceText = text;
        const synced = Boolean(item.syncedLyrics);
        setPanelStatus(
          'Found ' + (synced ? 'synced' : 'plain') + ' lyrics for “' + (item.trackName || title) + '” by ' + (item.artistName || artist) + '. ' +
          (synced ? 'Timing is exact.' : 'No timestamps were given, so the lines are auto-timed.') +
          ' Close this panel to keep watching.',
          synced ? '' : 'warn'
        );
        els.lookupNote.textContent = applied.lines.length + ' frames loaded.';
      } else if (item && item.instrumental) {
        els.lyricsInput.value = '♪';
        applyLyricsText('♪', { source: 'LRCLIB', hasTiming: true });
        setPanelStatus('LRCLIB marks this track as instrumental. An empty frame plays instead of words.', 'warn');
        els.lookupNote.textContent = 'Instrumental track.';
      } else {
        setPanelStatus('No lyrics found. Try a simpler artist or title spelling, or paste lyrics below.', 'bad');
        els.lookupNote.textContent = 'No match in LRCLIB.';
      }
    } catch (error) {
      if (els.lyricPanel.hidden) return;
      setPanelStatus('Lookup failed: ' + (error.message || 'unknown error'), 'bad');
      els.lookupNote.textContent = 'Check your connection or paste lyrics manually.';
    } finally {
      els.btnLookup.disabled = false;
    }
  }

  function panelApply() {
    if (!state.track) return;
    const text = els.lyricsInput.value;
    const applied = applyLyricsText(text, { source: 'CUSTOM' });
    if (!applied.ok) {
      setPanelStatus(applied.error || 'Could not read those lyrics.', 'bad');
      els.lookupNote.textContent = 'Nothing was changed.';
      return;
    }
    state.lyricSourceText = text;
    els.lyricPanel.hidden = true;
    state.panelOpen = false;
    state.resumeAfterPanel = false;
    els.lookupNote.textContent = 'Uses the free LRCLIB database.';
    const hasTimed = /\[\d{1,3}:\d{1,2}/.test(text);
    showToast(
      hasTimed
        ? 'YOUR TIMED LYRICS ARE LIVE — ' + applied.lines.length + ' FRAMES.'
        : 'LYRICS APPLIED — TIMING IS ESTIMATED ACROSS THE TRACK (' + applied.lines.length + ' FRAMES).',
      4200
    );
    if (audio.paused) playAudio();
    showControls();
  }

  /* ============================================================
     CONTROLS / EVENTS
     ============================================================ */

  function bindAudioEvents() {
    audio.addEventListener('play', () => {
      state.playing = true;
      updatePlaybackUI();
      showControls();
    });
    audio.addEventListener('pause', () => {
      state.playing = false;
      updatePlaybackUI();
      if (els.lyricPanel.hidden) showControls();
    });
    audio.addEventListener('ended', () => {
      state.playing = false;
      updatePlaybackUI();
      showControls();
    });
    audio.addEventListener('loadedmetadata', () => {
      if (!state.track) return;
      const d = getFiniteDuration();
      if (d > 0 && Math.abs(d - (state.track.duration || 0)) > 0.05) {
        state.track.duration = d;
        updateSeekBounds();
      }
    });
    audio.addEventListener('error', () => {
      if (!state.track || !audio.getAttribute('src')) return;
      state.playing = false;
      els.loading.hidden = true;
      updatePlaybackUI();
      showToast('THIS FILE COULD NOT BE PLAYED. TRY MP3, WAV, M4A, FLAC OR OGG.', 4800);
    });
    audio.addEventListener('volumechange', updateVolumeUI);
  }

  function bindControls() {
    els.btnPlay.addEventListener('click', togglePlay);
    els.btnPrevLine.addEventListener('click', () => { jumpLine(-1); });
    els.btnNextLine.addEventListener('click', () => { jumpLine(1); });
    els.btnOffsetDown.addEventListener('click', () => { nudgeOffset(-0.2); showControls(); });
    els.btnOffsetUp.addEventListener('click', () => { nudgeOffset(0.2); showControls(); });
    els.btnMute.addEventListener('click', toggleMute);
    els.btnLyrics.addEventListener('click', () => openPanel());
    els.btnChange.addEventListener('click', pickSongViaDialog);
    els.btnTitle.addEventListener('click', () => { goHome(); });
    els.btnFullscreen.addEventListener('click', async () => {
      if (api && api.toggleFullscreen) await api.toggleFullscreen();
      showControls();
    });

    els.volume.addEventListener('input', () => {
      const v = sliderVolume();
      if (v > 0 && audio.muted) audio.muted = false;
      if (v === 0) audio.muted = true;
      applyAudioGain();
      updateVolumeUI();
      showControls();
    });

    els.seek.addEventListener('pointerdown', () => {
      state.seeking = true;
      clearTimeout(state.controlsTimer);
    });
    const endSeek = () => {
      if (!state.seeking) return;
      state.seeking = false;
      showControls();
    };
    els.seek.addEventListener('pointerup', endSeek);
    els.seek.addEventListener('pointercancel', endSeek);
    els.seek.addEventListener('change', endSeek);
    els.seek.addEventListener('input', () => {
      if (!state.track) return;
      const dur = state.track.duration || getFiniteDuration() || 0;
      const value = clamp(parseFloat(els.seek.value) || 0, 0, dur || 1);
      setRangePct(els.seek, dur > 0 ? (value / dur) * 100 : 0);
      lastSeekPct = dur > 0 ? (value / dur) * 100 : 0;
      audio.currentTime = value;
    });

    // Auto-hide controls while the song plays.
    els.stage.addEventListener('mousemove', showControls);
    els.stage.addEventListener('pointerdown', showControls);
    els.stage.addEventListener('mouseleave', () => {
      if (state.playing && els.lyricPanel.hidden) {
        clearTimeout(state.controlsTimer);
        state.controlsTimer = setTimeout(() => {
          if (state.playing && els.lyricPanel.hidden && !state.seeking) els.controls.classList.remove('is-visible');
        }, 700);
      }
    });
  }

  function bindPanel() {
    els.btnLookup.addEventListener('click', panelLookup);
    els.btnApplyLyrics.addEventListener('click', panelApply);
    els.lyricPanel.querySelectorAll('[data-close-panel]').forEach((el) => el.addEventListener('click', closePanel));
    els.fieldArtist.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); panelLookup(); } });
    els.fieldTitle.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); panelLookup(); } });

    els.panelOffsetMinus.addEventListener('click', () => nudgeOffset(-0.2));
    els.panelOffsetPlus.addEventListener('click', () => nudgeOffset(0.2));
    els.panelOffsetReset.addEventListener('click', () => { state.offset = 0; updateOffsetUI(); });
  }

  function bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const target = e.target || {};
      const tag = String(target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea';
      const onButton = tag === 'button' || (target.closest && target.closest('button'));

      if (e.key === 'Escape') {
        if (!els.lyricPanel.hidden) { e.preventDefault(); closePanel(); return; }
        if (state.fullscreen) { e.preventDefault(); api.toggleFullscreen(); return; }
        return;
      }
      if (typing) return;
      if (!els.lyricPanel.hidden) return;
      if (els.app.dataset.view !== 'player' || !state.track) return;

      if (e.code === 'Space') {
        if (onButton) return; // let the focused button click itself
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(e.shiftKey ? 15 : 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(e.shiftKey ? -15 : -5);
      } else if (e.key === ']') {
        e.preventDefault();
        jumpLine(1);
      } else if (e.key === '[') {
        e.preventDefault();
        jumpLine(-1);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        api.toggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        openPanel();
      } else if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        pickSongViaDialog();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        goHome();
      } else if (e.key === 'Home') {
        e.preventDefault();
        audio.currentTime = 0;
        showControls();
      }
    });
  }

  function bindDragAndDrop() {
    let depth = 0;
    const hasFiles = (e) => {
      const dt = e.dataTransfer;
      if (!dt) return false;
      if (dt.types) {
        for (let i = 0; i < dt.types.length; i++) if (dt.types[i] === 'Files') return true;
      }
      return false;
    };

    window.addEventListener('dragenter', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      state.dragDepth = depth;
      if (!els.lyricPanel.hidden) return;
      els.dropOverlay.classList.add('is-on');
    });
    window.addEventListener('dragover', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });
    window.addEventListener('dragleave', (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      state.dragDepth = depth;
      if (depth === 0) els.dropOverlay.classList.remove('is-on');
    });
    window.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      state.dragDepth = 0;
      els.dropOverlay.classList.remove('is-on');
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length > 0) {
        ensureAudioGraph(); // still inside the drop gesture
        if (!els.lyricPanel.hidden) closePanel();
        handleDroppedFile(files[0]);
      }
    });

    // Stop the window from navigating when something is dropped outside the drop zone.
    document.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
    document.addEventListener('drop', (e) => { if (hasFiles(e)) e.preventDefault(); });
  }

  function bindStaticControls() {
    els.btnPick.addEventListener('click', pickSongViaDialog);
    els.btnDemo.addEventListener('click', () => { startDemo(); });

    if (api && api.onFullscreenChange) {
      api.onFullscreenChange((value) => {
        state.fullscreen = Boolean(value);
        showControls();
      });
    }

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      lastUiCheckAt = -1;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        measureStage();
        if (els.app.dataset.view === 'home') {
          placeHomeDecor(true);
          return;
        }
        if (!state.track) return;
        if (state.currentIndex >= 0 && state.lines[state.currentIndex] && state.currentVisual) {
          renderScene(state.currentIndex, { instant: true, keepVisual: true });
        } else if (state.currentIndex < 0) {
          renderScene(-1, { instant: true });
        }
      }, 130);
    });
  }

  /* ============================================================
     MAIN LOOP
     ============================================================ */

  function measureStage() {
    const rect = els.stage.getBoundingClientRect();
    state.stageW = Math.max(320, Math.round(rect.width || 1280));
    state.stageH = Math.max(240, Math.round(rect.height || 720));
  }

  // Camera move time for a sweep into this line (seconds). Uses the line's own timestamps.
  function sweepDurationFor(index) {
    const line = state.lines[index];
    const span = Math.max(0.25, ((line && line.end) || (line && line.start + 1) || 1) - (line && line.start ? line.start : 0));
    return clamp(span * 0.36, 0.42, 0.92);
  }

  /* ---------- transition planner: knows the move and its exact length before display ---------- */

  function ensureVisualChain() {
    const shift = state.palette ? state.palette.shift : 0;
    if (!state.visualChain || state.visualChain.lines !== state.lines || state.visualChain.shift !== shift) {
      state.visualChain = { lines: state.lines, shift, map: new Map() };
    }
    return state.visualChain;
  }

  function rememberVisual(index, visual) {
    if (index < 0 || !visual || !state.lines[index]) return;
    ensureVisualChain().map.set(index, visual);
  }

  // The visual a line will get, worked out silently from the line text and the line before it.
  function visualFor(index) {
    if (index < 0 || !state.lines[index]) return null;
    const chain = ensureVisualChain();
    if (chain.map.has(index)) return chain.map.get(index);
    const line = state.lines[index];
    let visual;
    if (line.kind === 'interlude') {
      visual = interludeVisual(index);
    } else {
      visual = chooseVisual(line, index, index > 0 ? visualFor(index - 1) : null);
    }
    chain.map.set(index, visual);
    return visual;
  }

  // The move a line will enter with. Pure: nothing is drawn.
  function transitionKindFor(index, sequential) {
    if (index < 0) return 'placeholder';
    if (index === 0 || !sequential) return 'cut';
    const prev = state.lines[index - 1];
    if (!prev) return 'cut';
    return isSweepInto(index) ? 'sweep' : 'cut';
  }

  function revealPlan(line, visual) {
    if (line.kind === 'interlude' || !String(line.text || '').trim()) return [];
    const words = splitWords(line.text);
    const rowCount = chooseRowCount(words, visual.layout, line.kind || 'line');
    const rows = partitionRows(words, rowCount);
    const chipRow = visual.layout === 'chip' ? (rows.length === 1 ? 0 : 1) : -1;
    return rows.map((r, i) => ({ count: r.length, chip: i === chipRow }));
  }

  // Exact end time of a cut scene, from the same numbers animateSceneIn uses.
  function cutRevealEndMs(rows, extraDelay) {
    const C = ANIM.cut;
    const scale = prefersReducedMotion ? ANIM.reducedScale : 1;
    let end = 0;
    rows.forEach((row, r) => {
      end = Math.max(end, C.rowDelay + r * C.rowStep + C.rowDur * scale);
      if (row.chip) {
        end = Math.max(end, C.chipDelay + r * C.chipStep + C.chipDur * scale);
      } else if (row.count > 0) {
        const wi = Math.min(row.count - 1, C.wordMax);
        end = Math.max(end, C.wordDelay + r * C.rowStep + wi * C.wordStagger + C.wordDur * scale);
      }
    });
    return Math.max(end, C.ruleDelay + C.ruleDur * scale) + (extraDelay == null ? (ANIM.cutInDelay || 0) : extraDelay);
  }

  function cutTotalMs(rows, extraDelay) {
    const C = ANIM.cut;
    let end = cutRevealEndMs(rows, extraDelay);
    // Two captions (i = 0 and i = 1) and the ghost words fade in.
    end = Math.max(end, C.capDelay + C.capStep + C.capDur, ANIM.ghostInMs);
    if (!prefersReducedMotion) {
      end = Math.max(end, ANIM.wipeDur, ANIM.flashDur, ANIM.bgClipDur, C.barDelay + C.barDur, C.blockDelay + C.blockDur);
    }
    return end;
  }

  // Exact end time of the text reveal inside a sweep frame, from the numbers revealFrameType uses.
  function sweepRevealEndMs(rows) {
    const S = ANIM.sweep;
    let end = 0;
    rows.forEach((row, r) => {
      end = Math.max(end, S.rowDelay + r * S.rowStep + S.rowDur);
      if (!row.chip && row.count > 0) {
        const wi = Math.min(row.count - 1, S.wordMax);
        end = Math.max(end, S.wordDelay + r * S.rowStep + wi * S.wordStagger + S.wordDur);
      }
    });
    return Math.max(end, S.ruleDelay + S.ruleDur);
  }

  // Short lines stay on screen a little longer: their move starts later and runs
  // faster, so the move still settles at the same point relative to the line start.
  const SHORT_SPAN_FOR_SPEED = 2.4;
  const MIN_MOVE_SCALE = 0.5;
  function moveScaleFor(index) {
    if (index < 0) return 1;
    const line = state.lines[index];
    if (!line) return 1;
    const span = Math.max(0.25, (line.end || line.start + 1) - line.start);
    const prev = state.lines[index - 1];
    const prevSpan = prev ? Math.max(0.25, (prev.end || line.start) - prev.start) : SHORT_SPAN_FOR_SPEED;
    const room = Math.min(span, prevSpan);
    if (room >= SHORT_SPAN_FOR_SPEED) return 1;
    return clamp(room / SHORT_SPAN_FOR_SPEED, MIN_MOVE_SCALE, 1);
  }

  // Pure plan for a line: transition type, exact settle time, and the lead it needs. No DOM work.
  function planFor(index) {
    const line = state.lines[index];
    if (!line) return null;
    const kind = transitionKindFor(index, true);
    const visual = visualFor(index);
    const rows = revealPlan(line, visual);
    let durationMs;
    if (kind === 'sweep') durationMs = Math.max(sweepDurationFor(index) * 1000, sweepRevealEndMs(rows));
    else {
      const prevLine = index > 0 ? state.lines[index - 1] : null;
      const softAfterInterlude = Boolean(prevLine && prevLine.kind === 'interlude');
      durationMs = softAfterInterlude
        ? cutTotalMs(rows, ANIM.softReturnDelay || ANIM.cutInDelay || 0)
        : cutTotalMs(rows);
    }
    durationMs *= moveScaleFor(index);
    return { index, kind, visual, rows: rows.length, durationMs, lead: durationMs / 1000 + ANIM.leadMargin };
  }

  // How early a line starts to enter. The move finishes a little after the line starts,
  // so the old line stays longer and the new line plays during the end of its move.
  function leadFor(index) {
    const line = state.lines[index];
    if (!line || index <= 0) return 0;
    const plan = planFor(index);
    if (!plan) return 0;
    const prev = state.lines[index - 1];
    const prevSpan = Math.max(0.3, (prev.end || line.start) - prev.start);
    const lead = Math.max(0.06, plan.lead - ANIM.leadOverlap);
    // Use less than half of the previous line, and keep the previous line readable.
    return Math.min(lead, prevSpan * 0.46, Math.max(0, prevSpan - 0.28));
  }

  function displayIndexAt(time) {
    const lines = state.lines;
    if (lines.length === 0) return -1;
    // The intro title card stays until the first lyric starts. When lyrics start
    // at once, its hold time is one second.
    if (lines.length > 1 && lines[0] && lines[0].kind === 'title' && lines[0].hold && time < lines[0].hold) return 0;
    const raw = L.findLineIndex(lines, time);
    const next = raw + 1;
    if (next < lines.length) {
      const lead = leadFor(next);
      if (lead > 0 && time >= lines[next].start - lead && time < lines[next].start) return next;
    }
    return raw;
  }

  function tick(now) {
    requestAnimationFrame(tick);

    // When the panel is closed (display: none) or the waveform is hidden, do no work.
    if (lastUiCheckAt < 0 || now >= lastUiCheckAt) {
      lastUiCheckAt = now + 500;
      uiHidden = els.app.getClientRects().length === 0;
      uiWaveHidden = !els.waveform || els.waveform.getClientRects().length === 0;
    }
    if (uiHidden) {
      fx.lastNow = 0;
      return;
    }

    if (els.app.dataset.view === 'player' && state.track) {
      const time = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      const dur = (state.track && state.track.duration) || getFiniteDuration() || 0;
      state.audioT = time;

      updateEnergy(now, time);
      updateStageBloom();

      if (!state.staticMode) {
        const effectiveTime = time - state.offset;
        const index = state.lines.length > 0 ? displayIndexAt(effectiveTime) : -1;
        if (index !== state.currentIndex) {
          const prevIndex = state.currentIndex;
          const prevLine = state.lines[prevIndex];
          const nextLine = state.lines[index];
          if (prevLine && prevLine.kind === 'interlude' && nextLine && nextLine.kind !== 'interlude' && state.currentCoverEl) {
            // Send the cover back to the sidebar. The next lyric (or end title card)
            // starts at once under the flight.
            animateCoverReturn(state.currentCoverEl);
          }
          const sequential = prevIndex >= 0 && index === prevIndex + 1;
          // After an interlude the cover has just left. Start the next lyric fresh
          // instead of sweeping from the old interlude frame.
          const leftInterlude = Boolean(prevLine && prevLine.kind === 'interlude');
          const kind = leftInterlude ? 'cut' : transitionKindFor(index, sequential);
          if (!leftInterlude && sequential && kind === 'sweep') {
            if (!enterSweep(prevIndex, index, now)) renderScene(index, {});
          } else {
            renderScene(index, leftInterlude ? { softEnter: true } : {});
          }
        }

        updateCamera(now);
        updateActiveMotion(now);
      }

      const clock = L.formatClock(time);
      const totalClock = L.formatClock(dur);
      const precise = L.formatPrecise(time);
      setText(els.timeCurrent, clock);
      setText(els.timeTotal, totalClock);
      setText(els.topTime, precise);

      if (!state.seeking) {
        const pct = dur > 0 ? clamp((time / dur) * 100, 0, 100) : 0;
        if (Math.abs(pct - lastSeekPct) > 0.02) {
          lastSeekPct = pct;
          els.seek.value = String(Math.min(time, dur || time));
          setRangePct(els.seek, pct);
          els.bottomProgressFill.style.width = pct.toFixed(2) + '%';
        }
      }
    } else {
      state.audioT = 0;
      updateEnergy(now, 0);
      updateStageBloom();
    }

    if (!uiWaveHidden) updateWaveform(now);
    tickGhosts(now);
    updateFx(now);
  }

  /* ============================================================
     INIT
     ============================================================ */

  function init() {
    measureStage();
    buildWaveform();
    audio.muted = sliderVolume() === 0;
    applyAudioGain();
    updateVolumeUI();
    updateOffsetUI();
    showHomeDecor(true);
    bindAudioEvents();
    bindControls();
    bindSongSearch();
    refreshCookieUI();
    bindPanel();
    if (api && api.onSongProgress) {
      api.onSongProgress((p) => {
        if (!state.downloadBusy) return;
        if (p.phase === 'convert' || p.phase === 'done') setSearchProgress('CONVERTING TO MP3…', 100);
        else setSearchProgress('DOWNLOADING ' + (Number(p.percent) || 0) + '%', Number(p.percent) || 0);
      });
    }
    bindKeyboard();
    bindDragAndDrop();
    bindStaticControls();

    window.addEventListener('beforeunload', () => {
      if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
    });

    requestAnimationFrame(tick);
  }

  // Small hook for automated checks. It does not change normal behavior.
  window.PapercutDebug = {
    state,
    renderScene,
    applyLyricsText,
    loadExternalTrack,
    unloadExternalTrack,
    updateTrackArtwork,
    openLocalTrack,
    startDemo,
    isSweepInto,
    isInterlude,
    leadFor,
    sweepDurationFor,
    fx,
    displayIndexAt,
    planFor,
    visualFor,
    transitionKindFor,
    ANIM,
    buildPalette,
    coverColorsFor,
    setSideBreak,
    gainFromSlider
  };

  init();
})();
