import React, { useEffect, useRef, useState } from 'react';
import { EditorState, Transaction, Plugin } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { Schema } from 'prosemirror-model';
import { schema } from 'prosemirror-schema-basic';
import { addListNodes } from 'prosemirror-schema-list';
import { history, undo, redo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { baseKeymap } from 'prosemirror-commands';
import useStore from '@/store/useStore';
import { createEditorKeymap } from './keymap';

// Extend basic schema with list nodes
const mySchema = new Schema({
  nodes: addListNodes(schema.spec.nodes, 'paragraph block*', 'block'),
  marks: schema.spec.marks,
});

// Create editor plugins
function createEditorPlugins(openCommandMenu: (open: boolean) => void): Plugin[] {
  return [
    history(),
    keymap({ 'Mod-z': undo, 'Mod-y': redo, 'Mod-Shift-z': redo }),
    keymap(baseKeymap),
    keymap(createEditorKeymap(openCommandMenu)),
  ];
}

interface EditorViewComponentProps {
  onContentChange?: (content: string) => void;
}

const EditorViewComponent: React.FC<EditorViewComponentProps> = ({ onContentChange }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const { editorState, setEditorState, updateDocumentContent, setCommandMenuOpen, pendingEdit, acceptEdit, rejectEdit, currentDocument } = useStore();
  const [showingSuggestion, setShowingSuggestion] = useState(false);

  useEffect(() => {
    if (!editorRef.current) return;

    // Initialize editor state if not exists
    const state =
      editorState ||
      EditorState.create({
        schema: mySchema,
        plugins: createEditorPlugins(setCommandMenuOpen),
      });

    // Create editor view
    const view = new EditorView(editorRef.current, {
      state,
      dispatchTransaction(transaction: Transaction) {
        const newState = view.state.apply(transaction);
        view.updateState(newState);
        setEditorState(newState);

        // If document changed, update content
        if (transaction.docChanged) {
          const content = getMarkdownFromDoc(newState.doc);
          updateDocumentContent(content);
          onContentChange?.(content);
        }
      },
    });

    viewRef.current = view;

    return () => {
      view.destroy();
    };
  }, []);

  // Update editor when state changes externally
  useEffect(() => {
    if (viewRef.current && editorState && viewRef.current.state !== editorState) {
      viewRef.current.updateState(editorState);
    }
  }, [editorState]);

  // Show pending edit in editor
  useEffect(() => {
    if (pendingEdit && viewRef.current) {
      setShowingSuggestion(true);
    } else {
      setShowingSuggestion(false);
    }
  }, [pendingEdit]);

  const displayContent = showingSuggestion && pendingEdit 
    ? pendingEdit.suggestedContent 
    : (currentDocument?.content || '');

  return (
    <div className="editor-container h-full overflow-auto bg-gray-900 relative">
      {pendingEdit && (
        <div className="absolute top-4 right-4 z-10 bg-yellow-600 border-2 border-yellow-400 rounded-lg p-3 shadow-lg max-w-md">
          <div className="text-sm font-medium mb-2 text-gray-900">AI Output Ready</div>
          <div className="text-xs mb-3 text-gray-900">Review the AI output below</div>
          <div className="flex gap-2">
            <button
              onClick={acceptEdit}
              className="flex-1 px-3 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors"
            >
              ✓ Accept
            </button>
            <button
              onClick={rejectEdit}
              className="flex-1 px-3 py-2 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 transition-colors"
            >
              ✗ Dismiss
            </button>
          </div>
        </div>
      )}
      
      {displayContent ? (
        <div className="p-8 text-gray-100 font-sans text-lg leading-relaxed whitespace-pre-wrap">
          {displayContent}
        </div>
      ) : (
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-500 text-lg">Click 'New' to create a document or start typing</p>
        </div>
      )}
      
      <div ref={editorRef} className="prose-editor hidden" />
    </div>
  );
};

// Helper to convert ProseMirror doc to markdown
function getMarkdownFromDoc(doc: any): string {
  let markdown = '';

  doc.forEach((node: any) => {
    markdown += nodeToMarkdown(node) + '\n';
  });

  return markdown.trim();
}

function nodeToMarkdown(node: any): string {
  switch (node.type.name) {
    case 'heading':
      const level = node.attrs.level;
      const hashes = '#'.repeat(level);
      return `${hashes} ${node.textContent}\n`;

    case 'paragraph':
      return node.textContent ? node.textContent : '';

    case 'blockquote':
      return node.content
        .map((n: any) => `> ${nodeToMarkdown(n)}`)
        .join('\n');

    case 'code_block':
      return `\`\`\`\n${node.textContent}\n\`\`\`\n`;

    case 'bullet_list':
      return node.content
        .map((item: any) => `- ${item.textContent}`)
        .join('\n');

    case 'ordered_list':
      return node.content
        .map((item: any, i: number) => `${i + 1}. ${item.textContent}`)
        .join('\n');

    default:
      return node.textContent || '';
  }
}

export default EditorViewComponent;
