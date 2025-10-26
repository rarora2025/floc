# Implementation Steps: Text Editor Web App

This document provides a detailed step-by-step guide for implementing the text editor web application described in requirements.md.

## Phase 0: Project Setup & Dependencies

### 1. Initialize React Project
```bash
npm create vite@latest floc -- --template react-ts
cd floc
npm install
```

### 2. Install Core Dependencies
```bash
# Editor
npm install @codemirror/state @codemirror/view @codemirror/commands @codemirror/language @codemirror/theme-one-dark

# File Processing
npm install mammoth pdf-parse

# PDF Generation
npm install jspdf

# State Management
npm install zustand

# Utilities
npm install date-fns
```

### 3. Install Dev Dependencies
```bash
npm install -D @types/mammoth @types/pdf-parse
```

### 4. Project Structure Setup
Create the following directory structure:
```
src/
├── components/
│   ├── DocumentList.tsx
│   ├── Editor.tsx
│   ├── StatusBar.tsx
│   ├── ExportModal.tsx
│   └── VersionHistory.tsx
├── services/
│   ├── fileSystem.ts
│   ├── documentService.ts
│   ├── versionService.ts
│   └── exportService.ts
├── store/
│   └── useStore.ts
├── types/
│   └── index.ts
├── utils/
│   ├── fileConverters.ts
│   └── formatters.ts
└── App.tsx
```

---

## Phase 1: Type Definitions & Store

### 1. Define TypeScript Types (src/types/index.ts)
```typescript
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
```

### 2. Create Zustand Store (src/store/useStore.ts)
```typescript
import { create } from 'zustand';
import { Document, Project, Version, SaveStatus } from '../types';

interface AppState {
  // Project State
  currentProject: Project | null;
  setCurrentProject: (project: Project | null) => void;

  // Document State
  currentDocument: Document | null;
  setCurrentDocument: (doc: Document | null) => void;
  documents: Document[];
  addDocument: (doc: Document) => void;
  updateDocument: (id: string, content: string) => void;
  deleteDocument: (id: string) => void;

  // Save Status
  saveStatus: SaveStatus;
  setSaveStatus: (status: SaveStatus) => void;

  // Versions
  versions: Version[];
  addVersion: (version: Version) => void;
}

export const useStore = create<AppState>((set) => ({
  currentProject: null,
  setCurrentProject: (project) => set({ currentProject: project }),

  currentDocument: null,
  setCurrentDocument: (doc) => set({ currentDocument: doc }),

  documents: [],
  addDocument: (doc) => set((state) => ({
    documents: [...state.documents, doc]
  })),
  updateDocument: (id, content) => set((state) => ({
    documents: state.documents.map(doc =>
      doc.id === id ? { ...doc, content, updatedAt: new Date() } : doc
    ),
    currentDocument: state.currentDocument?.id === id
      ? { ...state.currentDocument, content, updatedAt: new Date() }
      : state.currentDocument
  })),
  deleteDocument: (id) => set((state) => ({
    documents: state.documents.filter(doc => doc.id !== id)
  })),

  saveStatus: { status: 'idle' },
  setSaveStatus: (status) => set({ saveStatus: status }),

  versions: [],
  addVersion: (version) => set((state) => ({
    versions: [...state.versions, version]
  })),
}));
```

---

## Phase 2: File System Service

