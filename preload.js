const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('plumeDesktop', {
  exportPdf: (name) => ipcRenderer.invoke('export-pdf', name),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  onUpdateProgress: (cb) => ipcRenderer.on('update-progress', (e, p) => cb(p))
});
