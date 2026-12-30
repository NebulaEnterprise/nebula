const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nebulaDesktop', {
  retry() {
    ipcRenderer.send('retry');
  },
  reloadSite() {
    ipcRenderer.send('reload-site');
  },
  attention() {
    ipcRenderer.send('taskbar-attention');
  },
  openImage(payload) {
    return ipcRenderer.invoke('open-image', payload);
  },
  pictureLinks: true,
  overlayTitle: true,
  platform: process.platform,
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
  onWake(fn) {
    const listener = (_event, reason) => fn(String(reason || 'show'));
    ipcRenderer.on('desktop-wake', listener);
    return () => ipcRenderer.removeListener('desktop-wake', listener);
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
  storageStatus() {
    return ipcRenderer.invoke('storage-status');
  },
  storageCreate(password) {
    return ipcRenderer.invoke('storage-create', password);
  },
  storageUnlock(password) {
    return ipcRenderer.invoke('storage-unlock', password);
  },
  storageLock() {
    return ipcRenderer.invoke('storage-lock');
  },
  storageList() {
    return ipcRenderer.invoke('storage-list');
  },
  storageSave(payload) {
    return ipcRenderer.invoke('storage-save', payload || {});
  },
  storageRead(id) {
    return ipcRenderer.invoke('storage-read', id);
  },
  storageRename(id, title) {
    return ipcRenderer.invoke('storage-rename', id, title);
  },
  storageDelete(id) {
    return ipcRenderer.invoke('storage-delete', id);
  },
  storageStop() {
    return ipcRenderer.invoke('storage-stop');
  },
  storageUpload() {
    return ipcRenderer.invoke('storage-upload');
  },
});

try {
  const beat = () => { ipcRenderer.send('renderer-pulse'); };
  beat();
  setInterval(beat, 2000);
} catch (_) {}
