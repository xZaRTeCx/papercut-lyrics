/* ============================================================
   PAPERCUT LYRICS — Spicetify extension
   Adds a "Papercut Lyrics" button next to the Lyrics button in
   Spotify's playbar. It opens Papercut over the center main view AND
   the right sidebar: the real sidebar is hidden while open, and
   Papercut draws its own Spotify-like sidebar in the same place with
   cover, title, artist, play controls, and a real like button.
   Interludes fly the cover out of the Papercut sidebar and back into it.
   Built from src/ by spicetify/build.js. Do not edit the built copy.
   ============================================================ */
(function () {
  'use strict';

  var PAPERCUT_CSS = /*__PAPERCUT_CSS__*/"";
  var PAPERCUT_HTML = /*__PAPERCUT_HTML__*/"";
  var PAPERCUT_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5.6h18v2.3H3zm0 5.05h12.6v2.3H3zm0 5.05h18v2.3H3z"/></svg>';

  var EXTRA_CSS = [
    ':host { display: block; }',
    '#topbar, #bottombar, #btn-title, #controls, #home, #lyric-panel, #loading, #toast, #drop-overlay { display: none !important; }',
    '#app { width: 100% !important; height: 100% !important; grid-template-rows: minmax(0, 1fr) !important; border-radius: 0 !important; }',
    '#pcx-panels { position: absolute; inset: 0; z-index: 1; }',
    '#pcx-center-card { position: absolute; overflow: hidden; border-radius: 10px; background: #05090d; box-shadow: 0 0 0 1px rgba(255, 255, 255, .06); z-index: 2; }',
    '#pcx-empty { position: absolute; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 24px; text-align: center; background: #05090d; color: #fff; font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; pointer-events: none; }',
    '#pcx-empty[hidden] { display: none !important; }',
    '#pcx-empty strong { font-size: 22px; font-weight: 700; }',
    '#pcx-empty span { font-size: 13px; color: rgba(255, 255, 255, .58); }',
    '#pcx-flight { position: absolute; inset: 0; z-index: 60; pointer-events: none; overflow: visible; }',
    '#pcx-sidebar { position: absolute; box-sizing: border-box; display: flex; flex-direction: column; padding: var(--pc-side-pad, 18px); border-radius: 10px; overflow: hidden; background: linear-gradient(180deg, #181818 0%, #121212 100%); color: #fff; font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; box-shadow: 0 0 0 1px rgba(255, 255, 255, .07); z-index: 1; }',
    '#pcx-head { position: absolute; top: 0; left: 0; right: 0; height: 46px; z-index: 80; display: flex; align-items: center; justify-content: flex-end; padding: 0 10px; pointer-events: none; }',
    '#pcx-close { pointer-events: auto; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; border: 1px solid rgba(255, 255, 255, .22); border-radius: 999px; background: rgba(5, 9, 13, .55); color: #eef3f5; font-family: var(--mono); font-size: 14px; line-height: 1; cursor: pointer; transition: background .16s, color .16s, border-color .16s; }',
    '#pcx-close:hover { background: #17c3ea; border-color: #17c3ea; color: #041017; }',
    '.pcx-side-head { flex: none; height: 20px; display: flex; align-items: center; margin-bottom: 12px; color: rgba(255, 255, 255, .58); font-family: var(--mono); font-size: 10.5px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; white-space: nowrap; }',
    '.pcx-side-head::before { content: ""; width: 6px; height: 6px; flex: none; margin-right: 8px; border-radius: 50%; background: var(--pc-accent, #17c3ea); box-shadow: 0 0 10px var(--pc-accent, #17c3ea); }',
    '.pcx-side-body { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; }',
    '.pcx-side-art-slot { position: relative; flex: none; align-self: center; width: var(--pc-art-size, 260px); height: var(--pc-art-size, 260px); border-radius: 8px; }',
    '.pcx-side-art-clip { position: absolute; inset: 0; border-radius: 8px; overflow: hidden; background: #282828; box-shadow: var(--cover-visual-shadow, 0 18px 46px rgba(0, 0, 0, .52), 0 0 0 1px rgba(255, 255, 255, .10)); }',
    '.pcx-side-art-old, .pcx-side-art-img { position: absolute; inset: 0; border-radius: 8px; background-size: cover; background-position: center; }',
    '.pcx-side-art-old::after, .pcx-side-art-img::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; background: var(--cover-visual-sheen, linear-gradient(140deg, rgba(255, 255, 255, .16) 0%, rgba(255, 255, 255, 0) 34%, rgba(0, 0, 0, .18) 100%)); }',
    '.pcx-side-art-old { opacity: 0; }',
    '.pcx-side-art-img { opacity: 1; will-change: opacity; }',
    '.pcx-side-art-ph { position: absolute; inset: -14%; background-color: #2b2b2b; background-image: var(--pc-art-url, none); background-size: cover; background-position: center; filter: blur(18px) brightness(.5) saturate(1.15); transform: scale(1.14); opacity: 0; transition: none; will-change: opacity, transform; }',
    '#pcx-sidebar.is-break .pcx-side-art-ph { opacity: 1; transition: opacity .42s cubic-bezier(.22,.61,.36,1); animation: pcxPhPulse 3s ease-in-out infinite; }',
    '@keyframes pcxPhPulse { 0%, 100% { transform: scale(1.14); } 50% { transform: scale(1.165); } }',
    '.pcx-like { position: absolute; top: 10px; right: 10px; z-index: 2; display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 8px; background: rgba(0, 0, 0, .52); color: #fff; cursor: pointer; opacity: 1; visibility: visible; backdrop-filter: blur(8px); transition: opacity .24s cubic-bezier(.22,.61,.36,1), transform .24s cubic-bezier(.22,1.2,.36,1), color .22s ease, background .2s ease, visibility 0s linear 0s; will-change: transform; }',
    '.pcx-like:hover { background: rgba(0, 0, 0, .74); transform: scale(1.06); }',
    '.pcx-like:active { transform: scale(.94); }',
    '.pcx-like svg { width: 20px; height: 20px; display: block; transition: transform .3s cubic-bezier(.22,1.2,.36,1); will-change: transform; }',
    '.pcx-like.is-liked svg { animation: pcxLikePop .44s cubic-bezier(.22,1.2,.36,1); }',
    '@keyframes pcxLikePop { 0% { transform: scale(1); } 42% { transform: scale(1.24); } 100% { transform: scale(1); } }',
    '.pcx-like svg path { fill: transparent; stroke: currentColor; stroke-width: 1.9; stroke-linejoin: round; transition: fill .22s ease; }',
    '.pcx-like.is-liked { color: var(--pc-accent, #17c3ea); }',
    '.pcx-like.is-liked svg path { fill: currentColor; }',
    '#pcx-sidebar.is-break .pcx-like { opacity: 0; visibility: hidden; pointer-events: none; transition: opacity .24s cubic-bezier(.4,0,.2,1), transform .24s ease, color .22s ease, background .2s ease, visibility 0s linear .24s; }',
    '.pcx-side-controls { flex: none; display: flex; align-items: center; justify-content: center; gap: 26px; height: 56px; margin-top: 18px; }',
    '.pcx-ctrl { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: rgba(255, 255, 255, .84); cursor: pointer; transition: color .2s ease, transform .24s cubic-bezier(.22,1.2,.36,1); will-change: transform; }',
    '.pcx-ctrl:hover { color: var(--pc-accent, #17c3ea); transform: scale(1.08); }',
    '.pcx-ctrl:active { transform: scale(.92); }',
    '.pcx-ctrl svg { width: 26px; height: 26px; display: block; }',
    '.pcx-ctrl svg path { fill: currentColor; }',
    '.pcx-ctrl-play { position: relative; width: 54px; height: 54px; flex: none; background: var(--pc-accent, #17c3ea); color: var(--pc-accent-ink, #061015); box-shadow: 0 8px 22px rgba(0, 0, 0, .36); transition: color .2s ease, transform .26s cubic-bezier(.22,1.2,.36,1), box-shadow .26s cubic-bezier(.22,1,.36,1); }',
    '.pcx-ctrl-play:hover { color: var(--pc-accent-ink, #061015); transform: scale(1.06); box-shadow: 0 10px 26px rgba(0, 0, 0, .42), 0 0 0 4px rgba(255, 255, 255, .10); }',
    '.pcx-ctrl-play:active { transform: scale(.93); }',
    '.pcx-ctrl-play svg { position: absolute; left: 50%; top: 50%; width: 25px; height: 25px; margin: -12.5px 0 0 -12.5px; transition: opacity .26s ease, transform .34s cubic-bezier(.22,1.2,.36,1); will-change: transform, opacity; }',
    '.pcx-ctrl-play .pcx-ico-play { opacity: 1; transform: scale(1) rotate(0deg); }',
    '.pcx-ctrl-play .pcx-ico-pause { opacity: 0; transform: scale(.5) rotate(-30deg); }',
    '.pcx-ctrl-play.is-playing .pcx-ico-play { opacity: 0; transform: scale(.5) rotate(30deg); }',
    '.pcx-ctrl-play.is-playing .pcx-ico-pause { opacity: 1; transform: scale(1) rotate(0deg); }',
    '.pcx-side-meta { flex: none; margin-top: 18px; min-height: 52px; text-align: left; opacity: 1; visibility: visible; transition: opacity .34s cubic-bezier(.22,.61,.36,1), visibility 0s linear 0s; }',
    '#pcx-sidebar.is-break .pcx-side-meta { opacity: 0; visibility: hidden; transition: opacity .26s cubic-bezier(.4,0,.2,1), visibility 0s linear .26s; }',
    '@media (prefers-reduced-motion: reduce) { #pcx-sidebar.is-break .pcx-side-art-ph { animation: none; transition: none; } .pcx-like.is-liked svg { animation: none; } .pcx-like, .pcx-like svg, .pcx-ctrl, .pcx-ctrl-play, .pcx-ctrl-play svg, .pcx-side-meta { transition-duration: .01s !important; } }',
    '.pcx-side-title { font-size: 22px; font-weight: 700; line-height: 1.2; color: #fff; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }',
    '.pcx-side-artist { margin-top: 5px; font-size: 14px; line-height: 1.3; color: rgba(255, 255, 255, .64); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.pcx-ctrl:focus-visible, .pcx-like:focus-visible { outline: 2px solid var(--pc-accent, #17c3ea); outline-offset: 2px; }'
  ].join('\n');

  var HEART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3c-.3 0-.6-.1-.8-.3C7.6 17 4.2 14 4.2 10.2 4.2 7.5 6.2 5.5 8.8 5.5c1.3 0 2.5.6 3.2 1.6.7-1 1.9-1.6 3.2-1.6 2.6 0 4.6 2 4.6 4.7 0 3.8-3.4 6.8-7 9.8-.2.2-.5.3-.8.3z"/></svg>';
  var PREV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2.2v12H6zm12 1.2v9.6L9.6 12z"/></svg>';
  var NEXT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.8 6H18v12h-2.2zM6 7.2 14.4 12 6 16.8z"/></svg>';
  var PLAY_SVG = '<svg class="pcx-ico-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.8 5.2 19 12 7.8 18.8z"/></svg>';
  var PAUSE_SVG = '<svg class="pcx-ico-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 5h4v14h-4zm6.8 0h4v14h-4z"/></svg>';
  var SIDEBAR_HTML = [
    '<div class="pcx-side-head">NOW PLAYING</div>',
    '<div class="pcx-side-body">',
      '<div id="pcx-side-art-slot" class="pcx-side-art-slot">',
        '<div class="pcx-side-art-clip">',
          '<div id="pcx-side-art-old" class="pcx-side-art-old" aria-hidden="true"></div>',
          '<div id="pcx-side-art-img" class="pcx-side-art-img" role="img" aria-label="Album cover"></div>',
          '<div id="pcx-side-art-ph" class="pcx-side-art-ph" aria-hidden="true"></div>',
        '</div>',
        '<button id="pcx-like" class="pcx-like" type="button" aria-label="Save to Liked Songs" title="Save to Liked Songs" aria-pressed="false">' + HEART_SVG + '</button>',
      '</div>',
      '<div class="pcx-side-meta">',
        '<div id="pcx-side-title" class="pcx-side-title">Nothing playing</div>',
        '<div id="pcx-side-artist" class="pcx-side-artist"></div>',
      '</div>',
      '<div class="pcx-side-controls">',
        '<button id="pcx-prev" class="pcx-ctrl" type="button" aria-label="Previous song" title="Previous song">' + PREV_SVG + '</button>',
        '<button id="pcx-playpause" class="pcx-ctrl pcx-ctrl-play" type="button" aria-label="Pause" title="Pause">' + PLAY_SVG + PAUSE_SVG + '</button>',
        '<button id="pcx-next" class="pcx-ctrl" type="button" aria-label="Next song" title="Next song">' + NEXT_SVG + '</button>',
      '</div>',
    '</div>'
  ].join('');

  /* ---------- Papercut lyric parser (src/lyrics.js, unchanged) ---------- */
  /*__PAPERCUT_LYRICS__*/

  /* ---------- Papercut visual engine (src/app.js as a boot function) ---------- */
  /*__PAPERCUT_APP__*/

  /* ---------- Spicetify bridge ---------- */

  var hostEl = null;
  var shadowRoot = null;
  var debugRef = null;
  var isOpen = false;
  var buttonEl = null;
  var buttonObserver = null;
  var playerBound = false;
  var routeBound = false;
  var loadSeq = 0;
  var lyricsCache = typeof Map !== 'undefined' ? new Map() : null;
  var mountedView = null;
  var mountedSidebar = null;
  var centerCardEl = null;
  var sidebarEl = null;
  var flightEl = null;
  var lastBoundsKey = '';
  var viewObserver = null;
  var observedView = null;
  var observedSidebar = null;
  var sidebarBound = false;
  var sidebarTrackKey = '';
  var sidebarMetaKey = '';
  var sidebarArtUrl = '';
  var sidebarArtSeq = 0;
  var openRouteKey = '';
  var extState = { tries: 0, ready: false, open: false, error: '' };
  window.__papercutExt = extState;
  var clock = { pos: 0, at: 0, playing: false, duration: 0 };
  var currentTrackKey = '';

  function clockTime() {
    if (!clock.playing) return clock.pos;
    var t = clock.pos + (performance.now() - clock.at) / 1000;
    return clock.duration > 0 ? Math.min(t, clock.duration) : t;
  }

  // Newer Spotify builds do not expose Spicetify.Player.origin (and with it
  // Spicetify.Player.data / getProgress). PlayerAPI.getState() still works.
  function playerState() {
    try {
      var api = window.Spicetify && Spicetify.Platform && Spicetify.Platform.PlayerAPI;
      if (api && typeof api.getState === 'function') {
        var st = api.getState();
        if (st && typeof st === 'object') return st;
      }
    } catch (error) { /* ignore */ }
    return null;
  }

  function readPlayback() {
    var st = playerState();
    if (st && typeof st.isPaused === 'boolean' && typeof st.positionAsOfTimestamp === 'number') {
      var playing = !st.isPaused;
      var posMs = st.positionAsOfTimestamp;
      var durMs = Number(st.duration) || 0;
      if (playing && typeof st.timestamp === 'number') {
        var delta = Date.now() - st.timestamp;
        if (delta > 0) posMs += delta;
      }
      if (durMs > 0) posMs = Math.min(posMs, durMs);
      return { playing: playing, pos: Math.max(0, posMs) / 1000 };
    }
    try {
      return {
        playing: Boolean(Spicetify.Player.isPlaying && Spicetify.Player.isPlaying()),
        pos: ((Spicetify.Player.getProgress && Spicetify.Player.getProgress()) || 0) / 1000
      };
    } catch (error) {
      return { playing: false, pos: 0 };
    }
  }

  function syncClock(force) {
    if (!window.Spicetify || (!Spicetify.Player && !playerState())) return;
    var playback = readPlayback();
    var playing = playback.playing;
    var pos = playback.pos;
    var drift = Math.abs(clockTime() - pos);
    if (force || playing !== clock.playing || drift > 0.45) {
      clock.pos = Math.max(0, pos);
      clock.at = performance.now();
    }
    clock.playing = playing;
    if (isOpen && debugRef) debugRef.state.playing = clock.playing;
  }

  // The Papercut engine reads its clock from the audio element.
  // These per-element properties route that clock to Spotify playback.
  function installClock(audioEl) {
    function seekTo(sec) {
      sec = Math.max(0, Number(sec) || 0);
      if (clock.duration > 0) sec = Math.min(sec, clock.duration);
      try {
        if (window.Spicetify && Spicetify.Player && Spicetify.Player.seek) Spicetify.Player.seek(Math.round(sec * 1000));
      } catch (error) { /* ignore */ }
      clock.pos = sec;
      clock.at = performance.now();
    }
    Object.defineProperty(audioEl, 'currentTime', { configurable: true, get: clockTime, set: seekTo });
    Object.defineProperty(audioEl, 'duration', { configurable: true, get: function () { return clock.duration || 0; } });
    Object.defineProperty(audioEl, 'paused', { configurable: true, get: function () { return !clock.playing; } });
    Object.defineProperty(audioEl, 'ended', { configurable: true, get: function () { return false; } });
    Object.defineProperty(audioEl, 'volume', { configurable: true, get: function () { return 1; }, set: function () {} });
    Object.defineProperty(audioEl, 'muted', { configurable: true, get: function () { return false; }, set: function () {} });
    audioEl.load = function () {};
    audioEl.play = function () { return Promise.resolve(); };
    audioEl.pause = function () {};
    audioEl.removeAttribute = function () {};
  }

  /* ---------- LRCLIB lookup (same rules as the desktop app) ---------- */

  function normalized(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
      .replace(/\b(feat|ft|featuring)\.?\s+[^,]+/g, ' ')
      .replace(/[^a-z0-9\u00c0-\u024f\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function rawExact(value) {
    return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function lrclibRequest(pathname, params) {
    return new Promise(function (resolve, reject) {
      var url;
      try {
        url = new URL('https://lrclib.net/api/' + pathname);
      } catch (error) {
        reject(error);
        return;
      }
      Object.keys(params || {}).forEach(function (key) {
        var value = params[key];
        if (value !== undefined && value !== null && String(value).trim() !== '') url.searchParams.set(key, String(value).trim());
      });
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, 9000);
      fetch(url.toString(), { headers: { Accept: 'application/json' }, signal: controller ? controller.signal : undefined })
        .then(function (response) {
          clearTimeout(timer);
          if (!response.ok) {
            if (response.status === 404) { resolve(null); return; }
            reject(new Error('Lyrics service returned ' + response.status));
            return;
          }
          resolve(response.json());
        })
        .catch(function (error) {
          clearTimeout(timer);
          reject(error);
        });
    });
  }

  function scoreCandidate(item, wanted, duration) {
    if (!item) return -Infinity;
    var score = 0;
    var itemTitle = normalized(item.trackName);
    var itemArtist = normalized(item.artistName);
    var itemAlbum = normalized(item.albumName);
    if (itemTitle && wanted.title && itemTitle === wanted.title) {
      score += 60;
      if (wanted.titleExact && rawExact(item.trackName) === wanted.titleExact) score += 9;
    } else if (itemTitle && wanted.title && (itemTitle.indexOf(wanted.title) !== -1 || wanted.title.indexOf(itemTitle) !== -1)) {
      score += 32;
    }
    if (itemArtist && wanted.artist) {
      if (itemArtist === wanted.artist) {
        score += 45;
        if (wanted.artistExact && rawExact(item.artistName) === wanted.artistExact) score += 5;
      } else if (itemArtist.indexOf(wanted.artist) !== -1 || wanted.artist.indexOf(itemArtist) !== -1) {
        score += 22;
      }
    }
    if (itemAlbum && wanted.album && itemAlbum === wanted.album) score += 10;
    if (item.syncedLyrics) score += 30;
    else if (item.instrumental) score += 12;
    else if (item.plainLyrics) score += 8;
    if (Number.isFinite(duration) && duration > 0 && Number.isFinite(item.duration) && item.duration > 0) {
      var delta = Math.abs(item.duration - duration);
      if (delta <= 2.5) score += 34;
      else if (delta <= 6) score += 20;
      else if (delta <= 15) score += 6;
      else if (delta > 45) score -= 15;
    }
    return score;
  }

  function titleMatchLevel(itemTitle, wantedTitle) {
    if (!itemTitle || !wantedTitle) return 0;
    if (itemTitle === wantedTitle) return 2;
    var shorter = itemTitle.length <= wantedTitle.length ? itemTitle : wantedTitle;
    var longer = itemTitle.length <= wantedTitle.length ? wantedTitle : itemTitle;
    if (shorter.length >= 4 && longer.indexOf(shorter) !== -1 && shorter.length / longer.length >= 0.55) {
      if (shorter.indexOf(' ') !== -1 || shorter.length >= 6) return 1;
    }
    return 0;
  }

  function artistList(value) {
    return String(value || '').toLowerCase()
      .replace(/\b(feat|ft|featuring)\b\.?/g, ' and ')
      .split(/\s*(?:,|&|\/|\band\b|\bwith\b|\bx\b)\s*/)
      .map(function (s) { return normalized(s); })
      .filter(function (s) { return s.length > 1; });
  }

  function artistMatchLevel(itemArtist, wantedArtist) {
    if (!itemArtist || !wantedArtist) return 0;
    if (itemArtist === wantedArtist) return 2;
    var a = artistList(itemArtist);
    var b = artistList(wantedArtist);
    var best = 0;
    for (var i = 0; i < a.length; i++) {
      for (var j = 0; j < b.length; j++) {
        var x = a[i];
        var y = b[j];
        if (x === y) best = Math.max(best, 2);
        else if (x.length >= 3 && y.length >= 3 && (x.indexOf(y) !== -1 || y.indexOf(x) !== -1) &&
                 Math.min(x.length, y.length) / Math.max(x.length, y.length) >= 0.5) best = Math.max(best, 1);
      }
    }
    if (!best && (itemArtist.indexOf(wantedArtist) !== -1 || wantedArtist.indexOf(itemArtist) !== -1) &&
        Math.min(itemArtist.length, wantedArtist.length) / Math.max(itemArtist.length, wantedArtist.length) >= 0.5) {
      best = 1;
    }
    return best;
  }

  // A candidate must match the song itself. Duration and synced data only break ties.
  function acceptCandidate(item, wanted, duration) {
    if (!item) return false;
    var titleLevel = titleMatchLevel(normalized(item.trackName || item.title || ''), wanted.title);
    if (!titleLevel) return false;
    if (wanted.artist) {
      var artistLevel = artistMatchLevel(String(item.artistName || item.artist || ''), String(wanted.artistRaw || wanted.artist || ''));
      if (!artistLevel) return false;
      if (titleLevel < 2 && artistLevel < 2) return false;
    } else if (titleLevel < 2) {
      return false;
    }
    var dur = Number(item.duration) || 0;
    if (duration > 0 && dur > 0 && Math.abs(dur - duration) > Math.max(25, duration * 0.2)) return false;
    return true;
  }

  function pickBest(list, wanted, duration) {
    var items = Array.isArray(list) ? list : (list ? [list] : []);
    var best = null;
    var bestScore = -Infinity;
    for (var i = 0; i < items.length; i++) {
      if (!acceptCandidate(items[i], wanted, duration)) continue;
      var score = scoreCandidate(items[i], wanted, duration);
      if (score > bestScore) { best = items[i]; bestScore = score; }
    }
    return bestScore > -Infinity ? best : null;
  }

  function lookupLrclib(query, wanted, duration) {
    var q = [query.artist, query.title].filter(Boolean).join(' ').trim();
    var tasks = [
      wanted.title && wanted.artist ? lrclibRequest('search', { track_name: query.title, artist_name: query.artist }) : Promise.resolve(null),
      q ? lrclibRequest('search', { q: q }) : Promise.resolve(null),
      wanted.title && wanted.artist && duration > 30 ? lrclibRequest('get', {
        artist_name: query.artist,
        track_name: query.title,
        album_name: query.album || '',
        duration: Math.round(duration)
      }) : Promise.resolve(null)
    ];
    return Promise.allSettled(tasks).then(function (settled) {
      var anyOk = settled.some(function (r) { return r.status === 'fulfilled'; });
      if (!anyOk) return { best: null, anyOk: false };
      var direct = settled[0].status === 'fulfilled' ? settled[0].value : null;
      var broad = settled[1].status === 'fulfilled' ? settled[1].value : null;
      var exactRes = settled[2].status === 'fulfilled' ? settled[2].value : null;
      var best = pickBest(direct, wanted, duration);
      var candidate = pickBest(broad, wanted, duration);
      if (candidate && (!best || scoreCandidate(candidate, wanted, duration) > scoreCandidate(best, wanted, duration))) best = candidate;
      var exactItem = Array.isArray(exactRes) ? exactRes[0] : exactRes;
      if (exactItem && (exactItem.syncedLyrics || exactItem.plainLyrics) &&
          (!best || scoreCandidate(exactItem, wanted, duration) >= scoreCandidate(best, wanted, duration))) {
        best = exactItem;
      }
      if (best) best.source = 'LRCLIB';
      return { best: best, anyOk: true };
    }).catch(function () { return { best: null, anyOk: false }; });
  }

  // External lyrics fallback: other synced databases first, then static lyrics sites.

  function fetchUrl(url, accept, asText, timeoutMs) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, timeoutMs || 8000);
    return fetch(url, { headers: { Accept: accept || 'application/json' }, signal: controller ? controller.signal : undefined })
      .then(function (response) {
        clearTimeout(timer);
        if (!response.ok) throw new Error('Lyrics service returned ' + response.status);
        return asText ? response.text() : response.json();
      }, function (error) {
        clearTimeout(timer);
        throw error;
      });
  }

  function cleanStaticLyrics(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    lines = lines.filter(function (line, i) {
      return !(i < 4 && /^paroles de la chanson/i.test(line.trim()));
    });
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    return lines.join('\n').trim();
  }

  function megalobizLookup(query, wanted, duration) {
    if (!query.title && !query.artist) return Promise.resolve(null);
    var url = 'https://api.megalobiz.com/api/public/v1/search?limit=5' +
      (query.title ? '&title=' + encodeURIComponent(query.title) : '') +
      (query.artist ? '&artist=' + encodeURIComponent(query.artist) : '') +
      (duration > 0 ? '&duration=' + Math.round(duration) : '');
    return fetchUrl(url, 'application/json', false, 7500).then(function (data) {
      var list = (data && data.results) || [];
      // Megalobiz search is fuzzy: keep only results that match this title and artist.
      var mapped = list.map(function (r) {
        return { trackName: r.title, artistName: r.artist, duration: r.duration, syncedLyrics: 'lrc', source: 'MEGALOBIZ', raw: r };
      });
      var best = pickBest(mapped, wanted, duration);
      if (!best) return null;
      var row = best.raw;
      var lrcUrl = row.lrc_url || ('https://api.megalobiz.com/api/public/v1/lrc/' + row.id + '?format=lrc');
      return fetchUrl(lrcUrl, 'text/plain', true, 7500).then(function (lrc) {
        if (!lrc || lrc.indexOf('[') === -1) return null;
        return {
          trackName: row.title || query.title || '',
          artistName: row.artist || query.artist || '',
          albumName: '',
          duration: row.duration || duration || 0,
          plainLyrics: '',
          syncedLyrics: lrc,
          instrumental: false,
          source: 'MEGALOBIZ'
        };
      });
    }).catch(function () { return null; });
  }

  function ttmlTimeToSeconds(value) {
    var m = /^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/.exec(String(value || '').trim());
    if (!m) return NaN;
    return (m[1] ? Number(m[1]) * 3600 : 0) + Number(m[2]) * 60 + Number(m[3]);
  }

  function ttmlToLrc(xml) {
    if (!xml) return '';
    try {
      var doc = new DOMParser().parseFromString(xml, 'application/xml');
      var ps = doc.getElementsByTagName('p');
      var out = [];
      for (var i = 0; i < ps.length; i++) {
        var sec = ttmlTimeToSeconds(ps[i].getAttribute('begin'));
        if (!isFinite(sec)) continue;
        var text = String(ps[i].textContent || '').replace(/\s+/g, ' ').trim();
        if (!text) continue;
        var mm = Math.floor(sec / 60);
        var ss = sec - mm * 60;
        out.push('[' + ('0' + mm).slice(-2) + ':' + (ss < 10 ? '0' : '') + ss.toFixed(2) + ']' + text);
      }
      return out.join('\n');
    } catch (error) {
      return '';
    }
  }

  function unisonLookup(query, wanted, duration) {
    if (!query.title || !query.artist) return Promise.resolve(null);
    var url = 'https://unison.betterlyrics.org/lyrics?song=' + encodeURIComponent(query.title) +
      '&artist=' + encodeURIComponent(query.artist);
    return fetchUrl(url, 'application/json', false, 8000).then(function (res) {
      if (!res || !res.success || !res.data) return null;
      var d = res.data;
      var raw = String(d.lyrics || '');
      if (!raw.trim()) return null;
      var fmt = String(d.format || '').toLowerCase();
      var syncType = String(d.syncType || '').toLowerCase();
      var synced = '';
      var plain = '';
      if (fmt === 'lrc' && syncType !== 'plain') synced = raw;
      else if (fmt === 'ttml' && syncType !== 'plain') synced = ttmlToLrc(raw);
      else plain = fmt === 'ttml' ? String(raw.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : cleanStaticLyrics(raw);
      if (!synced && !plain) return null;
      return {
        trackName: d.song || query.title || '',
        artistName: d.artist || query.artist || '',
        albumName: d.album || '',
        duration: duration || 0,
        plainLyrics: plain,
        syncedLyrics: synced,
        instrumental: false,
        source: 'UNISON'
      };
    }).catch(function () { return null; });
  }

  function lyricsOvhLookup(query, duration) {
    if (!query.title || !query.artist) return Promise.resolve(null);
    var url = 'https://api.lyrics.ovh/v1/' + encodeURIComponent(query.artist) + '/' + encodeURIComponent(query.title);
    return fetchUrl(url, 'application/json', false, 7000).then(function (res) {
      var text = cleanStaticLyrics(res && res.lyrics ? res.lyrics : '');
      if (!text) return null;
      return {
        trackName: query.title,
        artistName: query.artist,
        albumName: query.album || '',
        duration: duration || 0,
        plainLyrics: text,
        syncedLyrics: '',
        instrumental: false,
        source: 'LYRICS.OVH'
      };
    }).catch(function () { return null; });
  }

  function lookupLyrics(query) {
    var wanted = {
      title: normalized(query.title),
      artist: normalized(query.artist),
      artistRaw: String(query.artist || ''),
      album: normalized(query.album),
      titleExact: rawExact(query.title),
      artistExact: rawExact(query.artist)
    };
    var duration = Number(query.duration) || 0;
    if (!wanted.title && !wanted.artist) return Promise.resolve({ ok: false, result: null });
    // LRCLIB first, then other synced databases, then static lyrics sites.
    var tasks = [
      lookupLrclib(query, wanted, duration),
      megalobizLookup(query, wanted, duration),
      unisonLookup(query, wanted, duration),
      lyricsOvhLookup(query, duration)
    ];
    return Promise.allSettled(tasks).then(function (settled) {
      var lr = settled[0].status === 'fulfilled' ? settled[0].value : { best: null, anyOk: false };
      var anyOk = lr.anyOk;
      var candidates = [];
      if (lr.best) candidates.push(lr.best);
      for (var i = 1; i < settled.length; i++) {
        if (settled[i].status === 'fulfilled' && settled[i].value) {
          anyOk = true;
          candidates.push(settled[i].value);
        }
      }
      if (!anyOk) {
        return { ok: false, result: null, error: 'Could not reach the lyrics service.' };
      }
      // A synced result always wins. Static lyrics are only used when nothing is synced.
      var synced = candidates.filter(function (c) { return Boolean(c.syncedLyrics); });
      var pool = synced.length ? synced : candidates;
      var best = pickBest(pool, wanted, duration);
      return { ok: true, result: best, error: best ? '' : 'No lyrics found for this track.' };
    });
  }

  /* ---------- Spotify track + overlay ---------- */

  function readTrack() {
    if (!window.Spicetify) return null;
    var item = null;
    var durMs = 0;
    var st = playerState();
    if (st && st.item) {
      item = st.item;
      durMs = (item.duration && item.duration.milliseconds) || st.duration || 0;
    }
    if (!item && Spicetify.Player && Spicetify.Player.data) {
      var data = Spicetify.Player.data;
      item = data.item || data.track || null;
      durMs = (item && item.duration && item.duration.milliseconds) || 0;
    }
    if (!item) return null;
    var md = item.metadata || {};
    var title = item.name || md.title || '';
    var artist = '';
    if (Array.isArray(item.artists) && item.artists.length) {
      artist = item.artists.map(function (a) { return (a && a.name) || ''; }).filter(Boolean).join(', ');
    }
    if (!artist) artist = item.artist || md.artist_name || md.artist || '';
    var album = (item.album && item.album.name) || md.album_title || md.album || '';
    if (!durMs && Spicetify.Player && Spicetify.Player.getDuration) {
      try { durMs = Spicetify.Player.getDuration() || 0; } catch (error) { /* ignore */ }
    }
    return {
      title: String(title || ''),
      artist: String(artist || ''),
      album: String(album || ''),
      duration: durMs > 0 ? durMs / 1000 : 0,
      uri: item.uri || md.uri || '',
      artwork: coverUrlFromItem(item, md),
      isEpisode: item.type === 'episode' || /^spotify:episode:/.test(item.uri || '')
    };
  }

  // Cover image link from the Spotify track data. Metadata often stores
  // spotify:image:<hash>, which maps to https://i.scdn.co/image/<hash>.
  function coverUrlFromItem(item, md) {
    if (!item) return '';
    var lists = [
      item.album && item.album.images,
      item.images,
      item.albumOfTrack && item.albumOfTrack.coverArt && item.albumOfTrack.coverArt.sources
    ];
    var bestUrl = '';
    var bestW = -1;
    for (var l = 0; l < lists.length; l++) {
      var list = lists[l];
      if (!Array.isArray(list)) continue;
      for (var i = 0; i < list.length; i++) {
        var im = list[i];
        if (!im) continue;
        var u = im.url || im.uri || '';
        if (!u) continue;
        var w = Number(im.width || im.maxWidth || 0) || 0;
        if (bestW < 0 || w > bestW) { bestW = w; bestUrl = u; }
      }
    }
    if (!bestUrl) bestUrl = md.image_xlarge_url || md.image_large_url || md.image_url || md.album_cover_url || '';
    if (bestUrl.indexOf('spotify:image:') === 0) bestUrl = 'https://i.scdn.co/image/' + bestUrl.slice(14);
    if (bestUrl.indexOf('http') !== 0 && bestUrl.indexOf('data:') !== 0) return '';
    return bestUrl;
  }

  function trackKey(info) {
    return info ? [info.uri, info.title, info.artist].join('|') : '';
  }

  function notify(message) {
    try {
      if (window.Spicetify && Spicetify.showNotification) Spicetify.showNotification(message);
    } catch (error) { /* ignore */ }
  }

  function setEmptyState(on) {
    var el = shadowRoot && shadowRoot.getElementById('pcx-empty');
    if (el) el.hidden = !on;
  }

  function cachedLyricsLookup(info) {
    if (!lyricsCache) return lookupLyrics(info);
    var cacheKey = trackKey(info) + '|' + (info.album || '') + '|' + Math.round(Number(info.duration) || 0);
    var hit = lyricsCache.get(cacheKey);
    if (hit) return hit;
    var entry = lookupLyrics(info).catch(function () { return null; });
    lyricsCache.set(cacheKey, entry);
    entry.then(function (result) {
      if ((!result || !result.ok) && lyricsCache.get(cacheKey) === entry) lyricsCache.delete(cacheKey);
    });
    while (lyricsCache.size > 24) {
      var oldest = lyricsCache.keys().next();
      if (!oldest || oldest.done) break;
      lyricsCache.delete(oldest.value);
    }
    return entry;
  }

  async function loadCurrentTrack() {
    var seq = ++loadSeq;
    var info = readTrack();
    if (!debugRef) return;
    if (!info || !info.title) {
      currentTrackKey = '';
      loadSeq++;
      setEmptyState(true);
      if (debugRef.unloadExternalTrack) debugRef.unloadExternalTrack();
      showSidebarEmpty();
      return;
    }
    setEmptyState(false);
    currentTrackKey = trackKey(info);
    clock.duration = info.duration || 0;
    syncClock(true);
    renderSidebar(info);
    // Show the title card at once, then drop the lyrics in when they arrive.
    debugRef.loadExternalTrack(info, '', { source: 'LRCLIB' });
    if (info.isEpisode) {
      if (seq !== loadSeq) return;
      debugRef.loadExternalTrack(info, '', { source: 'NONE', noLyrics: true });
      return;
    }
    var result = null;
    try {
      result = await cachedLyricsLookup(info);
    } catch (error) {
      result = null;
    }
    if (seq !== loadSeq || !isOpen) return;
    var item = result && result.result;
    if (item && (item.syncedLyrics || item.plainLyrics)) {
      var text = item.syncedLyrics || item.plainLyrics;
      var itemSource = item.source || 'LRCLIB';
      debugRef.loadExternalTrack(info, text, { source: itemSource, hasTiming: Boolean(item.syncedLyrics), trackName: item.trackName || '', artistName: item.artistName || '' });
    } else if (item && item.instrumental) {
      debugRef.loadExternalTrack(info, null, { source: 'LRCLIB' });
    } else {
      debugRef.loadExternalTrack(info, '', { source: 'NONE', noLyrics: true });
      if (result && result.ok) notify('Papercut Lyrics: no lyrics were found for this track.');
      else notify('Papercut Lyrics: could not reach the lyrics service.');
    }
  }

  // Find Spotify's main view. Papercut opens only in this middle area.
  function mainViewEl() {
    return document.querySelector('#main-view') ||
      document.querySelector('.Root__main-view') ||
      document.querySelector('[data-testid="main-view"]');
  }

  function readRouteKey() {
    try {
      var hist = window.Spicetify && Spicetify.Platform && Spicetify.Platform.History;
      var loc = (hist && hist.location) || {};
      var path = loc.pathname || loc.path || loc.uri || '';
      return [window.location.href, path, loc.key || ''].join('|');
    } catch (error) {
      return String(window.location.href || '');
    }
  }

  // Find the real right sidebar. Modern Spotify may use hashed class names, so
  // also look at the siblings of the main view for a panel on the right edge.
  function isSidebarCandidate(el, view) {
    if (!el || el === view || (view && view.contains(el))) return false;
    var r;
    try { r = el.getBoundingClientRect(); } catch (error) { return false; }
    if (!r) return false;
    var hiddenByUs = Boolean(el.dataset && el.dataset.pcSidebarHidden !== undefined);
    if (!hiddenByUs) {
      if (r.width < 160 || r.height < 140) return false;
      if (r.right > window.innerWidth + 12) return false;
    }
    if (view) {
      var vr = view.getBoundingClientRect();
      if (vr.width > 0) {
        if (r.left < vr.right - 10) return false;
        if (r.top > vr.bottom + 4 || r.bottom < vr.top - 4) return false;
      }
    }
    return true;
  }

  function rightSidebarEl(view) {
    var v = view || mainViewEl();
    var sels = ['#right-sidebar', '.Root__right-sidebar', '[data-testid="right-sidebar"]', '[data-testid="rightSidebar"]', '[class*="Root__right-sidebar"]', '[class*="right-sidebar"]', 'aside[aria-label*="sidebar" i]'];
    for (var i = 0; i < sels.length; i++) {
      var list;
      try { list = document.querySelectorAll(sels[i]); } catch (error) { list = []; }
      for (var j = 0; j < list.length; j++) {
        if (isSidebarCandidate(list[j], v)) return list[j];
      }
    }
    // Hashed DOM fallback: scan close ancestors of the main view for a right-edge panel.
    if (v) {
      var node = v;
      for (var depth = 0; depth < 4 && node && node.parentElement; depth++) {
        node = node.parentElement;
        var kids = node.children;
        var best = null;
        var bestW = 0;
        for (var k = 0; k < kids.length; k++) {
          var cand = kids[k];
          if (!isSidebarCandidate(cand, v)) continue;
          var cr = cand.getBoundingClientRect();
          if (cr.width > bestW) { best = cand; bestW = cr.width; }
        }
        if (best) return best;
      }
    }
    return null;
  }

  function readSidebarRect(view) {
    if (!view) return null;
    var el = rightSidebarEl(view);
    if (!el) return null;
    var r = el.getBoundingClientRect();
    if (!r || r.width < 160 || r.height < 120) return null;
    var vr = view.getBoundingClientRect();
    if (vr && vr.width > 0 && r.left < vr.right - 12) return null;
    return { el: el, l: r.left, t: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom };
  }

  function readSavedSidebarWidth() {
    try {
      var v = parseInt(localStorage.getItem('papercut.lyrics.sidebarWidth'), 10);
      if (v >= 280 && v <= 900) return v;
    } catch (error) { /* ignore */ }
    return 0;
  }

  function saveSidebarWidth(w) {
    if (!w || w < 240) return;
    try { localStorage.setItem('papercut.lyrics.sidebarWidth', String(Math.round(w))); } catch (error) { /* ignore */ }
  }

  // Save the four inline styles Papercut changes, so close can put them back exactly.
  function hideElementSnapshot(el, dataKey) {
    if (!el || !el.style) return;
    if (el.dataset[dataKey] === undefined) {
      el.dataset[dataKey] = [el.style.opacity, el.style.pointerEvents, el.style.contentVisibility, el.style.visibility].join('|');
    }
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    el.style.contentVisibility = 'hidden';
    el.style.visibility = 'hidden';
  }

  function restoreElementSnapshot(el, dataKey) {
    if (!el || !el.style || !el.dataset || el.dataset[dataKey] === undefined) return;
    var saved = el.dataset[dataKey].split('|');
    el.style.opacity = saved[0] || '';
    el.style.pointerEvents = saved[1] || '';
    el.style.contentVisibility = saved[2] || '';
    el.style.visibility = saved[3] || '';
    delete el.dataset[dataKey];
  }

  // Hide the real sidebar while Papercut draws its own sidebar in the same place.
  function hideRealSidebar(el) {
    if (!el || el === mountedSidebar) return;
    if (mountedSidebar) restoreRealSidebar(mountedSidebar);
    hideElementSnapshot(el, 'pcSidebarHidden');
    mountedSidebar = el;
  }

  function restoreRealSidebar(el) {
    var target = el || mountedSidebar;
    if (!target) return;
    restoreElementSnapshot(target, 'pcSidebarHidden');
    if (mountedSidebar === target) mountedSidebar = null;
  }

  // Hide the other main-view children while Papercut is open, and put their styles back on close.
  function hideMainSiblings(view) {
    if (!view) return;
    var kids = Array.prototype.slice.call(view.children);
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el === hostEl) continue;
      hideElementSnapshot(el, 'pcHidden');
    }
  }

  function restoreMainSiblings(view) {
    if (!view) return;
    var kids = Array.prototype.slice.call(view.children);
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el === hostEl) continue;
      restoreElementSnapshot(el, 'pcHidden');
    }
  }

  function observeLayoutTargets(view, side) {
    if (typeof ResizeObserver === 'undefined') return;
    if (!viewObserver) viewObserver = new ResizeObserver(function () { if (isOpen) layoutPanel(); });
    if (observedView !== view) {
      if (observedView) { try { viewObserver.unobserve(observedView); } catch (error) { /* ignore */ } }
      observedView = view;
      if (view) { try { viewObserver.observe(view); } catch (error) { /* ignore */ } }
    }
    if (observedSidebar !== side) {
      if (observedSidebar) { try { viewObserver.unobserve(observedSidebar); } catch (error) { /* ignore */ } }
      observedSidebar = side;
      if (side) { try { viewObserver.observe(side); } catch (error) { /* ignore */ } }
    }
  }

  function unmountFromMainView() {
    if (mountedView) restoreMainSiblings(mountedView);
    restoreRealSidebar();
    mountedView = null;
    observedView = null;
    observedSidebar = null;
    lastBoundsKey = '';
    if (viewObserver) { try { viewObserver.disconnect(); } catch (error) { /* ignore */ } viewObserver = null; }
  }

  // Keep the Papercut sidebar content in scale with the current panel size.
  function layoutSidebarContent() {
    if (!sidebarEl) return;
    var w = sidebarEl.clientWidth;
    var h = sidebarEl.clientHeight;
    if (w < 40 || h < 40) return;
    var pad = Math.round(Math.max(14, Math.min(20, w * 0.045)));
    var innerW = Math.max(40, w - pad * 2);
    var bodyH = Math.max(60, h - pad * 2 - 32);
    // Size the cover from the real title block, so a two-line title never pushes
    // the play controls past the bottom edge.
    var metaEl = sidebarEl.querySelector('.pcx-side-meta');
    var ctrlEl = sidebarEl.querySelector('.pcx-side-controls');
    var metaH = Math.max(52, metaEl ? Math.ceil(metaEl.getBoundingClientRect().height) : 52);
    var ctrlH = ctrlEl ? Math.ceil(ctrlEl.getBoundingClientRect().height) : 56;
    var reserve = 18 + metaH + 18 + ctrlH + 4;
    var art = Math.max(120, Math.min(innerW, bodyH - reserve));
    sidebarEl.style.setProperty('--pc-side-pad', pad + 'px');
    sidebarEl.style.setProperty('--pc-art-size', Math.round(art) + 'px');
  }

  // Place the fixed host over the center and the right sidebar as two separate cards.
  // Center uses the real main-view rectangle; sidebar uses the real right-sidebar
  // rectangle, or the last sidebar width (420 px fallback) when Spotify's one is closed.
  function layoutPanel() {
    if (!hostEl || !isOpen) return;
    var view = mainViewEl();
    if (mountedView && mountedView !== view) {
      restoreMainSiblings(mountedView);
      mountedView = null;
    }
    var winW = window.innerWidth || document.documentElement.clientWidth || 1280;
    var winH = window.innerHeight || document.documentElement.clientHeight || 720;
    var root = document.body || document.documentElement;
    if (!root) return;
    if (hostEl.parentNode !== root) root.appendChild(hostEl);

    var mainRect = null;
    if (view) {
      var vr = view.getBoundingClientRect();
      if (vr && vr.width > 80 && vr.height > 80) {
        mainRect = { left: Math.max(0, vr.left), top: Math.max(0, vr.top), width: vr.width, height: vr.height };
      }
    }
    var sideInfo = mainRect ? readSidebarRect(view) : null;
    if (view && mountedView !== view) {
      mountedView = view;
      hideMainSiblings(view);
    }
    observeLayoutTargets(view && mainRect ? view : null, (sideInfo && sideInfo.el) || mountedSidebar || null);
    if (!mainRect) {
      // No main view yet: fill the window with the two panels.
      restoreRealSidebar();
      mainRect = { left: 0, top: 0, width: winW, height: winH };
    }

    var gap = 8;
    var radius = 10;
    var center;
    var side;
    var hostRect;
    if (sideInfo && sideInfo.el) {
      hideRealSidebar(sideInfo.el);
      saveSidebarWidth(sideInfo.w);
      var realGap = Math.round(sideInfo.l - (mainRect.left + mainRect.width));
      if (realGap >= 2 && realGap <= 40) gap = realGap;
      var sideW = sideInfo.w;
      // Keep the center usable in small windows: the sidebar shrinks down to 300 px.
      var maxSide = Math.max(300, winW - mainRect.left - gap - 8 - 420);
      if (sideW > maxSide) sideW = maxSide;
      if (sideW < 300) sideW = 300;
      var sideX = sideInfo.r - sideW;
      var centerW = sideX - gap - mainRect.left;
      if (centerW < 320) {
        centerW = Math.min(320, Math.max(160, winW - mainRect.left - gap - 8 - sideW));
        sideX = mainRect.left + centerW + gap;
      }
      center = { x: mainRect.left, y: mainRect.top, w: centerW, h: mainRect.height };
      side = { x: sideX, y: sideInfo.t, w: sideW, h: sideInfo.h };
      hostRect = {
        l: Math.min(mainRect.left, side.x),
        t: Math.min(mainRect.top, sideInfo.t),
        r: Math.max(mainRect.left + mainRect.width, side.x + side.w),
        b: Math.max(mainRect.top + mainRect.height, sideInfo.t + side.h)
      };
    } else {
      if (mountedSidebar && !mountedSidebar.isConnected) restoreRealSidebar();
      var savedW = readSavedSidebarWidth() || 420;
      var maxSideClosed = Math.max(300, mainRect.width - gap - 420);
      var closedSideW = Math.max(300, Math.min(savedW, maxSideClosed));
      if (closedSideW > mainRect.width - gap - 160) closedSideW = Math.max(140, mainRect.width - gap - 160);
      var closedCenterW = Math.max(120, mainRect.width - gap - closedSideW);
      center = { x: mainRect.left, y: mainRect.top, w: closedCenterW, h: mainRect.height };
      side = { x: mainRect.left + closedCenterW + gap, y: mainRect.top, w: closedSideW, h: mainRect.height };
      hostRect = { l: mainRect.left, t: mainRect.top, r: mainRect.left + mainRect.width, b: mainRect.top + mainRect.height };
    }

    var pageBg = '#000';
    try {
      var bodyBg = getComputedStyle(document.body).backgroundColor;
      if (bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' && bodyBg !== 'transparent') pageBg = bodyBg;
    } catch (error) { /* ignore */ }
    var key = [hostRect.l, hostRect.t, hostRect.r, hostRect.b, center.x, center.y, center.w, center.h, side.x, side.y, side.w, side.h, gap, radius, pageBg].map(function (v) { return typeof v === 'number' ? Math.round(v) : v; }).join('|');
    if (key === lastBoundsKey) return;
    lastBoundsKey = key;

    hostEl.style.position = 'fixed';
    hostEl.style.left = Math.round(hostRect.l) + 'px';
    hostEl.style.top = Math.round(hostRect.t) + 'px';
    hostEl.style.width = Math.round(hostRect.r - hostRect.l) + 'px';
    hostEl.style.height = Math.round(hostRect.b - hostRect.t) + 'px';
    hostEl.style.right = 'auto';
    hostEl.style.bottom = 'auto';
    hostEl.style.zIndex = '2147483000';
    hostEl.style.borderRadius = '0px';
    hostEl.style.background = pageBg;
    hostEl.style.boxShadow = 'none';
    hostEl.style.padding = '0';
    hostEl.style.overflow = 'hidden';
    if (centerCardEl) {
      centerCardEl.style.left = Math.round(center.x - hostRect.l) + 'px';
      centerCardEl.style.top = Math.round(center.y - hostRect.t) + 'px';
      centerCardEl.style.width = Math.round(center.w) + 'px';
      centerCardEl.style.height = Math.round(center.h) + 'px';
      centerCardEl.style.borderRadius = radius + 'px';
    }
    if (sidebarEl) {
      sidebarEl.style.left = Math.round(side.x - hostRect.l) + 'px';
      sidebarEl.style.top = Math.round(side.y - hostRect.t) + 'px';
      sidebarEl.style.width = Math.round(side.w) + 'px';
      sidebarEl.style.height = Math.round(side.h) + 'px';
      sidebarEl.style.borderRadius = radius + 'px';
    }
    layoutSidebarContent();
    // Let the Papercut engine measure the new center stage size.
    window.dispatchEvent(new Event('resize'));
  }

  function ensureShadow() {
    if (shadowRoot) return shadowRoot;
    hostEl = document.createElement('div');
    hostEl.id = 'papercut-spicetify-host';
    hostEl.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:2147483000;display:none;overflow:hidden;background:transparent;pointer-events:auto;';
    shadowRoot = hostEl.attachShadow({ mode: 'open' });

    var styleEl = document.createElement('style');
    styleEl.textContent = PAPERCUT_CSS + '\n' + EXTRA_CSS;
    shadowRoot.appendChild(styleEl);

    var holder = document.createElement('div');
    holder.innerHTML = PAPERCUT_HTML;
    var panels = document.createElement('div');
    panels.id = 'pcx-panels';
    centerCardEl = document.createElement('div');
    centerCardEl.id = 'pcx-center-card';
    while (holder.firstChild) centerCardEl.appendChild(holder.firstChild);
    panels.appendChild(centerCardEl);

    sidebarEl = document.createElement('aside');
    sidebarEl.id = 'pcx-sidebar';
    sidebarEl.setAttribute('aria-label', 'Now playing sidebar');
    sidebarEl.innerHTML = SIDEBAR_HTML;
    panels.appendChild(sidebarEl);
    shadowRoot.appendChild(panels);

    flightEl = document.createElement('div');
    flightEl.id = 'pcx-flight';
    flightEl.setAttribute('aria-hidden', 'true');
    shadowRoot.appendChild(flightEl);

    // Compact panel header with the close button, inside the center card.
    var head = document.createElement('div');
    head.id = 'pcx-head';
    head.innerHTML = '<button id="pcx-close" type="button" aria-label="Close Papercut Lyrics" title="Close Papercut Lyrics (Esc)">×</button>';
    centerCardEl.appendChild(head);
    head.querySelector('#pcx-close').addEventListener('click', function () { closeOverlay(); });

    var emptyEl = document.createElement('div');
    emptyEl.id = 'pcx-empty';
    emptyEl.hidden = true;
    emptyEl.innerHTML = '<strong>Nothing playing</strong><span>Start a song in Spotify to see its lyrics here.</span>';
    centerCardEl.appendChild(emptyEl);

    installClock(shadowRoot.getElementById('audio'));
    if (!window.papercut) window.papercut = {};
    __papercutBoot(shadowRoot);
    debugRef = window.PapercutDebug || null;
    bindSidebarControls();

    // The Papercut engine measures its stage on window resize.
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        window.dispatchEvent(new Event('resize'));
      });
      ro.observe(hostEl);
    }
    return shadowRoot;
  }

  function openOverlay() {
    ensureShadow();
    isOpen = true;
    openRouteKey = readRouteKey();
    hostEl.style.display = 'block';
    lastBoundsKey = '';
    layoutPanel();
    extState.open = true;
    setButtonActive(true);
    syncClock(true);
    sidebarTrackKey = '';
    sidebarMetaKey = '';
    renderSidebar(null, true);
    loadCurrentTrack();
    // Let the engine measure the new middle-view size once it is visible.
    setTimeout(function () {
      if (!isOpen) return;
      layoutPanel();
      window.dispatchEvent(new Event('resize'));
    }, 60);
    setTimeout(function () {
      if (!isOpen) return;
      layoutPanel();
      window.dispatchEvent(new Event('resize'));
    }, 240);
  }

  function closeOverlay() {
    isOpen = false;
    extState.open = false;
    setButtonActive(false);
    if (hostEl) hostEl.style.display = 'none';
    unmountFromMainView();
    sidebarTrackKey = '';
    sidebarMetaKey = '';
    if (debugRef && debugRef.unloadExternalTrack) debugRef.unloadExternalTrack();
  }

  function toggleOverlay() {
    if (isOpen) closeOverlay();
    else openOverlay();
  }

  /* ---------- Papercut sidebar (Spotify-like panel) ---------- */

  function cssArtUrl(url) {
    return 'url("' + String(url || '').replace(/"/g, '%22').replace(/\\/g, '%5C') + '")';
  }

  function sidebarReducedMotion() {
    try { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (error) { return false; }
  }

  function cancelElAnims(el) {
    if (!el || !el.getAnimations) return;
    el.getAnimations().forEach(function (a) { try { a.cancel(); } catch (error) { /* ignore */ } });
  }

  function setArtLayer(el, url) {
    if (!el) return;
    el.style.backgroundImage = url ? cssArtUrl(url) : 'none';
  }

  // Swap the sidebar cover with a soft cross-fade. The old cover stays underneath
  // until the new one has loaded, so the slot never blinks to an empty color.
  function applySidebarArt(url) {
    if (!sidebarEl || !shadowRoot) return;
    var next = String(url || '');
    if (next === sidebarArtUrl) return;
    var prev = sidebarArtUrl;
    var img = shadowRoot.getElementById('pcx-side-art-img');
    var old = shadowRoot.getElementById('pcx-side-art-old');
    if (!img) return;
    if (!next || sidebarReducedMotion() || typeof Image === 'undefined') {
      sidebarArtSeq++;
      sidebarArtUrl = next;
      cancelElAnims(img);
      setArtLayer(old, '');
      if (old) old.style.opacity = '0';
      setArtLayer(img, next);
      img.style.opacity = '1';
      sidebarEl.style.setProperty('--pc-art-url', next ? cssArtUrl(next) : 'none');
      return;
    }
    var seq = ++sidebarArtSeq;
    var commit = function () {
      if (seq !== sidebarArtSeq || !sidebarEl) return;
      sidebarArtUrl = next;
      cancelElAnims(img);
      setArtLayer(old, prev);
      if (old) old.style.opacity = '1';
      setArtLayer(img, next);
      img.style.opacity = '0';
      sidebarEl.style.setProperty('--pc-art-url', cssArtUrl(next));
      try {
        var anim = img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
        anim.onfinish = function () { img.style.opacity = '1'; try { anim.cancel(); } catch (error) { /* ignore */ } };
        anim.oncancel = function () { img.style.opacity = '1'; };
      } catch (error) { img.style.opacity = '1'; }
    };
    try {
      var pre = new Image();
      pre.onload = commit;
      pre.onerror = function () { if (seq === sidebarArtSeq) sidebarTrackKey = ''; };
      pre.src = next;
    } catch (error) { commit(); }
  }

  function setSidebarAccent(color) {
    if (!sidebarEl) return;
    sidebarEl.style.setProperty('--pc-accent', color || '#17c3ea');
    sidebarEl.style.setProperty('--pc-accent-ink', '#061015');
  }

  function sidebarAccentFor(info) {
    var fallback = '#17c3ea';
    var url = info && info.artwork ? info.artwork : '';
    if (sidebarEl) sidebarEl.dataset.pcAccentUrl = url;
    setSidebarAccent(fallback);
    if (!url || !debugRef || typeof debugRef.coverColorsFor !== 'function') return;
    try {
      var entry = debugRef.coverColorsFor(url);
      var apply = function (e) {
        if (!e || e.hueA == null || !sidebarEl || sidebarEl.dataset.pcAccentUrl !== url) return;
        var hue = ((Math.round(e.hueA) + 8) % 360 + 360) % 360;
        setSidebarAccent('hsl(' + hue + ', 88%, 62%)');
      };
      if (entry.ready) apply(entry);
      else if (entry.listeners) entry.listeners.push(apply);
    } catch (error) { /* keep the fallback accent */ }
  }

  function likedState() {
    try {
      var P = window.Spicetify && Spicetify.Player;
      if (P && typeof P.getHeart === 'function') return Boolean(P.getHeart());
    } catch (error) { /* ignore */ }
    var st = playerState();
    var md = st && st.item && st.item.metadata;
    return Boolean(md && md['collection.in_collection'] === 'true');
  }

  function paintPlayState(playing) {
    if (!shadowRoot) return;
    var playBtn = shadowRoot.getElementById('pcx-playpause');
    if (!playBtn) return;
    playBtn.classList.toggle('is-playing', Boolean(playing));
    var label = playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-label', label);
    playBtn.title = label;
  }

  function paintLikeState(liked) {
    if (!shadowRoot) return;
    var likeBtn = shadowRoot.getElementById('pcx-like');
    if (!likeBtn) return;
    likeBtn.classList.toggle('is-liked', Boolean(liked));
    likeBtn.setAttribute('aria-pressed', liked ? 'true' : 'false');
    var likeLabel = liked ? 'Remove from Liked Songs' : 'Save to Liked Songs';
    likeBtn.setAttribute('aria-label', likeLabel);
    likeBtn.title = likeLabel;
  }

  function refreshSidebarState() {
    if (!shadowRoot) return;
    paintPlayState(readPlayback().playing);
    paintLikeState(likedState());
  }

  function renderSidebar(track, force) {
    if (!sidebarEl || !shadowRoot) return;
    var info = track || readTrack();
    if (!info && debugRef && debugRef.state && debugRef.state.track) info = debugRef.state.track;
    var title = info ? String(info.title || '') : '';
    var artist = info ? String(info.artist || '') : '';
    var art = info ? String(info.artwork || '') : '';
    var key = [art, title, artist].join('|');
    if (!force && key === sidebarTrackKey) { refreshSidebarState(); return; }
    sidebarTrackKey = key;
    var metaKey = [title, artist].join('|');
    var prevMetaKey = sidebarMetaKey;
    sidebarMetaKey = metaKey;
    var titleEl = shadowRoot.getElementById('pcx-side-title');
    var artistEl = shadowRoot.getElementById('pcx-side-artist');
    if (titleEl) titleEl.textContent = title || 'Nothing playing';
    if (artistEl) artistEl.textContent = artist || '';
    applySidebarArt(art);
    var artImg = shadowRoot.getElementById('pcx-side-art-img');
    if (artImg) artImg.setAttribute('aria-label', title ? 'Cover art for ' + title : 'Album cover');
    sidebarAccentFor(info);
    refreshSidebarState();
    layoutSidebarContent();
    if (prevMetaKey && metaKey !== prevMetaKey && info && !sidebarEl.classList.contains('is-break') && !sidebarReducedMotion()) {
      var meta = sidebarEl.querySelector('.pcx-side-meta');
      if (meta && meta.animate) {
        cancelElAnims(meta);
        try {
          meta.animate([
            { opacity: 0, transform: 'translate3d(0, 7px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
        } catch (error) { /* ignore */ }
      }
    }
  }

  function showSidebarEmpty() {
    if (!sidebarEl || !shadowRoot) return;
    sidebarTrackKey = '';
    sidebarMetaKey = '';
    var titleEl = shadowRoot.getElementById('pcx-side-title');
    var artistEl = shadowRoot.getElementById('pcx-side-artist');
    if (titleEl) titleEl.textContent = 'Nothing playing';
    if (artistEl) artistEl.textContent = '';
    applySidebarArt('');
    cancelElAnims(sidebarEl.querySelector('.pcx-side-meta'));
    var artImg = shadowRoot.getElementById('pcx-side-art-img');
    if (artImg) artImg.setAttribute('aria-label', 'Album cover');
    sidebarEl.dataset.pcAccentUrl = '';
    setSidebarAccent('#17c3ea');
    refreshSidebarState();
    layoutSidebarContent();
  }

  function playerControl(action) {
    try {
      var P = window.Spicetify && Spicetify.Player;
      if (!P) return;
      if (action === 'prev') {
        if (typeof P.back === 'function') P.back();
      } else if (action === 'next') {
        if (typeof P.next === 'function') P.next();
      } else if (action === 'toggle') {
        // Paint the new icon state at once; the timers below correct it if Spotify lags.
        paintPlayState(!readPlayback().playing);
        if (typeof P.togglePlay === 'function') P.togglePlay();
        else if (typeof P.isPlaying === 'function' && P.isPlaying()) { if (typeof P.pause === 'function') P.pause(); }
        else if (typeof P.play === 'function') P.play();
      }
    } catch (error) { /* ignore */ }
    setTimeout(function () { syncClock(false); refreshSidebarState(); }, 120);
    setTimeout(refreshSidebarState, 460);
  }

  function toggleLike() {
    // Paint the new heart at once so the fill and pop motion start with the click.
    paintLikeState(!likedState());
    try {
      var P = window.Spicetify && Spicetify.Player;
      if (P && typeof P.toggleHeart === 'function') {
        P.toggleHeart();
      } else if (P && typeof P.setHeart === 'function') {
        P.setHeart(!likedState());
      } else {
        var st = playerState();
        var uri = st && st.item && st.item.uri;
        var lib = window.Spicetify && Spicetify.Platform && Spicetify.Platform.LibraryAPI;
        if (uri && lib) {
          if (likedState()) { if (typeof lib.remove === 'function') lib.remove({ uris: [uri] }); }
          else if (typeof lib.add === 'function') lib.add({ uris: [uri] });
        }
      }
    } catch (error) { /* ignore */ }
    setTimeout(refreshSidebarState, 160);
    setTimeout(refreshSidebarState, 560);
  }

  function bindSidebarControls() {
    if (!shadowRoot || sidebarBound) return;
    sidebarBound = true;
    var prev = shadowRoot.getElementById('pcx-prev');
    var play = shadowRoot.getElementById('pcx-playpause');
    var next = shadowRoot.getElementById('pcx-next');
    var like = shadowRoot.getElementById('pcx-like');
    if (prev) prev.addEventListener('click', function () { playerControl('prev'); });
    if (play) play.addEventListener('click', function () { playerControl('toggle'); });
    if (next) next.addEventListener('click', function () { playerControl('next'); });
    if (like) like.addEventListener('click', function () { toggleLike(); });
  }

  function setButtonActive(on) {
    if (!buttonEl) return;
    buttonEl.classList.toggle('main-genericButton-buttonActive', Boolean(on));
    buttonEl.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function ensureButtonInBar() {
    if (!buttonEl) return;
    var bar = document.querySelector('.main-nowPlayingBar-right');
    if (!bar) return;
    var host = bar.querySelector(':scope > div') || bar;
    if (buttonEl.parentNode !== host) host.prepend(buttonEl);
  }

  // Build our own playbar button and put it next to Spotify's own buttons.
  // Spotify re-renders the playbar, so a watcher puts the button back.
  function createButton() {
    if (!Spicetify.Playbar || !Spicetify.Playbar.Button) return false;
    try {
      var bar = document.querySelector('.main-nowPlayingBar-right');
      if (!bar) return false;
      buttonEl = document.createElement('button');
      buttonEl.type = 'button';
      buttonEl.title = 'Papercut Lyrics';
      buttonEl.setAttribute('aria-label', 'Papercut Lyrics');
      buttonEl.className = 'main-genericButton-button';
      var ref = bar.querySelector('button.main-genericButton-button');
      if (ref) {
        ref.classList.forEach(function (name) {
          if (name.indexOf('main-genericButton') === 0) buttonEl.classList.add(name);
        });
      }
      var icon = document.createElement('span');
      icon.className = 'Wrapper-sm-only Wrapper-small-only';
      icon.innerHTML = PAPERCUT_ICON;
      buttonEl.appendChild(icon);
      buttonEl.addEventListener('click', function () { toggleOverlay(); });
      ensureButtonInBar();
      if (!buttonObserver && typeof MutationObserver !== 'undefined') {
        buttonObserver = new MutationObserver(function () { ensureButtonInBar(); });
        buttonObserver.observe(bar, { childList: true, subtree: true });
      }
      return true;
    } catch (error) {
      extState.error = String(error && error.message || error);
      console.error('Papercut Lyrics: button failed:', error);
      return false;
    }
  }

  function bindPlayer() {
    var P = Spicetify.Player;
    if (!P || !P.addEventListener) return;
    P.addEventListener('songchange', function () {
      if (!isOpen) return;
      renderSidebar(null, true);
      setTimeout(function () { syncClock(true); loadCurrentTrack(); }, 60);
    });
    P.addEventListener('onplaypause', function () {
      syncClock(true);
      refreshSidebarState();
    });
    P.addEventListener('onprogress', function () {
      if (isOpen) syncClock(false);
    });
    // Close Papercut when Spotify changes page, the same way Liquid Lyrics does.
    if (!routeBound) {
      try {
        var hist = Spicetify.Platform && Spicetify.Platform.History;
        if (hist && typeof hist.listen === 'function') {
          hist.listen(function () {
            if (isOpen && readRouteKey() !== openRouteKey) closeOverlay();
          });
          routeBound = true;
        }
      } catch (error) { /* ignore */ }
    }
  }

  var tickerStarted = false;
  function startTicker() {
    if (tickerStarted) return;
    tickerStarted = true;
    setInterval(function () {
      if (!isOpen) return;
      if (readRouteKey() !== openRouteKey) { closeOverlay(); return; }
      // If Spotify swapped the main-view or sidebar node, put Papercut back over them.
      var view = mainViewEl();
      var side = rightSidebarEl(view);
      if (hostEl && (!hostEl.isConnected || view !== mountedView || (side && side !== mountedSidebar) || (side && side.dataset.pcSidebarHidden === undefined))) layoutPanel();
      syncClock(false);
      refreshSidebarState();
      var info = readTrack();
      if (info && info.title) {
        if (trackKey(info) !== currentTrackKey) {
          syncClock(true);
          loadCurrentTrack();
        } else {
          // Cover links often arrive a moment after the song change.
          renderSidebar(info);
          if (debugRef && debugRef.updateTrackArtwork) debugRef.updateTrackArtwork(info);
        }
      } else if (currentTrackKey) {
        loadCurrentTrack();
      }
    }, 800);
  }

  window.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeOverlay();
    }
  }, true);

  window.addEventListener('resize', function () {
    if (isOpen) layoutPanel();
  });

  function init() {
    if (!window.Spicetify || (!Spicetify.Player && !playerState())) {
      setTimeout(init, 150);
      return;
    }
    extState.tries++;
    // Spicetify.Playbar and the playbar DOM appear only after the app starts.
    if (!buttonEl && !createButton()) {
      if (extState.tries === 80) notify('Papercut Lyrics: could not add its button.');
      setTimeout(init, 250);
      return;
    }
    extState.ready = true;
    if (!playerBound) {
      try {
        bindPlayer();
        playerBound = true;
      } catch (error) {
        extState.error = String(error && error.message || error);
        console.error('Papercut Lyrics: player bind failed:', error);
      }
    }
    startTicker();
    // Safety net: keep the button in the playbar after Spotify re-renders it.
    setInterval(ensureButtonInBar, 1500);
  }

  init();
})();
