/* Builds the Spicetify extension from the desktop app sources.
   Usage: node spicetify/build.js [--install]
   --install also copies the file to %APPDATA%/spicetify/Extensions. */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(__dirname, 'papercut-lyrics.js');

function read(file) {
  return fs.readFileSync(path.join(SRC, file), 'utf8');
}

/* 1. CSS: inline the fonts as data URLs and make the shadow root the variable scope. */
let css = read('styles.css');
css = css.replace(/url\(["']?\.\.\/assets\/fonts\/([^"')]+)["']?\)/g, (_m, file) => {
  const data = fs.readFileSync(path.join(ROOT, 'assets', 'fonts', file)).toString('base64');
  return 'url("data:font/ttf;base64,' + data + '")';
});
css = css.replace(/:root\b/g, ':host');

/* 2. HTML: take the app shell markup (from #app down to the audio element). */
const htmlSrc = read('index.html');
const start = htmlSrc.indexOf('<div id="app"');
const endMarker = '<audio id="audio" preload="auto"></audio>\n</div>';
const end = htmlSrc.indexOf(endMarker);
if (start < 0 || end < 0) throw new Error('index.html: could not find the app shell.');
const html = htmlSrc.slice(start, end + endMarker.length);

/* 3. Lyrics parser: unchanged. */
const lyrics = read('lyrics.js');

/* 4. App engine: turn the IIFE into a boot function that works on the shadow root. */
let app = read('app.js').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const bootAt = app.indexOf('(function () {');
if (bootAt < 0) throw new Error('app.js: unexpected start.');
app = app.slice(bootAt).replace('(function () {', 'function __papercutBoot(ROOT) {');
const tail = app.lastIndexOf('})();');
if (tail < 0) throw new Error('app.js: unexpected end.');
app = app.slice(0, tail) + '}' + app.slice(tail + 5);
const dollar = '  const $ = (id) => document.getElementById(id);';
if (!app.includes(dollar)) throw new Error('app.js: could not find the $ helper.');
app = app.replace(dollar, '  const $ = (id) => ROOT.getElementById(id);');
// No Papercut keyboard shortcuts or file drag handlers inside Spotify.
if (!app.includes('    bindKeyboard();\n')) throw new Error('app.js: could not find bindKeyboard call.');
app = app.replace('    bindKeyboard();\n', '');
if (!app.includes('    bindDragAndDrop();\n')) throw new Error('app.js: could not find bindDragAndDrop call.');
app = app.replace('    bindDragAndDrop();\n', '');

/* 5. Fill the extension template. */
let out = fs.readFileSync(path.join(__dirname, 'extension-source.js'), 'utf8');
const replaceOnce = (marker, value) => {
  if (!out.includes(marker)) throw new Error('Template marker missing: ' + marker);
  out = out.replace(marker, () => value);
};
replaceOnce('/*__PAPERCUT_CSS__*/""', JSON.stringify(css));
replaceOnce('/*__PAPERCUT_HTML__*/""', JSON.stringify(html));
replaceOnce('/*__PAPERCUT_LYRICS__*/', lyrics);
replaceOnce('/*__PAPERCUT_APP__*/', app);

fs.writeFileSync(OUT, out, 'utf8');
console.log('Built', path.relative(ROOT, OUT), '(' + Math.round(Buffer.byteLength(out) / 1024) + ' KB)');

if (process.argv.includes('--install')) {
  const dir = path.join(process.env.APPDATA || '', 'spicetify', 'Extensions');
  if (!fs.existsSync(dir)) throw new Error('Spicetify Extensions folder not found: ' + dir);
  const target = path.join(dir, 'papercut-lyrics.js');
  fs.copyFileSync(OUT, target);
  console.log('Installed', target);
}
