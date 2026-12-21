/* ============================================================
   PAPERCUT LYRICS — built-in demo song (synthesized offline)
   No audio files or copyrighted music are bundled.
   ============================================================ */
(function (root) {
  'use strict';

  var BPM = 96;
  var BEAT = 60 / BPM;          // 0.625s
  var BAR = BEAT * 4;           // 2.5s
  var BARS = 16;
  var DURATION = BARS * BAR + 2; // 42s

  var DEMO_INFO = {
    id: 'papercut-demo',
    title: 'Papercut',
    artist: 'The Type Machine',
    album: 'Side A',
    filename: 'papercut-demo.wav',
    duration: DURATION,
    isDemo: true
  };

  // 17 frames: title, 15 lyric scenes, final tag. Each scene lands on the next bar.
  var DEMO_LYRICS = [
    'Papercut',
    'Turn the volume up',
    'Let the colors bleed',
    'Every word becomes a frame',
    'That you can feel',
    'Black and blue on paper white',
    'We set the letters free',
    'No looking back tonight',
    'Just you and me',
    'Every line a lightning strike',
    'Burning on the screen',
    'Papercut, papercut',
    'Play it loud',
    'Static in the heartbeat',
    'Neon in the noise',
    'Every word becomes a frame',
    'Cut to black'
  ];

  function buildDemoLines() {
    return DEMO_LYRICS.map(function (text, index) {
      var start = index * BAR;
      var end = index === DEMO_LYRICS.length - 1 ? DURATION : (index + 1) * BAR;
      var line = { start: start, end: end, text: text };
      if (index === 0) {
        line.kind = 'title';
        line.artist = DEMO_INFO.artist;
      }
      if (index === DEMO_LYRICS.length - 1) line.kind = 'outro';
      return line;
    });
  }

  /* ---------- Web Audio synthesis ---------- */

  var CHORDS = [
    { bass: 110.00, pad: [110.00, 164.81, 220.00, 261.63], arp: [220.00, 329.63, 440.00, 523.25] },   // Am7
    { bass: 87.31,  pad: [87.31, 130.81, 174.61, 220.00], arp: [174.61, 261.63, 349.23, 440.00] },    // Fmaj7
    { bass: 65.41,  pad: [65.41, 98.00, 130.81, 164.81], arp: [130.81, 196.00, 261.63, 329.63] },     // Cmaj
    { bass: 98.00,  pad: [98.00, 146.83, 196.00, 246.94], arp: [196.00, 293.66, 392.00, 493.88] }     // G
  ];

  function chordForBar(bar) {
    return CHORDS[Math.floor(bar / 4) % CHORDS.length];
  }

  function makeNoiseBuffer(ctx) {
    var length = Math.floor(ctx.sampleRate * 1.0);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function scheduleTone(ctx, dest, opts) {
    var osc = ctx.createOscillator();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq, opts.t);
    if (opts.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), opts.t + (opts.glide || opts.dur));
    if (opts.detune) osc.detune.value = opts.detune;

    var node = osc;
    if (opts.filterFreq) {
      var filter = ctx.createBiquadFilter();
      filter.type = opts.filterType || 'lowpass';
      filter.frequency.setValueAtTime(opts.filterFreq, opts.t);
      filter.Q.value = opts.q || 0.7;
      node.connect(filter);
      node = filter;
    }
    var gain = ctx.createGain();
    var attack = opts.attack == null ? 0.008 : opts.attack;
    var release = opts.release == null ? 0.1 : opts.release;
    var peak = opts.vol == null ? 0.1 : opts.vol;
    var sustainUntil = Math.max(opts.t + attack + 0.001, opts.t + opts.dur - release);
    gain.gain.setValueAtTime(0.0001, opts.t);
    gain.gain.exponentialRampToValueAtTime(peak, opts.t + attack);
    gain.gain.setValueAtTime(peak, sustainUntil);
    gain.gain.exponentialRampToValueAtTime(0.0001, opts.t + opts.dur);

    if (opts.pan != null && ctx.createStereoPanner) {
      var panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(opts.pan, opts.t);
      node.connect(gain).connect(panner).connect(dest);
    } else {
      node.connect(gain).connect(dest);
    }
    osc.start(opts.t);
    osc.stop(opts.t + opts.dur + 0.03);
  }

  function scheduleNoise(ctx, dest, noise, opts) {
    var src = ctx.createBufferSource();
    src.buffer = noise;
    var filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || 'highpass';
    filter.frequency.setValueAtTime(opts.filterFreq || 6000, opts.t);
    filter.Q.value = opts.q || 0.8;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(opts.vol == null ? 0.05 : opts.vol, opts.t);
    gain.gain.exponentialRampToValueAtTime(0.0001, opts.t + opts.dur);
    src.connect(filter).connect(gain).connect(dest);
    src.start(opts.t);
    src.stop(opts.t + opts.dur + 0.02);
  }

  function renderDemoAudio() {
    var Offline = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    if (!Offline) return Promise.reject(new Error('This browser cannot build the demo audio.'));
    var ctx = new Offline(2, Math.ceil(44100 * DURATION), 44100);
    var master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, 0);
    master.gain.exponentialRampToValueAtTime(0.78, 0.4);
    master.gain.setValueAtTime(0.78, DURATION - 1.4);
    master.gain.exponentialRampToValueAtTime(0.0001, DURATION - 0.05);

    var compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -15;
    compressor.knee.value = 20;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.18;
    master.connect(compressor);
    compressor.connect(ctx.destination);

    var noise = makeNoiseBuffer(ctx);

    // ---- Drums, bass, pad, arp: one bar at a time ----
    for (var bar = 0; bar < BARS; bar++) {
      var barT = bar * BAR;
      var chord = chordForBar(bar);
      var section = Math.floor(bar / 4); // 4 sections of 4 bars
      var fillBar = (bar === 3 || bar === 7 || bar === 11 || bar === 15);

      // Pad chord
      for (var n = 0; n < chord.pad.length; n++) {
        var padFreq = chord.pad[n];
        for (var d = 0; d < 2; d++) {
          scheduleTone(ctx, master, {
            type: d === 0 ? 'sawtooth' : 'triangle',
            freq: padFreq,
            detune: d === 0 ? -7 : 7,
            t: barT,
            dur: BAR + 0.25,
            vol: d === 0 ? 0.018 : 0.022,
            attack: 0.28,
            release: 0.32,
            filterFreq: 900 + section * 140,
            filterType: 'lowpass',
            pan: d === 0 ? -0.22 : 0.22
          });
        }
      }

      // Bass: quarter notes with a syncopated push at the end of each bar
      for (var b = 0; b < 4; b++) {
        var bassT = barT + b * BEAT;
        scheduleTone(ctx, master, {
          type: 'sawtooth',
          freq: chord.bass,
          t: bassT,
          dur: BEAT * 0.82,
          vol: 0.17,
          attack: 0.012,
          release: 0.08,
          filterFreq: 380,
          filterType: 'lowpass',
          q: 1.2
        });
        scheduleTone(ctx, master, {
          type: 'sine',
          freq: chord.bass / 2,
          t: bassT,
          dur: BEAT * 0.82,
          vol: 0.14,
          attack: 0.01,
          release: 0.1
        });
      }
      if (bar % 2 === 1 && !fillBar) {
        scheduleTone(ctx, master, {
          type: 'sawtooth', freq: chord.bass, t: barT + 3.5 * BEAT, dur: BEAT * 0.4,
          vol: 0.12, attack: 0.008, release: 0.06, filterFreq: 420, filterType: 'lowpass'
        });
      }

      // Kick + snare + hats on an eighth-note grid
      for (var step = 0; step < 8; step++) {
        var stepT = barT + step * (BEAT / 2);

        // Hats
        scheduleNoise(ctx, master, noise, {
          filterType: 'highpass', filterFreq: 7200, t: stepT,
          dur: step % 2 === 1 ? 0.07 : 0.035, vol: step % 2 === 1 ? 0.042 : 0.026, q: 0.6
        });

        // Kick on 1 and 3 (+ pickup)
        if (step === 0 || step === 4 || (step === 7 && bar % 2 === 1) || (step === 3 && section >= 2 && bar % 2 === 0)) {
          scheduleTone(ctx, master, {
            type: 'sine', freq: 150, endFreq: 43, glide: 0.11, t: stepT,
            dur: 0.32, vol: step === 0 || step === 4 ? 0.62 : 0.42, attack: 0.004, release: 0.26
          });
        }

        // Snare / clap on 2 and 4
        if (step === 2 || step === 6) {
          scheduleNoise(ctx, master, noise, {
            filterType: 'bandpass', filterFreq: 1900, q: 0.7, t: stepT, dur: 0.19, vol: 0.24
          });
          scheduleTone(ctx, master, {
            type: 'triangle', freq: 185, endFreq: 120, glide: 0.08, t: stepT,
            dur: 0.14, vol: 0.12, attack: 0.003, release: 0.11
          });
        }
      }

      // Transition sweep into each new section
      if (bar === 3 || bar === 7 || bar === 11) {
        scheduleNoise(ctx, master, noise, {
          filterType: 'highpass', filterFreq: 3200, t: barT + 2 * BEAT,
          dur: BAR * 0.52, vol: 0.06, q: 0.4
        });
      }

      // Arp / pluck: enters on bar 2, builds through the track
      if (bar >= 2) {
        var pattern = [0, 1, 2, 3, 2, 1, 2, 3];
        for (var a = 0; a < 8; a++) {
          if (bar < 4 && a % 2 === 1) continue; // lighter intro section
          var note = chord.arp[pattern[a]];
          scheduleTone(ctx, master, {
            type: 'triangle',
            freq: note,
            t: barT + a * (BEAT / 2),
            dur: 0.55,
            vol: 0.05 + section * 0.008,
            attack: 0.006,
            release: 0.46,
            filterFreq: 2600,
            filterType: 'lowpass',
            pan: a % 2 === 0 ? -0.34 : 0.34
          });
          scheduleTone(ctx, master, {
            type: 'sine',
            freq: note * 2,
            t: barT + a * (BEAT / 2),
            dur: 0.32,
            vol: 0.018,
            attack: 0.004,
            release: 0.28,
            pan: a % 2 === 0 ? 0.3 : -0.3
          });
        }
      }

      // Snare fill on the last half-beat of every fourth bar
      if (fillBar) {
        for (var f = 0; f < 4; f++) {
          scheduleNoise(ctx, master, noise, {
            filterType: 'bandpass', filterFreq: 1700, q: 0.8,
            t: barT + 3.5 * BEAT + f * (BEAT / 4),
            dur: 0.11, vol: 0.1 + f * 0.035
          });
        }
      }
    }

    // Final lift: a soft high chord that rings out over the tail
    var tailChord = CHORDS[0];
    for (var k = 0; k < tailChord.pad.length; k++) {
      scheduleTone(ctx, master, {
        type: 'triangle', freq: tailChord.pad[k] * 2, t: BARS * BAR,
        dur: 1.95, vol: 0.03, attack: 0.04, release: 1.85, filterFreq: 2400, filterType: 'lowpass',
        pan: k % 2 === 0 ? -0.25 : 0.25
      });
    }

    return ctx.startRendering();
  }

  /* ---------- WAV encoding ---------- */

  function bufferToWavBlob(buffer) {
    var channels = 2;
    var frames = buffer.length;
    var bytesPerSample = 2;
    var dataSize = frames * channels * bytesPerSample;
    var out = new ArrayBuffer(44 + dataSize);
    var view = new DataView(out);

    function writeString(offset, text) {
      for (var i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    }

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * channels * bytesPerSample, true);
    view.setUint16(32, channels * bytesPerSample, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    var left = buffer.getChannelData(0);
    var right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
    var offset = 44;
    for (var i = 0; i < frames; i++) {
      var l = Math.max(-1, Math.min(1, left[i]));
      var r = Math.max(-1, Math.min(1, right[i]));
      view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      offset += 4;
    }
    return new Blob([out], { type: 'audio/wav' });
  }

  var cache = null;

  async function createDemoTrack() {
    if (!cache) {
      cache = (async function () {
        var rendered = await renderDemoAudio();
        var blob = bufferToWavBlob(rendered);
        return {
          track: Object.assign({}, DEMO_INFO, { blob: blob }),
          lines: buildDemoLines()
        };
      })();
    }
    var result = await cache;
    return { track: Object.assign({}, result.track), lines: result.lines.map(function (l) { return Object.assign({}, l); }) };
  }

  root.PapercutDemo = {
    createDemoTrack: createDemoTrack,
    demoInfo: DEMO_INFO
  };
})(typeof window !== 'undefined' ? window : this);