### 1. Implement File System Access (src/services/fileSystem.ts)
```typescript
export class FileSystemService {
  /**
   * Request access to Downloads directory or let user choose location
   */
  static async requestProjectDirectory(projectName: string): Promise<FileSystemDirectoryHandle> {
    // Request directory picker from user
    const dirHandle = await window.showDirectoryPicker({
      mode: 'readwrite',
      startIn: 'downloads'
    });

    return dirHandle;
  }

  /**
   * Create project directory structure
   */
  static async initializeProjectStructure(
    rootHandle: FileSystemDirectoryHandle,
    projectName: string
  ): Promise<FileSystemDirectoryHandle> {
    // Create project_[name] directory
    const projectDir = await rootHandle.getDirectoryHandle(
      `project_${projectName}`,
      { create: true }
    );

    // Create subdirectories
    await projectDir.getDirectoryHandle('documents', { create: true });
    await projectDir.getDirectoryHandle('versions', { create: true });

    // Create metadata.json
    const metadataFile = await projectDir.getFileHandle('metadata.json', { create: true });
    const writable = await metadataFile.createWritable();
    await writable.write(JSON.stringify({
      name: projectName,
      createdAt: new Date().toISOString(),
      documents: []
    }, null, 2));
    await writable.close();

    return projectDir;
  }

  /**
   * Save document to file system
   */
  static async saveDocument(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string,
    content: string
  ): Promise<void> {
    const docsDir = await projectHandle.getDirectoryHandle('documents');
    const fileHandle = await docsDir.getFileHandle(documentName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  /**
   * Load document from file system
   */
  static async loadDocument(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string
  ): Promise<string> {
    const docsDir = await projectHandle.getDirectoryHandle('documents');
    const fileHandle = await docsDir.getFileHandle(documentName);
    const file = await fileHandle.getFile();
    return await file.text();
  }

  /**
   * List all documents in project
   */
  static async listDocuments(
    projectHandle: FileSystemDirectoryHandle
  ): Promise<string[]> {
    const docsDir = await projectHandle.getDirectoryHandle('documents');
    const documents: string[] = [];

    for await (const entry of docsDir.values()) {
      if (entry.kind === 'file') {
        documents.push(entry.name);
      }
    }

    return documents;
  }

  /**
   * Save version snapshot
   */
  static async saveVersion(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string,
    content: string,
    versionNumber: number
  ): Promise<void> {
    const versionsDir = await projectHandle.getDirectoryHandle('versions');
    const fileName = `${documentName.replace('.txt', '')}_v${versionNumber}.txt`;
    const fileHandle = await versionsDir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }
}
```

---

## Phase 3: File Upload & Conversion

### 1. Create File Converters (src/utils/fileConverters.ts)
```typescript
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

export class FileConverter {
  /**
   * Convert .docx to plain text
   */
  static async docxToText(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }

  /**
   * Convert PDF to plain text
   */
  static async pdfToText(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ');
      fullText += pageText + '\n\n';
    }

    return fullText;
  }

  /**
   * Convert uploaded file based on type
   */
  static async convertToText(file: File): Promise<string> {
    const extension = file.name.split('.').pop()?.toLowerCase();

    switch (extension) {
      case 'docx':
        return await this.docxToText(file);
      case 'pdf':
        return await this.pdfToText(file);
      case 'txt':
        return await file.text();
      default:
        throw new Error(`Unsupported file type: ${extension}`);
    }
  }
}
```

### 2. Create Document Service (src/services/documentService.ts)
```typescript
import { Document } from '../types';
import { FileConverter } from '../utils/fileConverters';
import { FileSystemService } from './fileSystem';

export class DocumentService {
  /**
   * Import file and convert to document
   */
  static async importFile(
    file: File,
    projectHandle: FileSystemDirectoryHandle
  ): Promise<Document> {
    // Convert to text
    const content = await FileConverter.convertToText(file);

    // Generate document name
    const baseName = file.name.replace(/\.(docx|pdf)$/, '');
    const documentName = `${baseName}.txt`;

    // Save to file system
    await FileSystemService.saveDocument(projectHandle, documentName, content);

    // Create document object
    const doc: Document = {
      id: crypto.randomUUID(),
      name: documentName,
      content,
      createdAt: new Date(),
      updatedAt: new Date(),
      path: `documents/${documentName}`
    };

    return doc;
  }

  /**
   * Create new blank document
   */
  static async createNewDocument(
    projectHandle: FileSystemDirectoryHandle,
    name: string
  ): Promise<Document> {
    const documentName = name.endsWith('.txt') ? name : `${name}.txt`;
    const content = '';

    // Save to file system
    await FileSystemService.saveDocument(projectHandle, documentName, content);

    const doc: Document = {
      id: crypto.randomUUID(),
      name: documentName,
      content,
      createdAt: new Date(),
      updatedAt: new Date(),
      path: `documents/${documentName}`
    };

    return doc;
  }
}
```

