# Papercut Lyrics

Papercut Lyrics adds a docked lyric panel to the right side of Spotify. It shows the current song with a kinetic type film look: big words, cut and camera-sweep transitions, colour themes that follow the music, and a calm sheet for lyrics without timing.

It runs as a Spicetify extension. Lyrics come from LRCLIB, with extra fallbacks for synced and plain lyrics. Songs without a strict match show "NO LYRICS FOUND" instead of unrelated lyrics.

## Transitions and visuals

Each line enters with one of ten cut styles: cut, snap, band, stamp, punch, slice, curtain, rise, glint and unfold.

Many line changes use a camera sweep instead. There are twelve sweep moves: whip, orbit, push, rise, crane, swing, spiral, dolly, drift, barrel, swoop and drop. Each sweep also moves the light effects on the panel: a soft flare, angled streaks and a bloom highlight.

When a cut switches between a light and a dark theme, the colour change uses a soft fade or a lighter wipe. This avoids harsh dark/light flashes and keeps the words readable. Song changes use the cover and title card, so the next song starts smoothly.

## Images

![Dark ink theme](images/ink.jpg)

![Crimson theme](images/crimson.jpg)

![Light paper theme](images/paper.jpg)

![Alternate red theme](images/red.jpg)

## Install

1. Install [Spicetify](https://spicetify.app/).
2. Copy `papercut-lyrics.js` into your Spicetify Extensions folder:
   - Windows: `%APPDATA%\spicetify\Extensions\papercut-lyrics.js`
   - Linux/macOS: `~/.config/spicetify/Extensions/papercut-lyrics.js`
3. Run `spicetify config extensions papercut-lyrics.js` and then `spicetify apply`.
4. Restart Spotify and click the Papercut Lyrics button next to the Lyrics button in the playbar.

## Files

- `papercut-lyrics.js` — the built extension for Spicetify.
- `extension-source.js` — the extension bridge source that is built together with the lyric engine.
- `images/` — panel screenshots from real Spotify playback.
