import React, { useEffect, useRef } from 'react';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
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

    // Destroy existing view if it exists
    if (viewRef.current) {
      viewRef.current.destroy();
    }

    // Create editor state
    const state = EditorState.create({
      doc: currentDocument.content,
      extensions: [
        lineNumbers(),
        keymap.of(defaultKeymap),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const newContent = update.state.doc.toString();
            updateDocument(currentDocument.id, newContent);
            setSaveStatus({ status: 'saving' });
          }
        }),
        EditorView.theme({
          '&': {
            height: '100%',
            fontSize: '14px',
            fontFamily: 'Monaco, Menlo, "Courier New", monospace'
          },
          '.cm-scroller': {
            overflow: 'auto',
            fontFamily: 'Monaco, Menlo, "Courier New", monospace'
          },
          '.cm-content': {
            padding: '10px 0'
          },
          '.cm-line': {
            padding: '0 10px'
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

  if (!currentDocument) {
    return (
      <div className="editor-placeholder">
        <p>Select a document to start editing</p>
      </div>
    );
  }

  return (
    <div className="editor-container">
      <div ref={editorRef} />
    </div>
  );
};