---

## Phase 4: Editor Component with CodeMirror

### 1. Create Editor Component (src/components/Editor.tsx)
```typescript
import React, { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from '@codemirror/basic-setup';
import { EditorState } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { defaultKeymap } from '@codemirror/commands';
import { useStore } from '../store/useStore';

export const Editor: React.FC = () => {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const currentDocument = useStore(state => state.currentDocument);
  const updateDocument = useStore(state => state.updateDocument);
  const setSaveStatus = useStore(state => state.setSaveStatus);

  useEffect(() => {
    if (!editorRef.current || !currentDocument) return;

    // Create editor state
    const state = EditorState.create({
      doc: currentDocument.content,
      extensions: [
        basicSetup,
        keymap.of(defaultKeymap),
        EditorView.lineNumbers(),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const newContent = update.state.doc.toString();
            updateDocument(currentDocument.id, newContent);
            setSaveStatus({ status: 'saving' });
          }
        })
      ]
    });

    // Create editor view
    const view = new EditorView({
      state,
      parent: editorRef.current
    });

    viewRef.current = view;

    return () => {
      view.destroy();
    };
  }, [currentDocument?.id]);

  return (
    <div className="editor-container">
      <div ref={editorRef} />
    </div>
  );
};
```

### 2. Add Page Break Visualization
Add custom extension to CodeMirror for page breaks:
```typescript
import { Decoration, DecorationSet, EditorView } from '@codemirror/view';
import { ViewPlugin, ViewUpdate } from '@codemirror/view';

// Detect page break markers (e.g., "---pagebreak---")
const pageBreakPlugin = ViewPlugin.fromClass(class {
  decorations: DecorationSet;

  constructor(view: EditorView) {
    this.decorations = this.buildDecorations(view);
  }

  update(update: ViewUpdate) {
    if (update.docChanged || update.viewportChanged) {
      this.decorations = this.buildDecorations(update.view);
    }
  }

  buildDecorations(view: EditorView) {
    const builder = new RangeSetBuilder<Decoration>();

    for (let { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      const regex = /---pagebreak---/g;
      let match;

      while (match = regex.exec(text)) {
        const pos = from + match.index;
        builder.add(
          pos,
          pos + match[0].length,
          Decoration.line({ class: 'page-break-line' })
        );
      }
    }

    return builder.finish();
  }
}, {
  decorations: v => v.decorations
});
```

---

## Phase 5: Auto-Save Functionality

### 1. Create Auto-Save Hook (src/hooks/useAutoSave.ts)
```typescript
import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { FileSystemService } from '../services/fileSystem';

export const useAutoSave = (debounceMs: number = 1000) => {
  const currentDocument = useStore(state => state.currentDocument);
  const currentProject = useStore(state => state.currentProject);
  const setSaveStatus = useStore(state => state.setSaveStatus);
  const addVersion = useStore(state => state.addVersion);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedContentRef = useRef<string>('');

  useEffect(() => {
    if (!currentDocument || !currentProject?.directoryHandle) return;

    // Skip if content hasn't changed
    if (currentDocument.content === lastSavedContentRef.current) return;

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set saving status
    setSaveStatus({ status: 'saving' });

    // Debounced save
    timeoutRef.current = setTimeout(async () => {
      try {
        // Save to file system
        await FileSystemService.saveDocument(
          currentProject.directoryHandle!,
          currentDocument.name,
          currentDocument.content
        );

        // Create version snapshot
        const versionNumber = Date.now();
        await FileSystemService.saveVersion(
          currentProject.directoryHandle!,
          currentDocument.name,
          currentDocument.content,
          versionNumber
        );

        // Add version to store
        addVersion({
          id: crypto.randomUUID(),
          documentId: currentDocument.id,
          content: currentDocument.content,
          timestamp: new Date()
        });

        // Update save status
        setSaveStatus({
          status: 'saved',
          lastSaved: new Date()
        });

        lastSavedContentRef.current = currentDocument.content;
      } catch (error) {
        console.error('Auto-save failed:', error);
        setSaveStatus({ status: 'error' });
      }
    }, debounceMs);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [currentDocument?.content]);
};
```

