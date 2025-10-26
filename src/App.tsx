import { useEffect, useState } from 'react';
import useStore from './store/useStore';
import EditorViewComponent from './components/Editor/EditorView';
import Toolbar from './components/Editor/Toolbar';
import ChatPanel from './components/Chat/ChatPanel';
import ResearchPanel from './components/Research/ResearchPanel';
import CommandMenu from './components/CommandMenu/CommandMenu';
import SettingsPanel from './components/Settings/SettingsPanel';
import { ChatBubbleIcon, MagnifyingGlassIcon, GearIcon } from '@radix-ui/react-icons';
import { initializeOpenAI } from './services/aiService';
import { ragService } from './services/ragService';

function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const {
    currentDocument,
    sidebarOpen,
    activePanel,
    setActivePanel,
    toggleSidebar,
    setCurrentDocument,
    updateDocumentContent,
    settings,
  } = useStore();

  // Initialize AI services when API key is available
  useEffect(() => {
    if (settings.openaiApiKey) {
      initializeOpenAI(settings.openaiApiKey);
      ragService.initialize(settings.openaiApiKey);
    }
  }, [settings.openaiApiKey]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + S to save
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }

      // Cmd/Ctrl + O to open
      if ((e.metaKey || e.ctrlKey) && e.key === 'o') {
        e.preventDefault();
        handleOpen();
      }

      // Cmd/Ctrl + N for new document
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault();
        handleNew();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentDocument]);

  const handleNew = () => {
    setCurrentDocument({
      name: 'Untitled',
      content: '',
      lastModified: Date.now(),
      isDirty: false,
    });
  };

  const handleOpen = async () => {
    const result = await window.electron.openFile();
    if (result) {
      setCurrentDocument({
        path: result.path,
        name: result.name,
        content: result.content,
        lastModified: Date.now(),
        isDirty: false,
      });
    }
  };

  const handleSave = async () => {
    if (!currentDocument) return;

    const result = await window.electron.saveFile(
      currentDocument.content,
      currentDocument.path
    );

    if (result) {
      setCurrentDocument({
        ...currentDocument,
        path: result.path,
        name: result.name,
        isDirty: false,
      });
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background text-foreground">
      {/* Top Bar */}
      <div className="h-12 flex items-center justify-between px-4 bg-secondary border-b border-border">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold">Floc</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={handleNew}
              className="px-3 py-1 text-sm hover:bg-accent rounded transition-colors"
            >
              New
            </button>
            <button
              onClick={handleOpen}
              className="px-3 py-1 text-sm hover:bg-accent rounded transition-colors"
            >
              Open
            </button>
            <button
              onClick={handleSave}
              className="px-3 py-1 text-sm hover:bg-accent rounded transition-colors"
              disabled={!currentDocument?.isDirty}
            >
              Save
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {currentDocument && (
            <span className="text-sm text-muted-foreground">
              {currentDocument.name}
              {currentDocument.isDirty && ' •'}
            </span>
          )}
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 hover:bg-accent rounded transition-colors"
            title="Settings"
          >
            <GearIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Editor Area */}
        <div className="flex-1 flex flex-col">
          <Toolbar />
          <EditorViewComponent
            onContentChange={(content) => updateDocumentContent(content)}
          />
        </div>

        {/* Sidebar */}
        {sidebarOpen && (
          <div className="w-96 border-l border-border flex flex-col">
            {/* Sidebar Tabs */}
            <div className="flex border-b border-border bg-secondary">
              <button
                onClick={() => setActivePanel(activePanel === 'chat' ? null : 'chat')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 transition-colors ${
                  activePanel === 'chat'
                    ? 'bg-background border-b-2 border-primary'
                    : 'hover:bg-accent'
                }`}
              >
                <ChatBubbleIcon className="w-4 h-4" />
                <span className="text-sm font-medium">Chat</span>
              </button>

              <button
                onClick={() =>
                  setActivePanel(activePanel === 'research' ? null : 'research')
                }
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 transition-colors ${
                  activePanel === 'research'
                    ? 'bg-background border-b-2 border-primary'
                    : 'hover:bg-accent'
                }`}
              >
                <MagnifyingGlassIcon className="w-4 h-4" />
                <span className="text-sm font-medium">Research</span>
              </button>
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-hidden">
              {activePanel === 'chat' && <ChatPanel />}
              {activePanel === 'research' && <ResearchPanel />}
              {!activePanel && (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p className="text-sm">Select a panel above</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Command Menu */}
      <CommandMenu />

      {/* Settings Panel */}
      <SettingsPanel isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Status Bar */}
      <div className="h-8 flex items-center justify-between px-4 bg-secondary border-t border-border text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          <span>Ready</span>
          {!settings.openaiApiKey && (
            <span className="text-yellow-600">⚠ API key not configured</span>
          )}
        </div>
        <button
          onClick={toggleSidebar}
          className="hover:text-foreground transition-colors"
        >
          {sidebarOpen ? 'Hide' : 'Show'} Sidebar
        </button>
      </div>
    </div>
  );
}

export default App;
