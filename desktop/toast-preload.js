const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nebulaToast', {
  data() {
    return ipcRenderer.invoke('toast-data');
  },
  open() {
    ipcRenderer.send('toast-open');
  },
  dismiss() {
    ipcRenderer.send('toast-dismiss');
  },
});
