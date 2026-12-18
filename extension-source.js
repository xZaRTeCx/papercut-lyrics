/* ============================================================
   PAPERCUT LYRICS — Spicetify extension
   Adds a "Papercut Lyrics" button next to the Lyrics button in
   Spotify's playbar. It opens a docked side panel on the right
   (like Spotify's own lyrics) that shows the current Spotify song
   with Papercut's kinetic type.
   Built from src/ by spicetify/build.js. Do not edit the built copy.
   ============================================================ */
(function () {
  'use strict';

  var PAPERCUT_CSS = /*__PAPERCUT_CSS__*/"";
  var PAPERCUT_HTML = /*__PAPERCUT_HTML__*/"";
  var PAPERCUT_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5.6h18v2.3H3zm0 5.05h12.6v2.3H3zm0 5.05h18v2.3H3z"/></svg>';

  var EXTRA_CSS = [
    ':host { display: block; }',
    '#btn-title { display: none !important; }',
    '#controls { display: none !important; }',
    '#home { display: none !important; }',
    '#lyric-panel { display: none !important; }',
    '#loading { display: none !important; }',
    '#toast { display: none !important; }',
    '#topbar { display: none !important; }',
    '#bottombar { display: none !important; }',
    '#app { width: 100% !important; height: 100% !important; grid-template-rows: minmax(0, 1fr) !important; }',
    '#pcx-head { position: absolute; top: 0; left: 0; right: 0; height: 46px; z-index: 80; display: flex; align-items: center; justify-content: flex-end; padding: 0 10px; pointer-events: none; }',
    '#pcx-close { pointer-events: auto; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; border: 1px solid rgba(255, 255, 255, .22); border-radius: 999px; background: rgba(5, 9, 13, .55); color: #eef3f5; font-family: var(--mono); font-size: 14px; line-height: 1; cursor: pointer; transition: background .16s, color .16s, border-color .16s; }',
    '#pcx-close:hover { background: #17c3ea; border-color: #17c3ea; color: #041017; }'
  ].join('\n');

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
  var loadSeq = 0;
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

  async function loadCurrentTrack() {
    var seq = ++loadSeq;
    var info = readTrack();
    if (!info || !info.title || !debugRef) return;
    currentTrackKey = trackKey(info);
    clock.duration = info.duration || 0;
    syncClock(true);
    // Show the title card at once, then drop the lyrics in when they arrive.
    debugRef.loadExternalTrack(info, '', { source: 'LRCLIB' });
    if (info.isEpisode) {
      if (seq !== loadSeq) return;
      debugRef.loadExternalTrack(info, null, { source: 'LRCLIB' });
      return;
    }
    var result = null;
    try {
      result = await lookupLyrics(info);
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

  // Dock the panel on the right like Spotify's own lyrics sidebar:
  // below the top bar and above the play bar.
  function layoutPanel() {
    if (!hostEl) return;
    var top = 0;
    var bottom = 0;
    var topBar = document.querySelector('.Root__top-bar');
    if (topBar) {
      var tr = topBar.getBoundingClientRect();
      if (tr.height > 0) top = Math.max(0, Math.round(tr.bottom));
    }
    if (!top) {
      // Newer Spotify builds: match the native right sidebar (Where Spotify's lyrics live).
      var side = document.querySelector('.Root__right-sidebar');
      if (side) {
        var sr = side.getBoundingClientRect();
        if (sr.height > 0 && sr.top > 0) top = Math.round(sr.top);
      }
    }
    if (!top) top = 64;
    var playBar = document.querySelector('.Root__now-playing-bar');
    if (playBar) {
      var pr = playBar.getBoundingClientRect();
      if (pr.height > 0) bottom = Math.max(0, Math.round(window.innerHeight - pr.top));
    }
    hostEl.style.top = top + 'px';
    hostEl.style.bottom = bottom + 'px';
    hostEl.style.right = '8px';
  }

  function ensureShadow() {
    if (shadowRoot) return shadowRoot;
    hostEl = document.createElement('div');
    hostEl.id = 'papercut-spicetify-host';
    hostEl.style.cssText = 'position:fixed;top:64px;bottom:90px;right:8px;width:min(440px,42vw);z-index:2147483000;display:none;overflow:hidden;border-radius:10px;background:#05090d;box-shadow:0 18px 60px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.07);pointer-events:auto;';
    shadowRoot = hostEl.attachShadow({ mode: 'open' });

    var styleEl = document.createElement('style');
    styleEl.textContent = PAPERCUT_CSS + '\n' + EXTRA_CSS;
    shadowRoot.appendChild(styleEl);

    var holder = document.createElement('div');
    holder.innerHTML = PAPERCUT_HTML;
    while (holder.firstChild) shadowRoot.appendChild(holder.firstChild);

    // Compact panel header with the close button.
    var head = document.createElement('div');
    head.id = 'pcx-head';
    head.innerHTML = '<button id="pcx-close" type="button" aria-label="Close Papercut Lyrics" title="Close Papercut Lyrics (Esc)">×</button>';
    shadowRoot.appendChild(head);
    head.querySelector('#pcx-close').addEventListener('click', function () { closeOverlay(); });

    installClock(shadowRoot.getElementById('audio'));
    (document.body || document.documentElement).appendChild(hostEl);
    if (!window.papercut) window.papercut = {};
    __papercutBoot(shadowRoot);
    debugRef = window.PapercutDebug || null;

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
    layoutPanel();
    hostEl.style.display = 'block';
    extState.open = true;
    setButtonActive(true);
    syncClock(true);
    loadCurrentTrack();
    // Let the engine measure the panel size once it is visible.
    setTimeout(function () {
      if (!isOpen) return;
      layoutPanel();
      window.dispatchEvent(new Event('resize'));
    }, 60);
  }

  function closeOverlay() {
    isOpen = false;
    extState.open = false;
    setButtonActive(false);
    if (hostEl) hostEl.style.display = 'none';
    if (debugRef && debugRef.unloadExternalTrack) debugRef.unloadExternalTrack();
  }

  function toggleOverlay() {
    if (isOpen) closeOverlay();
    else openOverlay();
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
      setTimeout(function () { syncClock(true); loadCurrentTrack(); }, 60);
    });
    P.addEventListener('onplaypause', function () {
      syncClock(true);
    });
    P.addEventListener('onprogress', function () {
      if (isOpen) syncClock(false);
    });
    setInterval(function () {
      if (!isOpen) return;
      syncClock(false);
      var info = readTrack();
      if (info && info.title && trackKey(info) !== currentTrackKey) {
        syncClock(true);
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
    // Safety net: keep the button in the playbar after Spotify re-renders it.
    setInterval(ensureButtonInBar, 1500);
  }

  init();
})();
