import React, { useEffect, useRef } from 'react';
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
  const { editorState, setEditorState, updateDocumentContent, setCommandMenuOpen } = useStore();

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

  return (
    <div className="editor-container h-full overflow-auto bg-white dark:bg-gray-900">
      <div ref={editorRef} className="prose-editor" />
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
