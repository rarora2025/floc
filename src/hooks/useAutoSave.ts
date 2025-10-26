import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { FileSystemService } from '../services/fileSystem';

export const useAutoSave = (debounceMs: number = 1000) => {
  const currentDocument = useStore(state => state.currentDocument);
  const currentProject = useStore(state => state.currentProject);
  const setSaveStatus = useStore(state => state.setSaveStatus);
  const addVersion = useStore(state => state.addVersion);

  const timeoutRef = useRef<number | null>(null);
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
        const now = new Date();
        const versionTimestamp = [
          now.getFullYear(),
          String(now.getMonth() + 1).padStart(2, '0'),
          String(now.getDate()).padStart(2, '0'),
          '_',
          String(now.getHours()).padStart(2, '0'),
          String(now.getMinutes()).padStart(2, '0'),
          String(now.getSeconds()).padStart(2, '0')
        ].join('');
        await FileSystemService.saveVersion(
          currentProject.directoryHandle!,
          currentDocument.name,
          currentDocument.content,
          versionTimestamp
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
