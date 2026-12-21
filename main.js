const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const { spawn, spawnSync } = require('node:child_process');

let mainWindow = null;

const USER_AGENT = 'PapercutLyrics/1.0 (local desktop kinetic lyrics player)';

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#071016',
    title: 'Papercut Lyrics',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('enter-full-screen', () => mainWindow.webContents.send('window:fullscreen', true));
  mainWindow.on('leave-full-screen', () => mainWindow.webContents.send('window:fullscreen', false));
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* ---------- Filename helpers ---------- */

function cleanName(value) {
  return String(value || '')
    .replace(/\.(mp3|wav|m4a|flac|ogg|opus|aac|webm)$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripNoise(value) {
  return value
    .replace(/\s*[\[(](official\s*(music\s*)?(video|audio)|lyrics?( video)?|audio|visualizer|hd|hq|explicit|clean|remaster(ed)?(\s*\d{4})?)[\])]/gi, ' ')
    .replace(/\s*-\s*(official\s*(music\s*)?(video|audio)|lyrics?( video)?|audio|visualizer)\s*$/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function guessFromFilename(filename) {
  let base = cleanName(filename);
  base = base.replace(/^\s*\d{1,2}\s*[-._)]\s+/, '');
  const split = base.split(/\s+[-–—]\s+/);
  let artist = '';
  let title = base;
  if (split.length >= 2) {
    artist = split[0].trim();
    title = split.slice(1).join(' - ').trim();
  } else {
    // "Artist – Title" with en dash is covered above. Try "Artist -Title".
    const loose = base.match(/^(.{2,40}?)\s*-\s*(.+)$/);
    if (loose) {
      artist = loose[1].trim();
      title = loose[2].trim();
    }
  }
  return { artist: stripNoise(artist), title: stripNoise(title) || base };
}

function parseArtists(common) {
  if (!Array.isArray(common.artists) || common.artists.length === 0) return '';
  return common.artists.join(', ');
}

/* ---------- IPC: song picker + metadata ---------- */

ipcMain.handle('song:pick', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose a song',
    properties: ['openFile'],
    filters: [
      { name: 'Audio files', extensions: ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'opus', 'aac', 'webm'] },
      { name: 'All files', extensions: ['*'] }
    ]
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  const info = await describeSong(filePath);
  try {
    const buffer = await fs.readFile(filePath);
    info.data = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  } catch (error) {
    console.warn('Could not read audio bytes:', error.message);
  }
  return info;
});

async function describeSong(filePath) {
  const filename = path.basename(filePath);
  const guessed = guessFromFilename(filename);
  const info = {
    path: filePath,
    filename,
    artist: guessed.artist,
    title: guessed.title,
    album: '',
    duration: 0,
    hasArtwork: false,
    artworkDataUrl: ''
  };

  try {
    const mime = await import('music-metadata');
    const metadata = await mime.parseFile(filePath, { duration: true, skipCovers: false });
    const common = metadata.common || {};
    const format = metadata.format || {};
    if (common.title) info.title = stripNoise(String(common.title)) || info.title;
    const taggedArtist = parseArtists(common);
    if (taggedArtist) info.artist = taggedArtist;
    if (common.album) info.album = String(common.album);
    if (Number.isFinite(format.duration) && format.duration > 0) info.duration = format.duration;
    if (Array.isArray(common.picture) && common.picture.length > 0) {
      const pic = common.picture[0];
      if (pic && pic.data && pic.data.length < 5_000_000) {
        const fmt = (pic.format || 'image/jpeg').replace('image/jpg', 'image/jpeg');
        info.artworkDataUrl = `data:${fmt};base64,${Buffer.from(pic.data).toString('base64')}`;
        info.hasArtwork = true;
      }
    }
  } catch (error) {
    console.warn('Metadata read failed, using filename:', error.message);
  }
  return info;
}

ipcMain.handle('file:describe', async (_event, filePath) => {
  if (!filePath) return null;
  try {
    await fs.access(filePath);
    return describeSong(filePath);
  } catch {
    return null;
  }
});

/* ---------- IPC: lyrics lookup (LRCLIB) ---------- */

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(feat|ft|featuring)\.?\s+[^,]+/g, ' ')
    .replace(/[^a-z0-9\u00c0-\u024f\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function lrclib(pathname, params) {
  const url = new URL(`https://lrclib.net/api/${pathname}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      url.searchParams.set(key, String(value).trim());
    }
  }
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(9000)
  });
  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Lyrics service returned ${response.status}`);
  }
  return response.json();
}

function rawExact(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function scoreCandidate(item, wanted, duration) {
  if (!item) return -Infinity;
  let score = 0;
  const itemTitle = normalize(item.trackName);
  const itemArtist = normalize(item.artistName);
  const itemAlbum = normalize(item.albumName);
  if (itemTitle && wanted.title && itemTitle === wanted.title) {
    score += 60;
    // Prefer a clean title (e.g. "Numb") over one with extra tags (e.g. "Numb (Numb)").
    if (wanted.titleExact && rawExact(item.trackName) === wanted.titleExact) score += 9;
  } else if (itemTitle && wanted.title && (itemTitle.includes(wanted.title) || wanted.title.includes(itemTitle))) {
    score += 32;
  }
  if (itemArtist && wanted.artist) {
    if (itemArtist === wanted.artist) {
      score += 45;
      if (wanted.artistExact && rawExact(item.artistName) === wanted.artistExact) score += 5;
    } else if (itemArtist.includes(wanted.artist) || wanted.artist.includes(itemArtist)) {
      score += 22;
    }
  }
  if (itemAlbum && wanted.album && itemAlbum === wanted.album) score += 10;
  if (item.syncedLyrics) score += 30;
  else if (item.instrumental) score += 12;
  else if (item.plainLyrics) score += 8;
  if (Number.isFinite(duration) && duration > 0 && Number.isFinite(item.duration) && item.duration > 0) {
    const delta = Math.abs(item.duration - duration);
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
  const shorter = itemTitle.length <= wantedTitle.length ? itemTitle : wantedTitle;
  const longer = itemTitle.length <= wantedTitle.length ? wantedTitle : itemTitle;
  if (shorter.length >= 4 && longer.includes(shorter) && shorter.length / longer.length >= 0.55) {
    if (shorter.includes(' ') || shorter.length >= 6) return 1;
  }
  return 0;
}

function artistList(value) {
  return String(value || '').toLowerCase()
    .replace(/\b(feat|ft|featuring)\b\.?/g, ' and ')
    .split(/\s*(?:,|&|\/|\band\b|\bwith\b|\bx\b)\s*/)
    .map((s) => normalize(s))
    .filter((s) => s.length > 1);
}

function artistMatchLevel(itemArtist, wantedArtist) {
  if (!itemArtist || !wantedArtist) return 0;
  if (itemArtist === wantedArtist) return 2;
  const a = artistList(itemArtist);
  const b = artistList(wantedArtist);
  let best = 0;
  for (const x of a) {
    for (const y of b) {
      if (x === y) best = Math.max(best, 2);
      else if (x.length >= 3 && y.length >= 3 && (x.includes(y) || y.includes(x)) &&
               Math.min(x.length, y.length) / Math.max(x.length, y.length) >= 0.5) best = Math.max(best, 1);
    }
  }
  if (!best && (itemArtist.includes(wantedArtist) || wantedArtist.includes(itemArtist)) &&
      Math.min(itemArtist.length, wantedArtist.length) / Math.max(itemArtist.length, wantedArtist.length) >= 0.5) {
    best = 1;
  }
  return best;
}

// A candidate must match the song itself. Duration and synced data only break ties.
function acceptCandidate(item, wanted, duration) {
  if (!item) return false;
  const titleLevel = titleMatchLevel(normalize(item.trackName || item.title || ''), wanted.title);
  if (!titleLevel) return false;
  if (wanted.artist) {
    const artistLevel = artistMatchLevel(String(item.artistName || item.artist || ''), String(wanted.artistRaw || wanted.artist || ''));
    if (!artistLevel) return false;
    if (titleLevel < 2 && artistLevel < 2) return false;
  } else if (titleLevel < 2) {
    return false;
  }
  const dur = Number(item.duration) || 0;
  if (duration > 0 && dur > 0 && Math.abs(dur - duration) > Math.max(25, duration * 0.2)) return false;
  return true;
}

function pickBest(list, wanted, duration) {
  const items = Array.isArray(list) ? list : (list ? [list] : []);
  let best = null;
  let bestScore = -Infinity;
  for (const item of items) {
    if (!acceptCandidate(item, wanted, duration)) continue;
    const score = scoreCandidate(item, wanted, duration);
    if (score > bestScore) { best = item; bestScore = score; }
  }
  return bestScore > -Infinity ? best : null;
}

function simplify(item) {
  if (!item) return null;
  return {
    id: item.id,
    trackName: item.trackName || '',
    artistName: item.artistName || '',
    albumName: item.albumName || '',
    duration: item.duration || 0,
    instrumental: Boolean(item.instrumental),
    plainLyrics: item.plainLyrics || '',
    syncedLyrics: item.syncedLyrics || '',
    source: item.source || 'LRCLIB'
  };
}

/* ---------- external lyrics fallback: other synced databases, then static sites ---------- */

async function fetchLyricsUrl(url, asText, timeoutMs) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: asText ? 'text/plain' : 'application/json' },
    signal: AbortSignal.timeout(timeoutMs || 8000)
  });
  if (!response.ok) throw new Error(`Lyrics service returned ${response.status}`);
  return asText ? response.text() : response.json();
}

