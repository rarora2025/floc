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
  timestamp: Date;
  type: 'snapshot' | 'diff';

  // For snapshots: full content
  content?: string;

  // For diffs: forward diff patch (applying this to previous version reconstructs this version)
  forwardDiff?: string;

  // Reference to base version (for diffs, points to previous version; for snapshots, null)
  baseVersionId?: string;

  // Optional metadata
  summary?: string;
  changeCount?: number; // Number of changes in this version
}

export interface DiffChange {
  type: 'insert' | 'delete' | 'equal';
  text: string;
}

export interface VersionMetadata {
  id: string;
  documentId: string;
  timestamp: string;
  type: 'snapshot' | 'diff';
  content?: string;
  forwardDiff?: string;
  baseVersionId?: string;
  summary?: string;
  changeCount?: number;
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
