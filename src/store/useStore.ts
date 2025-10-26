import { create } from 'zustand';
import { EditorState } from 'prosemirror-state';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isEditSuggestion?: boolean;
  suggestedContent?: string;
}

export interface ResearchSource {
  id: string;
  title: string;
  authors: string[];
  year: number;
  abstract: string;
  url?: string;
  paperId?: string;
  citationCount?: number;
  addedToRAG: boolean;
}

export interface Document {
  path?: string;
  name: string;
  content: string;
  lastModified: number;
  isDirty: boolean;
}

export interface AppSettings {
  openaiApiKey?: string;
  anthropicApiKey?: string;
  defaultModel: 'gpt-4' | 'gpt-3.5-turbo' | 'claude-3-sonnet' | 'claude-3-opus';
  theme: 'light' | 'dark';
  autoSave: boolean;
  autoSaveInterval: number; // seconds
}

interface AppState {
  // Document state
  currentDocument: Document | null;
  editorState: EditorState | null;

  // Chat state
  messages: Message[];
  isLoadingResponse: boolean;

  // AI edit state
  pendingEdit: {
    originalContent: string;
    suggestedContent: string;
    messageId: string;
  } | null;

  // Research state
  researchSources: ResearchSource[];
  isSearching: boolean;

  // UI state
  sidebarOpen: boolean;
  activePanel: 'chat' | 'research' | null;
  commandMenuOpen: boolean;

  // Settings
  settings: AppSettings;

  // Actions - Document
  setCurrentDocument: (doc: Document | null) => void;
  setEditorState: (state: EditorState | null) => void;
  updateDocumentContent: (content: string) => void;
  markDocumentDirty: (dirty: boolean) => void;

  // Actions - Chat
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void;
  clearMessages: () => void;
  setLoadingResponse: (loading: boolean) => void;

  // Actions - AI Edits
  setPendingEdit: (edit: { originalContent: string; suggestedContent: string; messageId: string } | null) => void;
  acceptEdit: () => void;
  rejectEdit: () => void;

  // Actions - Research
  addResearchSource: (source: ResearchSource) => void;
  removeResearchSource: (id: string) => void;
  toggleSourceRAG: (id: string) => void;
  setSearching: (searching: boolean) => void;

  // Actions - UI
  toggleSidebar: () => void;
  setActivePanel: (panel: 'chat' | 'research' | null) => void;
  setCommandMenuOpen: (open: boolean) => void;

  // Actions - Settings
  updateSettings: (settings: Partial<AppSettings>) => void;
}

const useStore = create<AppState>((set, get) => ({
  // Initial state
  currentDocument: null,
  editorState: null,
  messages: [],
  isLoadingResponse: false,
  pendingEdit: null,
  researchSources: [],
  isSearching: false,
  sidebarOpen: true,
  activePanel: null,
  commandMenuOpen: false,
  settings: {
    defaultModel: 'gpt-4',
    theme: 'dark',
    autoSave: true,
    autoSaveInterval: 30,
  },

  // Document actions
  setCurrentDocument: (doc) => set({ currentDocument: doc }),

  setEditorState: (state) => set({ editorState: state }),

  updateDocumentContent: (content) =>
    set((state) => ({
      currentDocument: state.currentDocument
        ? { ...state.currentDocument, content, isDirty: true }
        : null,
    })),

  markDocumentDirty: (dirty) =>
    set((state) => ({
      currentDocument: state.currentDocument
        ? { ...state.currentDocument, isDirty: dirty }
        : null,
    })),

  // Chat actions
  addMessage: (message) =>
    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...message,
          id: crypto.randomUUID(),
          timestamp: Date.now(),
        },
      ],
    })),

  clearMessages: () => set({ messages: [] }),

  setLoadingResponse: (loading) => set({ isLoadingResponse: loading }),

  // AI Edit actions
  setPendingEdit: (edit) => set({ pendingEdit: edit }),

  acceptEdit: () => {
    const state = get();
    if (state.pendingEdit) {
      state.updateDocumentContent(state.pendingEdit.suggestedContent);
      set({ pendingEdit: null });
    }
  },

  rejectEdit: () => {
    set({ pendingEdit: null });
  },

  // Research actions
  addResearchSource: (source) =>
    set((state) => ({
      researchSources: [...state.researchSources, source],
    })),

  removeResearchSource: (id) =>
    set((state) => ({
      researchSources: state.researchSources.filter((s) => s.id !== id),
    })),

  toggleSourceRAG: (id) =>
    set((state) => ({
      researchSources: state.researchSources.map((s) =>
        s.id === id ? { ...s, addedToRAG: !s.addedToRAG } : s
      ),
    })),

  setSearching: (searching) => set({ isSearching: searching }),

  // UI actions
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  setActivePanel: (panel) => set({ activePanel: panel }),

  setCommandMenuOpen: (open) => set({ commandMenuOpen: open }),

  // Settings actions
  updateSettings: (newSettings) =>
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    })),
}));

export default useStore;
