const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('papercut', {
  pickSong: () => ipcRenderer.invoke('song:pick'),
  describePath: (filePath) => ipcRenderer.invoke('file:describe', filePath),
  pathForFile: (file) => {
    try { return webUtils.getPathForFile(file); } catch { return ''; }
  },
  lookupLyrics: (query) => ipcRenderer.invoke('lyrics:lookup', query),
  searchSongs: (query) => ipcRenderer.invoke('song:search', query),
  downloadSong: (item) => ipcRenderer.invoke('song:download', item),
  cookiesStatus: () => ipcRenderer.invoke('song:cookies:status'),
  pickCookies: () => ipcRenderer.invoke('song:cookies:pick'),
  clearCookies: () => ipcRenderer.invoke('song:cookies:clear'),
  onSongProgress: (callback) => {
    const listener = (_event, payload) => callback(payload || {});
    ipcRenderer.on('song:progress', listener);
    return () => ipcRenderer.removeListener('song:progress', listener);
  },
  toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
  onFullscreenChange: (callback) => {
    const listener = (_event, value) => callback(Boolean(value));
    ipcRenderer.on('window:fullscreen', listener);
    return () => ipcRenderer.removeListener('window:fullscreen', listener);
  }
});
