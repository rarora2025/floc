import { contextBridge, ipcRenderer } from 'electron';

// Define the API interface
export interface ElectronAPI {
  // Project Management
  createProject: (name: string, location: string) => Promise<{ success: boolean; projectPath?: string; error?: string }>;
  openProject: (projectPath: string) => Promise<{ success: boolean; project?: any; error?: string }>;

  // Document Management
  createDocument: (projectPath: string, name: string) => Promise<{ success: boolean; documentId?: string; error?: string }>;
  deleteDocument: (projectPath: string, documentId: string) => Promise<{ success: boolean; error?: string }>;
  renameDocument: (projectPath: string, documentId: string, newName: string) => Promise<{ success: boolean; error?: string }>;
  loadDocument: (projectPath: string, documentId: string) => Promise<{ success: boolean; content?: string; error?: string }>;
  saveDocument: (projectPath: string, documentId: string, content: string) => Promise<{ success: boolean; error?: string }>;

  // File Import
  importFile: (projectPath: string, filePath: string) => Promise<{ success: boolean; documentId?: string; error?: string }>;

  // File Dialogs
  showOpenDialog: (options: any) => Promise<{ canceled: boolean; filePaths: string[] }>;
  showSaveDialog: (options: any) => Promise<{ canceled: boolean; filePath?: string }>;
}

// Expose protected methods to renderer process
const electronAPI: ElectronAPI = {
  // Project Management
  createProject: (name: string, location: string) =>
    ipcRenderer.invoke('project:create', name, location),
  openProject: (projectPath: string) =>
    ipcRenderer.invoke('project:open', projectPath),

  // Document Management
  createDocument: (projectPath: string, name: string) =>
    ipcRenderer.invoke('document:create', projectPath, name),
  deleteDocument: (projectPath: string, documentId: string) =>
    ipcRenderer.invoke('document:delete', projectPath, documentId),
  renameDocument: (projectPath: string, documentId: string, newName: string) =>
    ipcRenderer.invoke('document:rename', projectPath, documentId, newName),
  loadDocument: (projectPath: string, documentId: string) =>
    ipcRenderer.invoke('document:load', projectPath, documentId),
  saveDocument: (projectPath: string, documentId: string, content: string) =>
    ipcRenderer.invoke('document:save', projectPath, documentId, content),

  // File Import
  importFile: (projectPath: string, filePath: string) =>
    ipcRenderer.invoke('file:import', projectPath, filePath),

  // File Dialogs
  showOpenDialog: (options: any) =>
    ipcRenderer.invoke('dialog:openFile', options),
  showSaveDialog: (options: any) =>
    ipcRenderer.invoke('dialog:saveFile', options),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
