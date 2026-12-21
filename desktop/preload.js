const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('paker', {
  onFiles: (cb) => { ipcRenderer.on('files', (e, list) => cb(list)); ipcRenderer.send('ready'); },
});
