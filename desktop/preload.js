const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('paker', {
  onFiles: (cb) => { ipcRenderer.on('files', (e, list) => cb(list)); ipcRenderer.send('ready'); },
  read: (id) => ipcRenderer.invoke('read', id),
  recent: () => ipcRenderer.invoke('recent'),
  library: (pick) => ipcRenderer.invoke('library', !!pick),
  /* ścieżki plików wybranych przez użytkownika: do „ostatnio otwieranych” i znalezienia drugiego pliku z pary */
  secret: (v) => ipcRenderer.invoke('secret', v),
  net: (url) => ipcRenderer.invoke('net', url),
  gdrive: (what, ...a) => ipcRenderer.invoke('gdrive', what, ...a),
  winkey: process.platform === 'win32' ? () => ipcRenderer.invoke('winkey') : null,
  opened: (list) => ipcRenderer.invoke('opened', Array.from(list, (f) => (webUtils ? webUtils.getPathForFile(f) : f.path))),
});
contextBridge.exposeInMainWorld('pakerFolder', (a) => ipcRenderer.invoke('paker-folder', a));
