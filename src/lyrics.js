/* ============================================================
   PAPERCUT LYRICS — lyric parsing + auto timing
   Works in the browser (window.PapercutLyrics) and in Node for tests.
   ============================================================ */
(function (root) {
  'use strict';

  var META_RE = /^\s*\[(ar|ti|al|by|offset|re|ve|length|au|tool|encoding|language|artist|title|album)\s*:\s*([^\]]*)\]\s*$/i;
  var TIME_TAG_RE = /^\s*\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/;
  var WORD_TAG_RE = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g;
  var SECTION_RE = /^\s*[\[(](verse|chorus|hook|bridge|intro|outro|pre[- ]?chorus|refrain|post[- ]?chorus|interlude|instrumental|breakdown|drop|part)\b[^\])]*[\])]\s*$/i;

  function toSeconds(min, sec, frac) {
    var fraction = 0;
    if (frac) {
      if (frac.length === 1) fraction = Number(frac) / 10;
      else if (frac.length === 2) fraction = Number(frac) / 100;
      else fraction = Number(frac.slice(0, 3)) / 1000;
    }
    return Number(min) * 60 + Number(sec) + fraction;
  }

  function stripWordTags(text) {
    return String(text || '').replace(WORD_TAG_RE, '');
  }

  function cleanLine(text) {
    return stripWordTags(text)
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-–—:]+|[\s]+$/g, '')
      .trim();
  }

  function isBlankLine(text) {
    return !text || /^[\s♪♫~\-–—.]+$/.test(text) && !/[♪♫]/.test(text);
  }

  /**
   * Parse LRC or plain lyrics into timed lines.
   * @param {string} raw
   * @param {number} durationSeconds
   * @returns {{ok:boolean, lines:Array, hasTiming:boolean, format:string, error?:string}}
   */
  function parseLyrics(raw, durationSeconds) {
    var text = String(raw == null ? '' : raw).replace(/\r\n?/g, '\n');
    var duration = Number.isFinite(Number(durationSeconds)) && Number(durationSeconds) > 0 ? Number(durationSeconds) : 180;
    if (!text.trim()) {
      return { ok: false, lines: [], hasTiming: false, format: 'empty', error: 'There are no lyrics to use yet.' };
    }

    var rawLines = text.split('\n');
    var timed = [];
    var untimed = [];
    var offsetSeconds = 0;

    for (var i = 0; i < rawLines.length; i++) {
      var line = rawLines[i].trim();
      if (!line) continue;

      var meta = line.match(META_RE);
      if (meta) {
        if (meta[1].toLowerCase() === 'offset') {
          var ms = Number(meta[2]);
          if (Number.isFinite(ms)) offsetSeconds = ms / 1000;
        }
        continue;
      }

      var rest = line;
      var stamps = [];
      var match = rest.match(TIME_TAG_RE);
      while (match) {
        stamps.push(toSeconds(match[1], match[2], match[3]));
        rest = rest.slice(match[0].length);
        match = rest.match(TIME_TAG_RE);
      }

      if (stamps.length > 0) {
        var content = cleanLine(rest);
        if (!content) content = '♪';
        if (SECTION_RE.test(content)) continue;
        for (var s = 0; s < stamps.length; s++) {
          timed.push({ start: Math.max(0, stamps[s] - offsetSeconds), text: content });
        }
      } else {
        var plain = cleanLine(line);
        if (!plain || SECTION_RE.test(plain)) continue;
        untimed.push(plain);
      }
    }

    if (timed.length > 0) {
      timed.sort(function (a, b) { return a.start - b.start; });

      // Collapse identical timestamps: keep the longest / last non-empty text.
      var unique = [];
      for (var t = 0; t < timed.length; t++) {
        var item = timed[t];
        var prev = unique[unique.length - 1];
        if (prev && Math.abs(prev.start - item.start) < 0.035) {
          if (item.text && item.text !== '♪') prev.text = item.text;
        } else {
          unique.push(item);
        }
      }

      // A bare timestamp at the very start (before a long intro) is just a marker,
      // not an instrumental line. Drop it so the title card can hold the intro.
      if (unique.length > 1 && unique[0].text === '♪' && unique[0].start <= 0.25 && unique[1].start - unique[0].start >= 2.5) {
        unique.shift();
      }

      var lines = unique.map(function (item, index) {
        var noteOnly = isNoteLine(item.text);
        var line = {
          start: item.start,
          end: index < unique.length - 1 ? unique[index + 1].start : Math.max(item.start + 4, duration),
          text: noteOnly ? '' : item.text
        };
        if (noteOnly) line.kind = 'interlude';
        return line;
      });

      // Never let a zero-length line exist at the very end.
      for (var k = 0; k < lines.length; k++) {
        if (lines[k].end <= lines[k].start + 0.05) {
          lines[k].end = lines[k].start + (k < lines.length - 1 ? 0.4 : 5);
        }
        if (k < lines.length - 1) lines[k].end = lines[k + 1].start;
      }

      return { ok: true, lines: lines, hasTiming: true, format: 'lrc' };
    }

    // No timestamps. Use plain lines, or LRC text that had none.
    var plainLines = untimed.length > 0 ? untimed : [];
    if (plainLines.length === 0) {
      return { ok: false, lines: [], hasTiming: false, format: 'empty', error: 'No lyric lines were found in that text.' };
    }

    var timedPlain = autoTime(plainLines, duration).map(function (line) {
      if (!isNoteLine(line.text)) return line;
      return { start: line.start, end: line.end, text: '', kind: 'interlude' };
    });
    return { ok: true, lines: timedPlain, hasTiming: false, format: 'plain' };
  }

  /** True when a line is only note symbols (instrumental break). */
  function isNoteLine(text) {
    var clean = String(text || '').trim();
    return /^[♪♫♩]+$/.test(clean);
  }

  /**
   * Spread plain lyric lines across the track. Longer lines get more time.
   */
  function autoTime(texts, durationSeconds) {
    var duration = Number(durationSeconds) > 0 ? Number(durationSeconds) : 180;
    var count = texts.length;
    if (count === 0) return [];

    var startAt = Math.min(Math.max(duration * 0.05, 2.0), 5.5, duration * 0.2);
    var endAt = Math.max(startAt + 1, duration - Math.min(Math.max(duration * 0.035, 1.2), 5.0));
    var usable = Math.max(1, endAt - startAt);

    var weights = texts.map(function (text) {
      var len = stripWordTags(text).length;
      if (/^[♪♫]+$/.test(text)) return 1.25;
      return 1.65 + Math.min(len, 64) / 14;
    });
    // Short tracks: shrink base so lines still fit.
    var targetBase = usable / count;
    if (targetBase < 2.4) {
      weights = texts.map(function (text) {
        return Math.max(2, text.length);
      });
    }
    var total = weights.reduce(function (a, b) { return a + b; }, 0);

    var result = [];
    var cursor = startAt;
    for (var i = 0; i < count; i++) {
      var span = usable * (weights[i] / total);
      var start = cursor;
      var end = i === count - 1 ? endAt : cursor + span;
      result.push({ start: start, end: Math.max(end, start + 0.4), text: texts[i] });
      cursor = end;
    }
    return result;
  }

  /**
   * Add a title card at the start when the song has a real intro before line one.
   * Returns a new array.
   */
  function withIntro(lines, title, artist, durationSeconds) {
    var list = Array.isArray(lines) ? lines.slice() : [];
    if (!list.length || !title || !String(title).trim()) return list;
    var dur = Number(durationSeconds) || 0;
    var firstStart = Math.max(0, Number(list[0].start) || 0);
    // The intro card shows until the first lyric starts. If lyrics start at once,
    // it holds for one second so the song name can still be read.
    var hold = Math.max(1.0, firstStart);
    if (dur > 1.2) hold = Math.min(hold, dur - 1.0);
    list.unshift({
      start: 0,
      end: hold,
      hold: hold,
      text: String(title).trim(),
      kind: 'title',
      artist: artist || ''
    });
    return list;
  }

  function findLineIndex(lines, time) {
    if (!Array.isArray(lines) || lines.length === 0) return -1;
    if (time < lines[0].start) return -1;
    var lo = 0;
    var hi = lines.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (lines[mid].start <= time) lo = mid;
      else hi = mid - 1;
    }
    // Respect an explicit end (for a title card / outro) only when it is shorter than the next start.
    if (lo < lines.length - 1 || !lines[lo].end) return lo;
    return lo;
  }

  /** Format seconds as 0:00 for controls. */
  function formatClock(seconds) {
    var s = Math.max(0, Math.floor(Number(seconds) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  /** Format seconds as 00:00.00 for the top chrome. */
  function formatPrecise(seconds) {
    var value = Math.max(0, Number(seconds) || 0);
    var m = Math.floor(value / 60);
    var sec = Math.floor(value % 60);
    var cs = Math.floor((value * 100) % 100);
    return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') + '.' + String(cs).padStart(2, '0');
  }

  function countWords(text) {
    var parts = String(text || '').trim().split(/\s+/).filter(Boolean);
    return parts.length;
  }

  var api = {
    parseLyrics: parseLyrics,
    autoTime: autoTime,
    withIntro: withIntro,
    findLineIndex: findLineIndex,
    formatClock: formatClock,
    formatPrecise: formatPrecise,
    stripWordTags: stripWordTags,
    countWords: countWords,
    isNoteLine: isNoteLine
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PapercutLyrics = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