function cleanStaticLyrics(text) {
  let lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  lines = lines.filter((line, i) => !(i < 4 && /^paroles de la chanson/i.test(line.trim())));
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.join('\n').trim();
}

function ttmlTimeToSeconds(value) {
  const m = /^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/.exec(String(value || '').trim());
  if (!m) return NaN;
  return (m[1] ? Number(m[1]) * 3600 : 0) + Number(m[2]) * 60 + Number(m[3]);
}

function ttmlToLrc(xml) {
  const out = [];
  const re = /<p\b[^>]*\bbegin="([^"]+)"[^>]*>([\s\S]*?)<\/p>/g;
  let m;
  while ((m = re.exec(String(xml || '')))) {
    const sec = ttmlTimeToSeconds(m[1]);
    if (!Number.isFinite(sec)) continue;
    const text = m[2]
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const mm = Math.floor(sec / 60);
    const ss = sec - mm * 60;
    out.push(`[${String(mm).padStart(2, '0')}:${(ss < 10 ? '0' : '')}${ss.toFixed(2)}]${text}`);
  }
  return out.join('\n');
}

async function megalobizLookup(query, wanted, duration) {
  if (!query.title && !query.artist) return null;
  const url = 'https://api.megalobiz.com/api/public/v1/search?limit=5' +
    (query.title ? '&title=' + encodeURIComponent(query.title) : '') +
    (query.artist ? '&artist=' + encodeURIComponent(query.artist) : '') +
    (duration > 0 ? '&duration=' + Math.round(duration) : '');
  try {
    const data = await fetchLyricsUrl(url, false, 7500);
    const list = (data && data.results) || [];
    // Megalobiz search is fuzzy: keep only results that match this title and artist.
    const mapped = list.map((r) => ({ trackName: r.title, artistName: r.artist, duration: r.duration, syncedLyrics: 'lrc', source: 'MEGALOBIZ', raw: r }));
    const best = pickBest(mapped, wanted, duration);
    if (!best) return null;
    const row = best.raw;
    const lrcUrl = row.lrc_url || `https://api.megalobiz.com/api/public/v1/lrc/${row.id}?format=lrc`;
    const lrc = await fetchLyricsUrl(lrcUrl, true, 7500);
    if (!lrc || !lrc.includes('[')) return null;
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
  } catch (error) {
    return null;
  }
}

