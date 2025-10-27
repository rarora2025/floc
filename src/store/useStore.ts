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
  loadVersionsForDocument: (documentId: string, versions: Version[]) => void;
  clearVersions: () => void;

  // Version History UI
  isVersionHistoryOpen: boolean;
  setVersionHistoryOpen: (open: boolean) => void;
  selectedVersionId: string | null;
  setSelectedVersionId: (versionId: string | null) => void;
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
  loadVersionsForDocument: (documentId, versions) => set((state) => ({
    versions: [
      ...state.versions.filter(v => v.documentId !== documentId),
      ...versions
    ]
  })),
  clearVersions: () => set({ versions: [] }),

  isVersionHistoryOpen: false,
  setVersionHistoryOpen: (open) => set({ isVersionHistoryOpen: open }),
  selectedVersionId: null,
  setSelectedVersionId: (versionId) => set({ selectedVersionId: versionId }),
}));
