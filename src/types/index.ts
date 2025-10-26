// Core data models

export interface Project {
  id: string;
  name: string;
  path: string;
  createdAt: string;
  updatedAt: string;
  documents: Document[];
}

export interface Document {
  id: string;
  name: string;
  path: string;
  createdAt: string;
  updatedAt: string;
  content?: string;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  documents: DocumentMetadata[];
}

export interface DocumentMetadata {
  id: string;
  name: string;
  filename: string;
  createdAt: string;
  updatedAt: string;
}

export interface VersionHistoryEntry {
  id: string;
  documentId: string;
  timestamp: string;
  commit: string;
  message: string;
  author: string;
}

export interface ExportSettings {
  format: 'mla' | 'chicago';
  authorName: string;
  instructorName: string;
  courseName: string;
  date: string;
  title: string;
}

// Electron API type definition
export interface ElectronAPI {
  createProject: (name: string, location: string) => Promise<{ success: boolean; projectPath?: string; error?: string }>;
  openProject: (projectPath: string) => Promise<{ success: boolean; project?: ProjectMetadata; error?: string }>;
  createDocument: (projectPath: string, name: string) => Promise<{ success: boolean; documentId?: string; error?: string }>;
  deleteDocument: (projectPath: string, documentId: string) => Promise<{ success: boolean; error?: string }>;
  renameDocument: (projectPath: string, documentId: string, newName: string) => Promise<{ success: boolean; error?: string }>;
  loadDocument: (projectPath: string, documentId: string) => Promise<{ success: boolean; content?: string; error?: string }>;
  saveDocument: (projectPath: string, documentId: string, content: string) => Promise<{ success: boolean; error?: string }>;
  importFile: (projectPath: string, filePath: string) => Promise<{ success: boolean; documentId?: string; error?: string }>;
  showOpenDialog: (options: any) => Promise<{ canceled: boolean; filePaths: string[] }>;
  showSaveDialog: (options: any) => Promise<{ canceled: boolean; filePath?: string }>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