### 2. Create Status Bar Component (src/components/StatusBar.tsx)
```typescript
import React from 'react';
import { useStore } from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';

export const StatusBar: React.FC = () => {
  const saveStatus = useStore(state => state.saveStatus);

  const getStatusText = () => {
    switch (saveStatus.status) {
      case 'saving':
        return 'Saving...';
      case 'saved':
        return saveStatus.lastSaved
          ? `Saved ${formatDistanceToNow(saveStatus.lastSaved, { addSuffix: true })}`
          : 'Saved';
      case 'error':
        return 'Error saving';
      default:
        return '';
    }
  };

  return (
    <div className="status-bar">
      <span className={`status-text status-${saveStatus.status}`}>
        {getStatusText()}
      </span>
    </div>
  );
};
```

---

## Phase 6: Document List Sidebar

### 1. Create Document List Component (src/components/DocumentList.tsx)
```typescript
import React from 'react';
import { useStore } from '../store/useStore';
import { DocumentService } from '../services/documentService';

export const DocumentList: React.FC = () => {
  const documents = useStore(state => state.documents);
  const currentDocument = useStore(state => state.currentDocument);
  const setCurrentDocument = useStore(state => state.setCurrentDocument);
  const addDocument = useStore(state => state.addDocument);
  const currentProject = useStore(state => state.currentProject);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || !currentProject?.directoryHandle) return;

    for (const file of Array.from(files)) {
      try {
        const doc = await DocumentService.importFile(file, currentProject.directoryHandle);
        addDocument(doc);
      } catch (error) {
        console.error('Failed to import file:', error);
        alert(`Failed to import ${file.name}`);
      }
    }
  };

  const handleNewDocument = async () => {
    if (!currentProject?.directoryHandle) return;

    const name = prompt('Enter document name:');
    if (!name) return;

    try {
      const doc = await DocumentService.createNewDocument(
        currentProject.directoryHandle,
        name
      );
      addDocument(doc);
      setCurrentDocument(doc);
    } catch (error) {
      console.error('Failed to create document:', error);
      alert('Failed to create document');
    }
  };

  return (
    <div className="document-list">
      <div className="document-list-header">
        <h2>Documents</h2>
        <div className="document-actions">
          <button onClick={handleNewDocument}>New</button>
          <label htmlFor="file-upload" className="upload-button">
            Upload
          </label>
          <input
            id="file-upload"
            type="file"
            accept=".txt,.docx,.pdf"
            multiple
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </div>
      </div>

      <ul className="document-items">
        {documents.map(doc => (
          <li
            key={doc.id}
            className={currentDocument?.id === doc.id ? 'active' : ''}
            onClick={() => setCurrentDocument(doc)}
          >
            {doc.name}
          </li>
        ))}
      </ul>
    </div>
  );
};
```

---

## Phase 7: Export to PDF (MLA/Chicago)

