import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electron', {
  // File operations
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: (content: string, currentPath?: string) =>
    ipcRenderer.invoke('dialog:saveFile', content, currentPath),
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),
  writeFile: (filePath: string, content: string) =>
    ipcRenderer.invoke('file:write', filePath, content),

  // App paths
  getPath: (name: string) => ipcRenderer.invoke('app:getPath', name),
});
