import { useEffect, useState, useRef } from 'react';
import useStore from './store/useStore';
import SettingsPanel from './components/Settings/SettingsPanel';
import { GearIcon, PaperPlaneIcon, PlusIcon, Cross2Icon } from '@radix-ui/react-icons';
import { initializeOpenAI, suggestEdit } from './services/aiService';
import { diff_match_patch } from 'diff-match-patch';

interface Tab {
  id: string;
  name: string;
  content: string;
}

function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [tabs, setTabs] = useState<Tab[]>([{ id: '1', name: 'Untitled', content: '' }]);
  const [activeTabId, setActiveTabId] = useState('1');
  const [diffResult, setDiffResult] = useState<any>(null);
  const [originalContent, setOriginalContent] = useState<string>('');
  const [pendingEdit, setPendingEdit] = useState<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dmp = new diff_match_patch();
  
  const { settings, updateSettings } = useStore();

  // Load API key from environment variable
  useEffect(() => {
    const envApiKey = import.meta.env.VITE_OPENAI_API_KEY;
    if (envApiKey && !settings.openaiApiKey) {
      updateSettings({ openaiApiKey: envApiKey });
    }
  }, []);

  // Initialize AI
  useEffect(() => {
    if (settings.openaiApiKey) {
      initializeOpenAI(settings.openaiApiKey);
    }
  }, [settings.openaiApiKey]);

  const activeTab = tabs.find(t => t.id === activeTabId);

  const handleNewTab = () => {
    const newId = Date.now().toString();
    const newTab: Tab = { id: newId, name: `Untitled ${tabs.length + 1}`, content: '' };
    setTabs([...tabs, newTab]);
    setActiveTabId(newId);
  };

  const handleCloseTab = (tabId: string) => {
    const newTabs = tabs.filter(t => t.id !== tabId);
    if (newTabs.length > 0) {
      setTabs(newTabs);
      setActiveTabId(newTabs[0].id);
    }
  };

  const handleTabClick = (tabId: string) => {
    setActiveTabId(tabId);
    setDiffResult(null);
  };

  const handleContentChange = (content: string) => {
    setTabs(tabs.map(t => 
      t.id === activeTabId ? { ...t, content } : t
    ));
  };

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || !activeTab || isGenerating) return;

    setIsGenerating(true);
    try {
      const suggestedContent = await suggestEdit(aiPrompt, activeTab.content);
      
      // Store original
      setOriginalContent(activeTab.content);
      
      // Create diff
      const diffs = dmp.diff_main(activeTab.content, suggestedContent);
      dmp.diff_cleanupSemantic(diffs);
      setDiffResult(diffs);
      
      // Update tab with suggested content
      setTabs(tabs.map(t => 
        t.id === activeTabId ? { ...t, content: suggestedContent } : t
      ));
      
      setPendingEdit({ suggestedContent });
      setAiPrompt('');
    } catch (error) {
      console.error('AI error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const acceptEdit = () => {
    setDiffResult(null);
    setPendingEdit(null);
  };

  const rejectEdit = () => {
    if (activeTab && originalContent) {
      setTabs(tabs.map(t => 
        t.id === activeTabId ? { ...t, content: originalContent } : t
      ));
    }
    setDiffResult(null);
    setPendingEdit(null);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Tab Bar */}
      <div className="flex items-center gap-1 px-2 bg-gray-800 border-b border-gray-700 overflow-x-auto">
        {tabs.map(tab => (
          <div
            key={tab.id}
            className={`flex items-center gap-2 px-3 py-2 rounded-t-lg transition-all cursor-pointer ${
              tab.id === activeTabId
                ? 'bg-gray-900 text-gray-100 border-t-2 border-blue-500'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-750'
            }`}
            onClick={() => handleTabClick(tab.id)}
          >
            <span className="text-sm whitespace-nowrap">{tab.name}</span>
            {tabs.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseTab(tab.id);
                }}
                className="hover:bg-gray-700 rounded-full p-0.5 transition-colors"
              >
                <Cross2Icon className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
        <button
          onClick={handleNewTab}
          className="px-3 py-2 text-gray-400 hover:text-gray-200 hover:bg-gray-750 rounded transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
        </button>
        
        <div className="ml-auto mr-4">
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-1.5 hover:bg-gray-700 rounded transition-colors"
            title="Settings"
          >
            <GearIcon className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 overflow-auto relative bg-gray-900">
        {diffResult ? (
          <div className="p-8 text-gray-100 font-sans text-lg leading-relaxed whitespace-pre-wrap">
            {diffResult.map((diff: any, idx: number) => {
              const [op, text] = diff;
              if (op === 0) {
                return <span key={idx}>{text}</span>;
              } else if (op === 1) {
                return <span key={idx} className="bg-green-600/30 text-green-300">{text}</span>;
              } else {
                return <span key={idx} className="bg-red-600/20 text-red-300 line-through">{text}</span>;
              }
            })}
          </div>
        ) : activeTab ? (
          <div className="p-8 text-gray-100 font-sans text-lg leading-relaxed whitespace-pre-wrap">
            {activeTab.content || <span className="text-gray-500">Start typing...</span>}
          </div>
        ) : null}
      </div>

      {/* AI Input Bar at Bottom */}
      <div className="px-4 py-3 bg-gray-800 border-t border-gray-700">
        <form onSubmit={handleAiSubmit} className="flex gap-2 items-center">
          <input
            ref={inputRef}
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Ask AI to edit, improve, shorten, expand, etc..."
            className="flex-1 px-4 py-2.5 bg-gray-900 border border-gray-600 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
            disabled={isGenerating}
          />
          {pendingEdit && (
            <>
              <button
                type="button"
                onClick={acceptEdit}
                className="px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                ✓ Accept
              </button>
              <button
                type="button"
                onClick={rejectEdit}
                className="px-4 py-2.5 bg-gray-700 text-gray-200 rounded-lg hover:bg-gray-600 transition-colors font-medium"
              >
                ✗ Reject
              </button>
            </>
          )}
          <button
            type="submit"
            disabled={!aiPrompt.trim() || isGenerating}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 font-medium"
          >
            {isGenerating ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <PaperPlaneIcon className="w-4 h-4" />
                <span>Apply</span>
              </>
            )}
          </button>
        </form>
      </div>

      <SettingsPanel isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

export default App;
