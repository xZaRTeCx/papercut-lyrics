# Papercut Lyrics

Papercut Lyrics is a lyrics player for Spotify. It comes in two parts:

- A Spicetify extension that puts a lyrics panel over the Spotify main view and right sidebar.
- A desktop app that shows the same animated lyrics in its own window.

The words fill the panel, stack vertically, and change with the song. Each line has one of ten cut styles or one of twelve camera sweep moves. Colors follow the music.

Lyrics come from LRCLIB, with fallbacks for synced and plain lyrics. If there is no close match, the panel shows "NO LYRICS FOUND" instead of lyrics from a different song. Lyrics without timestamps open as a plain scrollable page.

## What it does

- Stacks lyric words vertically, up to five rows in the Spotify side panel and four rows in the wide view. This keeps the text large.
- Uses ten cut styles: cut, snap, band, stamp, punch, slice, curtain, rise, glint, and unfold.
- Uses twelve camera sweep moves: whip, orbit, push, rise, crane, swing, spiral, dolly, drift, barrel, swoop, and drop.
- Adds a lens flare, speed streaks, and a soft glow during sweeps. Cut scenes get a slow light sheen behind the words.
- Fades the background when switching between a light and a dark theme, so there is no harsh flash.
- Shows the cover and title card at the end of a song, so the next song starts from the same image.

## Images

![Dark ink theme](images/ink.jpg)

![Crimson theme](images/crimson.jpg)

![Light paper theme](images/paper.jpg)

![Alternate red theme](images/red.jpg)

## Desktop app

The desktop app runs with Electron.

1. Run `npm install`.
2. Run `npm start` to open the app.
3. Run `npm run pack` to build it into `release/Papercut Lyrics-win32-x64`. After that, `Start Papercut Lyrics.bat` opens the built app.

## Install the Spotify extension

1. Install [Spicetify](https://spicetify.app/).
2. Copy `spicetify/papercut-lyrics.js` into your Spicetify Extensions folder and keep the name `papercut-lyrics.js`:
   - Windows: `%APPDATA%\spicetify\Extensions\papercut-lyrics.js`
   - Linux/macOS: `~/.config/spicetify/Extensions/papercut-lyrics.js`
3. Run `spicetify config extensions papercut-lyrics.js` and then `spicetify apply`.
4. Restart Spotify and click the Papercut Lyrics button next to the Lyrics button in the playbar.

To rebuild the extension from the sources, run `node spicetify/build.js`. Add `--install` to also copy the built file into your Spicetify Extensions folder.

## Files

- `main.js`, `preload.js`: the Electron desktop app.
- `src/`: the lyric engine, styles, lyrics parser, demo page, and app shell shared by both versions.
- `spicetify/papercut-lyrics.js`: the built extension for Spicetify.
- `spicetify/extension-source.js`: the extension bridge source that gets built together with the lyric engine.
- `spicetify/build.js`: builds the extension from `src/` and `assets/`.
- `assets/`: fonts and the app icon.
- `images/`: panel screenshots from real Spotify playback.