### 1. Create Export Service (src/services/exportService.ts)
```typescript
import jsPDF from 'jspdf';
import { ExportMetadata } from '../types';

export class ExportService {
  /**
   * Export document in MLA format
   */
  static exportMLA(content: string, metadata: ExportMetadata): void {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'in',
      format: 'letter'
    });

    // Set font
    doc.setFont('times', 'normal');
    doc.setFontSize(12);

    const margin = 1;
    const pageWidth = 8.5;
    const pageHeight = 11;
    const textWidth = pageWidth - (margin * 2);
    let y = margin;

    // MLA Header (top left)
    doc.text(metadata.authorName, margin, y);
    y += 0.5; // Double spacing
    doc.text(metadata.professorName, margin, y);
    y += 0.5;
    doc.text(metadata.courseName, margin, y);
    y += 0.5;
    doc.text(metadata.date, margin, y);
    y += 0.5;

    // Title (centered)
    doc.text(metadata.title, pageWidth / 2, y, { align: 'center' });
    y += 0.5;

    // Body text (double-spaced)
    const lines = doc.splitTextToSize(content, textWidth);
    lines.forEach((line: string) => {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 0.25; // Double spacing (12pt font * 2 = 24pt = 0.25in approximately)
    });

    // Add page numbers with last name (top right)
    const pageCount = doc.getNumberOfPages();
    const lastName = metadata.authorName.split(' ').pop() || '';

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.text(`${lastName} ${i}`, pageWidth - margin, 0.5, { align: 'right' });
    }

    // Save
    doc.save(`${metadata.title}_MLA.pdf`);
  }

  /**
   * Export document in Chicago format
   */
  static exportChicago(content: string, metadata: ExportMetadata): void {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'in',
      format: 'letter'
    });

    doc.setFont('times', 'normal');
    doc.setFontSize(12);

    const margin = 1;
    const pageWidth = 8.5;
    const pageHeight = 11;
    const textWidth = pageWidth - (margin * 2);

    // Title Page
    let y = pageHeight / 3;
    doc.setFontSize(14);
    doc.text(metadata.title, pageWidth / 2, y, { align: 'center' });
    y += 1;

    doc.setFontSize(12);
    doc.text(`By ${metadata.authorName}`, pageWidth / 2, y, { align: 'center' });
    y += 1;

    doc.text(metadata.courseName, pageWidth / 2, y, { align: 'center' });
    y += 0.5;
    doc.text(metadata.professorName, pageWidth / 2, y, { align: 'center' });
    y += 0.5;
    doc.text(metadata.date, pageWidth / 2, y, { align: 'center' });

    // Add new page for content
    doc.addPage();
    y = margin;

    // Body text (double-spaced)
    const lines = doc.splitTextToSize(content, textWidth);
    lines.forEach((line: string) => {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 0.25; // Double spacing
    });

    // Add page numbers (centered at bottom, starting from page 2)
    const pageCount = doc.getNumberOfPages();
    for (let i = 2; i <= pageCount; i++) {
      doc.setPage(i);
      doc.text(`${i - 1}`, pageWidth / 2, pageHeight - 0.5, { align: 'center' });
    }

    // Save
    doc.save(`${metadata.title}_Chicago.pdf`);
  }

  /**
   * Export based on selected format
   */
  static export(content: string, metadata: ExportMetadata): void {
    if (metadata.format === 'MLA') {
      this.exportMLA(content, metadata);
    } else {
      this.exportChicago(content, metadata);
    }
  }
}
```

### 2. Create Export Modal Component (src/components/ExportModal.tsx)
```typescript
import React, { useState } from 'react';
import { ExportMetadata } from '../types';
import { ExportService } from '../services/exportService';
import { useStore } from '../store/useStore';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const currentDocument = useStore(state => state.currentDocument);

  const [metadata, setMetadata] = useState<ExportMetadata>({
    authorName: '',
    professorName: '',
    courseName: '',
    date: new Date().toLocaleDateString('en-US'),
    title: '',
    format: 'MLA'
  });

  const handleExport = () => {
    if (!currentDocument) return;

    // Validate required fields
    if (!metadata.authorName || !metadata.title) {
      alert('Please fill in all required fields');
      return;
    }

    // Export
    ExportService.export(currentDocument.content, metadata);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>Export Document</h2>

        <div className="form-group">
          <label>Format</label>
          <select
            value={metadata.format}
            onChange={e => setMetadata({
              ...metadata,
              format: e.target.value as 'MLA' | 'Chicago'
            })}
          >
            <option value="MLA">MLA</option>
            <option value="Chicago">Chicago</option>
          </select>
        </div>

        <div className="form-group">
          <label>Title *</label>
          <input
            type="text"
            value={metadata.title}
            onChange={e => setMetadata({ ...metadata, title: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Author Name *</label>
          <input
            type="text"
            value={metadata.authorName}
            onChange={e => setMetadata({ ...metadata, authorName: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Professor/Instructor Name</label>
          <input
            type="text"
            value={metadata.professorName}
            onChange={e => setMetadata({ ...metadata, professorName: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Course Name/Number</label>
          <input
            type="text"
            value={metadata.courseName}
            onChange={e => setMetadata({ ...metadata, courseName: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Date</label>
          <input
            type="text"
            value={metadata.date}
            onChange={e => setMetadata({ ...metadata, date: e.target.value })}
          />
        </div>

        <div className="modal-actions">
          <button onClick={onClose}>Cancel</button>
          <button onClick={handleExport} className="primary">Export PDF</button>
        </div>
      </div>
    </div>
  );
};
```