async function unisonLookup(query, wanted, duration) {
  if (!query.title || !query.artist) return null;
  const url = 'https://unison.betterlyrics.org/lyrics?song=' + encodeURIComponent(query.title) + '&artist=' + encodeURIComponent(query.artist);
  try {
    const res = await fetchLyricsUrl(url, false, 8000);
    if (!res || !res.success || !res.data) return null;
    const d = res.data;
    const raw = String(d.lyrics || '');
    if (!raw.trim()) return null;
    const fmt = String(d.format || '').toLowerCase();
    const syncType = String(d.syncType || '').toLowerCase();
    let synced = '';
    let plain = '';
    if (fmt === 'lrc' && syncType !== 'plain') synced = raw;
    else if (fmt === 'ttml' && syncType !== 'plain') synced = ttmlToLrc(raw);
    else plain = fmt === 'ttml' ? raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : cleanStaticLyrics(raw);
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
  } catch (error) {
    return null;
  }
}

async function lyricsOvhLookup(query, duration) {
  if (!query.title || !query.artist) return null;
  const url = 'https://api.lyrics.ovh/v1/' + encodeURIComponent(query.artist) + '/' + encodeURIComponent(query.title);
  try {
    const res = await fetchLyricsUrl(url, false, 7000);
    const text = cleanStaticLyrics(res && res.lyrics ? res.lyrics : '');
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
  } catch (error) {
    return null;
  }
}

