import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { FileSystemService } from './services/fileSystem.js';
import { FileImportService } from './services/fileImport.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers

// Project Management
ipcMain.handle('project:create', async (_event, name: string, location: string) => {
  return await FileSystemService.createProject(name, location);
});

ipcMain.handle('project:open', async (_event, projectPath: string) => {
  return await FileSystemService.loadProject(projectPath);
});

// Document Management
ipcMain.handle('document:create', async (_event, projectPath: string, name: string) => {
  return await FileSystemService.createDocument(projectPath, name);
});

ipcMain.handle('document:delete', async (_event, projectPath: string, documentId: string) => {
  return await FileSystemService.deleteDocument(projectPath, documentId);
});

ipcMain.handle('document:rename', async (_event, projectPath: string, documentId: string, newName: string) => {
  return await FileSystemService.renameDocument(projectPath, documentId, newName);
});

ipcMain.handle('document:load', async (_event, projectPath: string, documentId: string) => {
  return await FileSystemService.loadDocument(projectPath, documentId);
});

ipcMain.handle('document:save', async (_event, projectPath: string, documentId: string, content: string) => {
  return await FileSystemService.saveDocument(projectPath, documentId, content);
});

// File Import
ipcMain.handle('file:import', async (_event, projectPath: string, filePath: string) => {
  return await FileImportService.importFile(projectPath, filePath);
});

// File Dialogs
ipcMain.handle('dialog:openFile', async (_event, options: any) => {
  if (!mainWindow) {
    return { canceled: true, filePaths: [] };
  }
  return await dialog.showOpenDialog(mainWindow, options);
});

ipcMain.handle('dialog:saveFile', async (_event, options: any) => {
  if (!mainWindow) {
    return { canceled: true };
  }
  return await dialog.showSaveDialog(mainWindow, options);
});