---

## Phase 8: Main App Integration

### 1. Create Main App Component (src/App.tsx)
```typescript
import React, { useState, useEffect } from 'react';
import { DocumentList } from './components/DocumentList';
import { Editor } from './components/Editor';
import { StatusBar } from './components/StatusBar';
import { ExportModal } from './components/ExportModal';
import { useStore } from './store/useStore';
import { useAutoSave } from './hooks/useAutoSave';
import { FileSystemService } from './services/fileSystem';
import './App.css';

function App() {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const currentProject = useStore(state => state.currentProject);
  const setCurrentProject = useStore(state => state.setCurrentProject);

  // Initialize auto-save
  useAutoSave(1000);

  const handleOpenProject = async () => {
    try {
      // Request directory access
      const projectName = prompt('Enter project name:');
      if (!projectName) return;

      const rootHandle = await window.showDirectoryPicker({
        mode: 'readwrite',
        startIn: 'downloads'
      });

      // Initialize project structure
      const projectHandle = await FileSystemService.initializeProjectStructure(
        rootHandle,
        projectName
      );

      // Set current project
      setCurrentProject({
        id: crypto.randomUUID(),
        name: projectName,
        directoryHandle: projectHandle,
        documents: [],
        createdAt: new Date()
      });

      // Load existing documents
      const documentNames = await FileSystemService.listDocuments(projectHandle);
      // TODO: Load documents into store

    } catch (error) {
      console.error('Failed to open project:', error);
      alert('Failed to open project. Please grant file system access.');
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Floc Editor</h1>
        <div className="header-actions">
          {!currentProject && (
            <button onClick={handleOpenProject}>Open/Create Project</button>
          )}
          {currentProject && (
            <>
              <span className="project-name">{currentProject.name}</span>
              <button onClick={() => setIsExportModalOpen(true)}>Export</button>
            </>
          )}
        </div>
      </header>

      {currentProject ? (
        <div className="app-content">
          <aside className="sidebar">
            <DocumentList />
          </aside>

          <main className="main-content">
            <StatusBar />
            <Editor />
          </main>
        </div>
      ) : (
        <div className="welcome-screen">
          <h2>Welcome to Floc Editor</h2>
          <p>Open or create a project to get started</p>
          <button onClick={handleOpenProject}>Open/Create Project</button>
        </div>
      )}

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
}

export default App;
```

---

## Phase 9: Styling

### 1. Create Main Styles (src/App.css)
```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
  color: #333;
}

.app {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: #2c3e50;
  color: white;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.app-header h1 {
  font-size: 1.5rem;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.project-name {
  font-size: 0.9rem;
  opacity: 0.8;
}

.app-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.sidebar {
  width: 250px;
  background: #f5f5f5;
  border-right: 1px solid #ddd;
  overflow-y: auto;
}

.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Document List */
.document-list {
  padding: 1rem;
}

.document-list-header {
  margin-bottom: 1rem;
}

.document-list-header h2 {
  font-size: 1.1rem;
  margin-bottom: 0.5rem;
}

.document-actions {
  display: flex;
  gap: 0.5rem;
}

.document-items {
  list-style: none;
}

.document-items li {
  padding: 0.5rem;
  cursor: pointer;
  border-radius: 4px;
  transition: background 0.2s;
}

.document-items li:hover {
  background: #e0e0e0;
}

.document-items li.active {
  background: #3498db;
  color: white;
}

/* Status Bar */
.status-bar {
  background: #ecf0f1;
  padding: 0.5rem 1rem;
  border-bottom: 1px solid #ddd;
  font-size: 0.9rem;
}

.status-text {
  font-weight: 500;
}

.status-saving {
  color: #f39c12;
}

.status-saved {
  color: #27ae60;
}

.status-error {
  color: #e74c3c;
}

/* Editor */
.editor-container {
  flex: 1;
  overflow: auto;
  padding: 1rem;
}

.cm-editor {
  height: 100%;
  font-family: 'Monaco', 'Menlo', 'Courier New', monospace;
  font-size: 14px;
}

/* Page Break Visualization */
.page-break-line {
  border-bottom: 2px dashed #999;
  margin: 1rem 0;
}

/* Welcome Screen */
.welcome-screen {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 1rem;
}

/* Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
}

.modal-content h2 {
  margin-bottom: 1.5rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
}

/* Buttons */
button {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  background: #3498db;
  color: white;
  cursor: pointer;
  font-size: 1rem;
  transition: background 0.2s;
}

button:hover {
  background: #2980b9;
}

button.primary {
  background: #27ae60;
}

button.primary:hover {
  background: #229954;
}

.upload-button {
  padding: 0.5rem 1rem;
  border-radius: 4px;
  background: #3498db;
  color: white;
  cursor: pointer;
  display: inline-block;
}
```