ipcMain.handle('lyrics:lookup', async (_event, query) => {
  const wanted = {
    title: normalize(query.title),
    artist: normalize(query.artist),
    artistRaw: String(query.artist || ''),
    album: normalize(query.album),
    titleExact: rawExact(query.title),
    artistExact: rawExact(query.artist)
  };
  const duration = Number(query.duration) || 0;
  if (!wanted.title && !wanted.artist) {
    return { ok: false, error: 'Add a song title or artist first.', result: null };
  }

  try {
    const q = [query.artist, query.title].filter(Boolean).join(' ').trim();
    const lrclibTask = Promise.allSettled([
      wanted.title && wanted.artist ? lrclib('search', { track_name: query.title, artist_name: query.artist }) : Promise.resolve(null),
      q ? lrclib('search', { q }) : Promise.resolve(null),
      wanted.title && wanted.artist && duration > 30 ? lrclib('get', {
        artist_name: query.artist,
        track_name: query.title,
        album_name: query.album || '',
        duration: Math.round(duration)
      }) : Promise.resolve(null)
    ]).then((settled) => {
      const anyOk = settled.some((item) => item.status === 'fulfilled');
      if (!anyOk) return { best: null, anyOk: false };
      const [directResult, broadResult, exactResult] = settled.map((item) => item.status === 'fulfilled' ? item.value : null);
      let best = pickBest(directResult, wanted, duration);
      const candidate = pickBest(broadResult, wanted, duration);
      if (candidate && (!best || scoreCandidate(candidate, wanted, duration) > scoreCandidate(best, wanted, duration))) best = candidate;
      const exactItem = Array.isArray(exactResult) ? exactResult[0] : exactResult;
      if (exactItem && (exactItem.syncedLyrics || exactItem.plainLyrics) &&
          (!best || scoreCandidate(exactItem, wanted, duration) >= scoreCandidate(best, wanted, duration))) {
        best = exactItem;
      }
      if (best) best.source = 'LRCLIB';
      return { best, anyOk: true };
    });

    const settled = await Promise.allSettled([lrclibTask, megalobizLookup(query, wanted, duration), unisonLookup(query, wanted, duration), lyricsOvhLookup(query, duration)]);
    const lr = settled[0].status === 'fulfilled' ? settled[0].value : { best: null, anyOk: false };
    let anyOk = lr.anyOk;
    const candidates = [];
    if (lr.best) candidates.push(lr.best);
    for (let i = 1; i < settled.length; i++) {
      if (settled[i].status === 'fulfilled' && settled[i].value) {
        anyOk = true;
        candidates.push(settled[i].value);
      }
    }
    if (!anyOk) throw new Error('Could not reach the lyrics service.');
    // A synced result always wins. Static lyrics are only used when nothing is synced.
    const synced = candidates.filter((c) => Boolean(c.syncedLyrics));
    const pool = synced.length ? synced : candidates;
    const best = pickBest(pool, wanted, duration);
    return { ok: true, result: simplify(best), error: best ? '' : 'No lyrics found for this track.' };
  } catch (error) {
    return { ok: false, result: null, error: error.name === 'TimeoutError' ? 'The lyrics service took too long to answer.' : (error.message || 'Could not reach the lyrics service.') };
  }
});

/* ---------- IPC: song search + download (YouTube via yt-dlp + ffmpeg) ---------- */

