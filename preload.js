const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pet', {
  send: (type) => ipcRenderer.send('pet', type),
  on: (f) => ipcRenderer.on('state', (_e, s) => f(s)),
});
