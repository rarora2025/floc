import { create } from 'zustand';
import { Project, Document } from '../types';

interface AppState {
  // Current project
  currentProject: Project | null;
  setCurrentProject: (project: Project | null) => void;

  // Current document
  currentDocument: Document | null;
  setCurrentDocument: (document: Document | null) => void;

  // Document content
  documentContent: string;
  setDocumentContent: (content: string) => void;

  // Save status
  saveStatus: 'saved' | 'saving' | 'error';
  setSaveStatus: (status: 'saved' | 'saving' | 'error') => void;

  // UI state
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  // Recent projects
  recentProjects: string[];
  addRecentProject: (path: string) => void;
}

export const useStore = create<AppState>((set) => ({
  // Current project
  currentProject: null,
  setCurrentProject: (project) => set({ currentProject: project }),

  // Current document
  currentDocument: null,
  setCurrentDocument: (document) => set({ currentDocument: document }),

  // Document content
  documentContent: '',
  setDocumentContent: (content) => set({ documentContent: content }),

  // Save status
  saveStatus: 'saved',
  setSaveStatus: (status) => set({ saveStatus: status }),

  // UI state
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  // Recent projects
  recentProjects: [],
  addRecentProject: (path) =>
    set((state) => ({
      recentProjects: [path, ...state.recentProjects.filter((p) => p !== path)].slice(0, 10),
    })),
}));