function toolSourcePath(name) {
  const win = process.platform === 'win32';
  if (name === 'yt-dlp') {
    return path.join(__dirname, 'node_modules', 'youtube-dl-exec', 'bin', win ? 'yt-dlp.exe' : 'yt-dlp');
  }
  if (name === 'ffmpeg') {
    if (win) return path.join(__dirname, 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');
    try { return require('ffmpeg-static'); } catch { return ''; }
  }
  return '';
}

// Binaries live inside the app bundle. Copy them to a real folder once so Windows can run them.
async function ensureTool(name) {
  const dir = path.join(app.getPath('userData'), 'tools');
  await fs.mkdir(dir, { recursive: true });
  const dest = path.join(dir, process.platform === 'win32' ? `${name}.exe` : name);
  let ok = false;
  try {
    const stat = await fs.stat(dest);
    ok = stat.size > 100000;
  } catch { /* not copied yet */ }
  if (!ok) {
    const src = toolSourcePath(name);
    if (!src) throw new Error(`The ${name} tool is missing from this build.`);
    await fs.copyFile(src, dest);
    try { await fs.chmod(dest, 0o755); } catch { /* windows */ }
  }
  return dest;
}

function runProcess(exe, args, options) {
  const opts = options || {};
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    let settled = false;
    const child = spawn(exe, args, { windowsHide: true });
    const timer = opts.timeoutMs ? setTimeout(() => { try { child.kill(); } catch { /* ignore */ } }, opts.timeoutMs) : null;
    const feed = (chunk, isError) => {
      const text = chunk.toString();
      if (isError) stderr += text; else stdout += text;
      if (opts.onLine) {
        text.split(/\r?\n/).forEach((line) => { if (line.trim()) opts.onLine(line); });
      }
    };
    child.stdout.on('data', (chunk) => feed(chunk, false));
    child.stderr.on('data', (chunk) => feed(chunk, true));
    child.on('error', (error) => {
      if (timer) clearTimeout(timer);
      if (!settled) { settled = true; reject(error); }
    });
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (settled) return;
      settled = true;
      resolve({ code: code == null ? 1 : code, stdout, stderr });
    });
  });
}