---

## Phase 10: Testing & Refinement

### 1. Testing Checklist
- [ ] Create new project with proper directory structure
- [ ] Upload .docx file and verify text extraction
- [ ] Upload .pdf file and verify text extraction
- [ ] Create new blank document
- [ ] Edit document and verify auto-save works
- [ ] Verify save status indicator updates correctly
- [ ] Check version snapshots are created
- [ ] Export to MLA format and verify formatting
- [ ] Export to Chicago format and verify formatting
- [ ] Test keyboard shortcuts (Ctrl/Cmd+S)
- [ ] Test switching between documents
- [ ] Verify line numbers display
- [ ] Test page break visualization

### 2. Browser Compatibility Notes
- File System Access API requires Chrome/Edge 86+, Safari 15.2+
- Provide fallback for unsupported browsers
- Add feature detection and user-friendly error messages

### 3. Performance Optimizations
- Implement lazy loading for document list
- Use React.memo for expensive components
- Debounce editor updates
- Limit version history to recent 50 versions

---

## Phase 11: Additional Features (Optional)

### 1. Version History Panel
Create a panel showing all saved versions with ability to:
- View version content
- Restore to previous version
- Compare versions (diff view)

### 2. Search & Replace
Add search functionality to editor:
- Find text in current document
- Replace functionality
- Regex support

### 3. Word Count
Add word/character count to status bar

### 4. Keyboard Shortcuts
Implement additional shortcuts:
- Ctrl/Cmd+B: Bold (if rich text support added)
- Ctrl/Cmd+F: Find
- Ctrl/Cmd+E: Export

---

## Deployment Considerations

### 1. Electron Wrapper (Optional)
For better file system access, wrap in Electron:
```bash
npm install -D electron electron-builder
```

### 2. Web Deployment
Deploy to Vercel/Netlify with note about browser requirements:
```bash
npm run build
# Deploy dist/ folder
```

### 3. PWA Support
Add service worker for offline capabilities:
- Cache editor assets
- Queue saves when offline
- Sync when online

---

## Common Issues & Solutions

### Issue: File System Access Denied
**Solution**: Ensure user grants permission, provide clear instructions

### Issue: Large PDF Conversion Slow
**Solution**: Show loading indicator, consider web worker for processing

### Issue: Auto-Save Too Frequent
**Solution**: Increase debounce delay, batch version snapshots

### Issue: PDF Export Formatting Issues
**Solution**: Use jsPDF autoTable plugin for better text wrapping

---

## Resources

- [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_Access_API)
- [CodeMirror 6 Documentation](https://codemirror.net/docs/)
- [jsPDF Documentation](https://github.com/parallax/jsPDF)
- [Mammoth.js](https://github.com/mwilliamson/mammoth.js)
- [MLA Format Guide](https://www.mla.org/MLA-Style)
- [Chicago Style Guide](https://www.chicagomanualofstyle.org/)
