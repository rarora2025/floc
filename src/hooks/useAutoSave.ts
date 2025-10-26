import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { FileSystemService } from '../services/fileSystem';

export const useAutoSave = (debounceMs: number = 1000) => {
  const currentDocument = useStore(state => state.currentDocument);
  const currentProject = useStore(state => state.currentProject);
  const setSaveStatus = useStore(state => state.setSaveStatus);
  const addVersion = useStore(state => state.addVersion);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedContentRef = useRef<string>('');

  useEffect(() => {
    if (!currentDocument || !currentProject?.directoryHandle) return;

    // Skip if content hasn't changed
    if (currentDocument.content === lastSavedContentRef.current) return;

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set saving status
    setSaveStatus({ status: 'saving' });

    // Debounced save
    timeoutRef.current = setTimeout(async () => {
      try {
        // Save to file system
        await FileSystemService.saveDocument(
          currentProject.directoryHandle!,
          currentDocument.name,
          currentDocument.content
        );

        // Create version snapshot
        const versionNumber = Date.now();
        await FileSystemService.saveVersion(
          currentProject.directoryHandle!,
          currentDocument.name,
          currentDocument.content,
          versionNumber
        );

        // Add version to store
        addVersion({
          id: crypto.randomUUID(),
          documentId: currentDocument.id,
          content: currentDocument.content,
          timestamp: new Date()
        });

        // Update save status
        setSaveStatus({
          status: 'saved',
          lastSaved: new Date()
        });

        lastSavedContentRef.current = currentDocument.content;
      } catch (error) {
        console.error('Auto-save failed:', error);
        setSaveStatus({ status: 'error' });
      }
    }, debounceMs);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [currentDocument?.content]);
};
