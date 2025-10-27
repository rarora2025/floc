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
  const lastContentRef = useRef<string>('');

  // Create/destroy editor when document changes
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
            lastContentRef.current = newContent;
            updateDocument(currentDocument.id, newContent);
            setSaveStatus({ status: 'saving' });
          }
        }),
        EditorView.theme({
          '&': {
            height: '100%',
            fontSize: '14px',
            fontFamily: 'Monaco, Menlo, "Courier New", monospace',
            backgroundColor: '#1e1e1e',
            color: '#d4d4d4'
          },
          '.cm-scroller': {
            overflow: 'auto',
            fontFamily: 'Monaco, Menlo, "Courier New", monospace'
          },
          '.cm-content': {
            padding: '10px 0',
            caretColor: '#d4d4d4'
          },
          '.cm-line': {
            padding: '0 10px'
          },
          '.cm-cursor': {
            borderLeftColor: '#d4d4d4'
          },
          '&.cm-focused .cm-cursor': {
            borderLeftColor: '#d4d4d4'
          },
          '&.cm-focused .cm-selectionBackground, ::selection': {
            backgroundColor: '#264f78'
          },
          '.cm-selectionBackground': {
            backgroundColor: '#264f78'
          },
          '.cm-activeLine': {
            backgroundColor: '#2a2a2a'
          },
          '.cm-gutters': {
            backgroundColor: '#1e1e1e',
            color: '#858585',
            border: 'none'
          },
          '.cm-activeLineGutter': {
            backgroundColor: '#2a2a2a'
          }
        }, { dark: true })
      ]
    });

    // Create editor view
    const view = new EditorView({
      state,
      parent: editorRef.current
    });

    viewRef.current = view;
    lastContentRef.current = currentDocument.content;

    return () => {
      view.destroy();
    };
  }, [currentDocument?.id]);

  // Update editor content when it changes externally (e.g., from version restore)
  useEffect(() => {
    if (!viewRef.current || !currentDocument) return;

    const editorContent = viewRef.current.state.doc.toString();

    // Only update if content is different and didn't come from the editor itself
    if (currentDocument.content !== editorContent && currentDocument.content !== lastContentRef.current) {
      viewRef.current.dispatch({
        changes: {
          from: 0,
          to: editorContent.length,
          insert: currentDocument.content
        }
      });
      lastContentRef.current = currentDocument.content;
    }
  }, [currentDocument?.content]);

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
