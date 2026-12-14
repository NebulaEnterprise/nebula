const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nebulaDesktop', {
  retry() {
    ipcRenderer.send('retry');
  },
  openImage(payload) {
    return ipcRenderer.invoke('open-image', payload);
  },
  pictureLinks: true,
  overlayTitle: true,
  platform: process.platform,
  openMini(payload) {
    return ipcRenderer.invoke('open-mini', payload && typeof payload === 'object' ? payload : {});
  },
  minimize() { ipcRenderer.send('win-min'); },
  toggleMax() { ipcRenderer.send('win-max'); },
  close() { ipcRenderer.send('win-close'); },
  onState(fn) { ipcRenderer.on('win-state', (_event, maximized) => fn(!!maximized)); },
  onFull(fn) { ipcRenderer.on('win-full', (_event, full) => fn(!!full)); },
  onSources(fn) {
    ipcRenderer.on('sources', (_event, rows) => fn(rows));
  },
  choose(id) {
    ipcRenderer.send('source-chosen', id);
  },
  cancel() {
    ipcRenderer.send('source-cancel');
  },
  version() {
    return ipcRenderer.invoke('desktop-version');
  },
  settings() {
    return ipcRenderer.invoke('desktop-settings');
  },
  setSetting(key, value) {
    return ipcRenderer.invoke('desktop-setting', { key, value });
  },
  onPlaying(fn) {
    const listener = (_event, name) => fn(String(name || ''));
    ipcRenderer.on('playing', listener);
    return () => ipcRenderer.removeListener('playing', listener);
  },
  currentPlaying() {
    return ipcRenderer.invoke('desktop-playing');
  },
  slideNotice(payload) {
    return ipcRenderer.invoke('slide-notice', payload || {});
  },
  onToastGo(fn) {
    const listener = (_event, go) => fn(go && typeof go === 'object' ? go : null);
    ipcRenderer.on('toast-go', listener);
    return () => ipcRenderer.removeListener('toast-go', listener);
  },
  overlayState(payload) {
    ipcRenderer.send('overlay-state', payload && typeof payload === 'object' ? payload : {});
  },
  onOverlayAction(fn) {
    const listener = (_event, name) => fn(String(name || ''));
    ipcRenderer.on('overlay-action', listener);
    return () => ipcRenderer.removeListener('overlay-action', listener);
  },
  onOverlaySend(fn) {
    const listener = (_event, text) => fn(String(text || ''));
    ipcRenderer.on('overlay-send', listener);
    return () => ipcRenderer.removeListener('overlay-send', listener);
  },
  previewOverlay() {
    return ipcRenderer.invoke('overlay-preview');
  },
});
