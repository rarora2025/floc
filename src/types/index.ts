export interface Document {
  id: string;
  name: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  path: string;
}

export interface Project {
  id: string;
  name: string;
  directoryHandle?: FileSystemDirectoryHandle;
  documents: Document[];
  createdAt: Date;
}

export interface Version {
  id: string;
  documentId: string;
  content: string;
  timestamp: Date;
  summary?: string;
}

export interface ExportMetadata {
  authorName: string;
  professorName: string;
  courseName: string;
  date: string;
  title: string;
  format: 'MLA' | 'Chicago';
}

export interface SaveStatus {
  status: 'idle' | 'saving' | 'saved' | 'error';
  lastSaved?: Date;
}