function toolError(stderr, fallback) {
  const lines = String(stderr || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const err = lines.find((line) => /^ERROR:/i.test(line)) || lines[lines.length - 1];
  if (!err) return fallback;
  return err.replace(/^ERROR:\s*/i, '').slice(0, 180);
}

function safeBaseName(value) {
  const clean = String(value || 'song')
    .replace(/[\\/:*?"<>|%\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.]+|[\s.]+$/g, '');
  return clean.slice(0, 90) || 'song';
}

// Turn "Artist - Title [OFFICIAL VIDEO]" into artist "Artist" and title "Title" for the lyric lookup.
function refineDownloadInfo(info, item) {
  const clean = stripNoise(String(info.title || item.title || ''));
  const split = clean.split(/\s+[-–—]\s+/);
  if (split.length >= 2 && split[0].trim() && split.slice(1).join(' - ').trim()) {
    info.artist = split[0].trim();
    info.title = split.slice(1).join(' - ').trim();
  } else {
    if (clean) info.title = clean;
    if (!info.artist) info.artist = String(item.channel || '').trim();
  }
}

function cookiesPath() {
  return path.join(app.getPath('userData'), 'cookies.txt');
}

async function cookiesFile() {
  try {
    const stat = await fs.stat(cookiesPath());
    if (stat.size > 0) return cookiesPath();
  } catch { /* no cookie file */ }
  return '';
}

async function cookieArgs() {
  const file = await cookiesFile();
  return file ? ['--cookies', file] : [];
}

function looksLikeCookieFile(text) {
  if (!/youtube\.com/i.test(text)) return false;
  return text.split(/\r?\n/).some((line) => {
    const clean = line.trim();
    return clean && !clean.startsWith('#') && /youtube\.com/i.test(clean) && clean.split('\t').length >= 7;
  });
}

// YouTube hides its audio formats behind a JavaScript challenge. yt-dlp needs Node.js to solve it.
let nodeRuntime = null;
function findNodeRuntime() {
  const win = process.platform === 'win32';
  const name = win ? 'node.exe' : 'node';
  const candidates = [];
  if (win) {
    if (process.env.ProgramFiles) candidates.push(path.join(process.env.ProgramFiles, 'nodejs', name));
    if (process.env['ProgramFiles(x86)']) candidates.push(path.join(process.env['ProgramFiles(x86)'], 'nodejs', name));
    if (process.env.LOCALAPPDATA) candidates.push(path.join(process.env.LOCALAPPDATA, 'Programs', 'nodejs', name));
  }
  try {
    const res = spawnSync(win ? 'where' : 'which', ['node'], { encoding: 'utf8', windowsHide: true, timeout: 3000 });
    (res.stdout || '').split(/\r?\n/).forEach((line) => { if (line.trim()) candidates.push(line.trim()); });
  } catch { /* ignore */ }
  for (const file of candidates) {
    try { if (fsSync.statSync(file).isFile()) return file; } catch { /* try next */ }
  }
  return '';
}

function jsRuntimeArgs() {
  if (nodeRuntime === null) nodeRuntime = findNodeRuntime();
  return nodeRuntime ? ['--js-runtimes', `node:${nodeRuntime}`] : [];
}

async function searchSite(yt, source, query, limit, cookies) {
  const prefix = source === 'soundcloud' ? 'scsearch' : 'ytsearch';
  const res = await runProcess(yt, [
    '--ignore-config', '--dump-single-json', '--flat-playlist', '--no-warnings',
    ...cookies, ...jsRuntimeArgs(),
    '-I', `1:${limit}`, `${prefix}${limit}:${query}`
  ], { timeoutMs: 30000 });
  if (res.code !== 0) return [];
  let data = null;
  try { data = JSON.parse(res.stdout); } catch { return []; }
  const entries = Array.isArray(data && data.entries) ? data.entries : (Array.isArray(data) ? data : []);
  return entries
    .filter((entry) => entry && entry.id)
    .map((entry) => ({
      source,
      id: String(entry.id),
      url: source === 'soundcloud' ? String(entry.url || '') : `https://www.youtube.com/watch?v=${entry.id}`,
      title: entry.title || 'Untitled',
      channel: entry.channel || entry.uploader || '',
      duration: Number(entry.duration) || 0
    }))
    .filter((entry) => entry.source !== 'soundcloud' || /^https:\/\/(api\.)?soundcloud\.com\//.test(entry.url))
    // Drop short SoundCloud preview clips when full songs are listed.
    .filter((entry) => !(entry.source === 'soundcloud' && entry.duration > 0 && entry.duration < 45));
}

// SoundCloud results come first because YouTube can ask for a sign-in on some networks.
ipcMain.handle('song:search', async (_event, query) => {
  const q = String(query || '').trim();
  if (!q) return { ok: false, results: [], error: 'Type a song or artist name first.' };
  try {
    const yt = await ensureTool('yt-dlp');
    const cookies = await cookieArgs();
    const settled = await Promise.allSettled([
      searchSite(yt, 'soundcloud', q, 8, cookies),
      searchSite(yt, 'youtube', q, 6, cookies)
    ]);
    const soundcloud = settled[0].status === 'fulfilled' ? settled[0].value : [];
    const youtube = settled[1].status === 'fulfilled' ? settled[1].value : [];
    const results = [...soundcloud, ...youtube];
    return { ok: true, results, error: results.length ? '' : 'No songs found. Try other words.' };
  } catch (error) {
    return { ok: false, results: [], error: 'The search failed: ' + (error.message || 'unknown error') };
  }
});

ipcMain.handle('song:download', async (event, item) => {
  if (!item || !item.id) return { ok: false, error: 'No song selected.' };
  const sender = event.sender;
  const send = (payload) => { if (!sender.isDestroyed()) sender.send('song:progress', payload); };
  const songId = String(item.id);
  const source = item.source === 'soundcloud' ? 'soundcloud' : 'youtube';
  const mediaUrl = source === 'soundcloud'
    ? String(item.url || '')
    : `https://www.youtube.com/watch?v=${encodeURIComponent(songId)}`;
  if (source === 'soundcloud' && !/^https:\/\/(api\.)?soundcloud\.com\//.test(mediaUrl)) {
    return { ok: false, error: 'This SoundCloud result has no playable link.' };
  }
  try {
    const yt = await ensureTool('yt-dlp');
    const ff = await ensureTool('ffmpeg');
    const songsDir = path.join(app.getPath('userData'), 'songs');
    await fs.mkdir(songsDir, { recursive: true });
    const cookies = await cookieArgs();
    const hadCookies = cookies.length > 0;
    const base = safeBaseName(item.title || songId);
    const target = path.join(songsDir, `${base}.mp3`);

    let cached = false;
    try { cached = (await fs.stat(target)).size > 50000; } catch { /* not downloaded yet */ }
    let printedPath = '';

    if (!cached) {
      send({ id: songId, phase: 'download', percent: 0 });
      const res = await runProcess(yt, [
        '--ignore-config', '--no-playlist', '--no-warnings', '--newline', '--no-mtime',
        ...cookies, ...jsRuntimeArgs(),
        '-f', 'bestaudio/best',
        '-x', '--audio-format', 'mp3', '--audio-quality', '320K',
        '--embed-metadata', '--ffmpeg-location', ff,
        '-o', path.join(songsDir, `${base}.%(ext)s`),
        '--print', 'after_move:filepath',
        mediaUrl
      ], {
        timeoutMs: 15 * 60 * 1000,
        onLine: (line) => {
          const trimmed = line.trim();
          if (/\.mp3$/i.test(trimmed)) printedPath = trimmed;
          const percent = line.match(/\[download\]\s+([\d.]+)%/);
          if (percent) {
            send({ id: songId, phase: 'download', percent: Math.min(100, Math.round(parseFloat(percent[1]))) });
          } else if (/\[ExtractAudio\]|\[Mux\]|Destination:.*\.mp3/i.test(line)) {
            send({ id: songId, phase: 'convert', percent: 100 });
          }
        }
      });
      if (res.code !== 0) {
        const msg = toolError(res.stderr, 'The download failed.');
        if (/not a bot|cookies/i.test(msg)) {
          return {
            ok: false,
            error: hadCookies
              ? 'YouTube rejected the cookies. Export cookies.txt again from a signed-in browser.'
              : 'YouTube asks for a sign-in on this network. Add your cookies.txt with the COOKIES button, or pick a SoundCloud result.'
          };
        }
        if (/requested format is not available|only images are available|signature solving failed/i.test(msg)) {
          return { ok: false, error: 'YouTube needs Node.js to unlock its audio formats. Install Node.js from nodejs.org and try again.' };
        }
        return { ok: false, error: msg };
      }
    }

    let finalPath = target;
    try { await fs.access(finalPath); } catch { finalPath = printedPath || target; }
    await fs.access(finalPath);

    const info = await describeSong(finalPath);
    refineDownloadInfo(info, item);
    info.filename = path.basename(finalPath);
    delete info.path;
    try {
      const buffer = await fs.readFile(finalPath);
      info.data = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    } catch (error) {
      return { ok: false, error: 'The song was saved, but it could not be read.' };
    }
    send({ id: songId, phase: 'done', percent: 100 });
    return { ok: true, info, filename: info.filename, error: '' };
  } catch (error) {
    return { ok: false, error: error.message || 'The download failed.' };
  }
});

ipcMain.handle('song:cookies:status', async () => ({ active: Boolean(await cookiesFile()) }));

ipcMain.handle('song:cookies:pick', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose your cookies.txt file',
    properties: ['openFile'],
    filters: [
      { name: 'Cookie files', extensions: ['txt'] },
      { name: 'All files', extensions: ['*'] }
    ]
  });
  if (result.canceled || result.filePaths.length === 0) return { ok: false, canceled: true };
  try {
    const text = await fs.readFile(result.filePaths[0], 'utf8');
    if (!looksLikeCookieFile(text)) {
      return { ok: false, error: 'That file does not look like a YouTube cookies.txt file.' };
    }
    await fs.writeFile(cookiesPath(), text);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: 'Could not read that file.' };
  }
});

ipcMain.handle('song:cookies:clear', async () => {
  await fs.rm(cookiesPath(), { force: true });
  return { ok: true };
});

ipcMain.handle('window:toggleFullscreen', () => {
  if (!mainWindow) return false;
  mainWindow.setFullScreen(!mainWindow.isFullScreen());
  return mainWindow.isFullScreen();
});

ipcMain.handle('window:isFullscreen', () => Boolean(mainWindow && mainWindow.isFullScreen()));
