import React, { useState, useEffect, useRef } from 'react';
import useStore from '@/store/useStore';
import { continueWriting, suggestEdits } from '@/services/aiService';

interface Command {
  id: string;
  label: string;
  description: string;
  action: () => void;
}

const CommandMenu: React.FC = () => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { commandMenuOpen, setCommandMenuOpen, currentDocument, updateDocumentContent } = useStore();

  const commands: Command[] = [
    {
      id: 'continue',
      label: 'Continue writing...',
      description: 'AI will continue your text',
      action: async () => {
        if (!currentDocument) return;
        const continuation = await continueWriting(currentDocument.content);
        updateDocumentContent(currentDocument.content + '\n\n' + continuation);
        setCommandMenuOpen(false);
      },
    },
    {
      id: 'improve',
      label: 'Improve this',
      description: 'Make the text better',
      action: async () => {
        if (!currentDocument) return;
        // For MVP, improve the last paragraph
        const improved = await suggestEdits(currentDocument.content, 'Improve this text');
        updateDocumentContent(improved);
        setCommandMenuOpen(false);
      },
    },
    {
      id: 'shorter',
      label: 'Make it shorter',
      description: 'Condense the text',
      action: async () => {
        if (!currentDocument) return;
        const shorter = await suggestEdits(currentDocument.content, 'Make this shorter and more concise');
        updateDocumentContent(shorter);
        setCommandMenuOpen(false);
      },
    },
    {
      id: 'longer',
      label: 'Make it longer',
      description: 'Expand the text',
      action: async () => {
        if (!currentDocument) return;
        const longer = await suggestEdits(currentDocument.content, 'Expand this with more detail');
        updateDocumentContent(longer);
        setCommandMenuOpen(false);
      },
    },
    {
      id: 'academic',
      label: 'Make it more academic',
      description: 'Use formal academic tone',
      action: async () => {
        if (!currentDocument) return;
        const academic = await suggestEdits(currentDocument.content, 'Rewrite this in a formal academic tone');
        updateDocumentContent(academic);
        setCommandMenuOpen(false);
      },
    },
    {
      id: 'casual',
      label: 'Make it more casual',
      description: 'Use conversational tone',
      action: async () => {
        if (!currentDocument) return;
        const casual = await suggestEdits(currentDocument.content, 'Rewrite this in a casual, conversational tone');
        updateDocumentContent(casual);
        setCommandMenuOpen(false);
      },
    },
  ];

  const filteredCommands = commands.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(query.toLowerCase()) ||
      cmd.description.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (commandMenuOpen) {
      inputRef.current?.focus();
      setQuery('');
      setSelectedIndex(0);
    }
  }, [commandMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!commandMenuOpen) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev === 0 ? filteredCommands.length - 1 : prev - 1
          );
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            filteredCommands[selectedIndex].action();
          }
          break;
        case 'Escape':
          e.preventDefault();
          setCommandMenuOpen(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandMenuOpen, filteredCommands, selectedIndex]);

  if (!commandMenuOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-start justify-center pt-32 z-50"
      onClick={() => setCommandMenuOpen(false)}
    >
      <div
        className="bg-background border border-border rounded-lg shadow-xl w-full max-w-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="p-4 border-b border-border">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or search..."
            className="w-full px-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Commands List */}
        <div className="max-h-96 overflow-y-auto">
          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <p>No commands found</p>
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => (
              <button
                key={cmd.id}
                onClick={() => cmd.action()}
                className={`w-full text-left px-4 py-3 hover:bg-accent transition-colors border-b border-border last:border-b-0 ${
                  idx === selectedIndex ? 'bg-accent' : ''
                }`}
              >
                <div className="font-medium">{cmd.label}</div>
                <div className="text-sm text-muted-foreground">{cmd.description}</div>
              </button>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-2 border-t border-border bg-muted/50 text-xs text-muted-foreground flex items-center justify-between">
          <div className="flex gap-4">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommandMenu;
