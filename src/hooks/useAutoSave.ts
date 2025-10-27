import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { FileSystemService } from '../services/fileSystem';
import { VersionService } from '../services/versionService';

export const useAutoSave = (debounceMs: number = 1000) => {
  const currentDocument = useStore(state => state.currentDocument);
  const currentProject = useStore(state => state.currentProject);
  const versions = useStore(state => state.versions);
  const setSaveStatus = useStore(state => state.setSaveStatus);
  const addVersion = useStore(state => state.addVersion);

  const timeoutRef = useRef<number | null>(null);
  const lastSavedContentRef = useRef<string>('');
  const lastVersionIdRef = useRef<string | null>(null);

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
        const previousContent = lastSavedContentRef.current;
        const currentContent = currentDocument.content;

        // Create version (snapshot or diff) only if there was previous content
        if (previousContent) {
          // Determine if we should create a snapshot
          const shouldSnapshot = VersionService.shouldCreateSnapshot(
            currentDocument.id,
            versions
          );

          const version = VersionService.createVersion(
            currentDocument.id,
            previousContent,
            currentContent,
            shouldSnapshot,
            lastVersionIdRef.current || undefined
          );

          // Save version to file system as JSON
          await FileSystemService.saveVersion(
            currentProject.directoryHandle!,
            currentDocument.name,
            VersionService.toMetadata(version)
          );

          // Add version to store
          addVersion(version);

          // Update last version ID reference
          lastVersionIdRef.current = version.id;
        } else {
          // First save - create initial snapshot
          const version = VersionService.createVersion(
            currentDocument.id,
            '',
            currentContent,
            true // Always snapshot for first version
          );

          await FileSystemService.saveVersion(
            currentProject.directoryHandle!,
            currentDocument.name,
            VersionService.toMetadata(version)
          );

          addVersion(version);
          lastVersionIdRef.current = version.id;
        }

        // Save current document to file system
        await FileSystemService.saveDocument(
          currentProject.directoryHandle!,
          currentDocument.name,
          currentContent
        );

        // Update save status
        setSaveStatus({
          status: 'saved',
          lastSaved: new Date()
        });

        lastSavedContentRef.current = currentContent;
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
