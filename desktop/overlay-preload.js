const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nebulaOverlay', {
  onData(fn) {
    ipcRenderer.on('overlay-data', (_event, data) => fn(data && typeof data === 'object' ? data : {}));
  },
  action(name) {
    ipcRenderer.send('overlay-action', String(name || ''));
  },
  send(text) {
    ipcRenderer.send('overlay-send', String(text || ''));
  },
  hit(on) {
    ipcRenderer.send('overlay-hit', !!on);
  },
});
