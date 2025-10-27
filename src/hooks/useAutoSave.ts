import { useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { SupabaseService } from '../services/supabaseService';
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
    if (!currentDocument || !currentProject) return;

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
        const currentContent = currentDocument.content;
        const previousContent = lastSavedContentRef.current || '';

        // Save to Supabase
        await SupabaseService.updateDocument(currentDocument.id, currentContent);

        // Determine if we should create a snapshot
        const documentVersions = VersionService.getVersionsForDocument(
          currentDocument.id,
          versions
        );
        const shouldCreateSnapshot = VersionService.shouldCreateSnapshot(
          currentDocument.id,
          versions
        );

        // Get the last version ID for diffs
        const lastVersion = documentVersions.length > 0 ? documentVersions[0] : undefined;

        // Create version
        const version = VersionService.createVersion(
          currentDocument.id,
          previousContent,
          currentContent,
          shouldCreateSnapshot,
          lastVersion?.id,
          undefined // No summary for auto-save
        );

        // Save version to Supabase
        await SupabaseService.addVersionToHistory(currentDocument.id, version);

        // Add version to store
        addVersion(version);

        // Update save status
        setSaveStatus({
          status: 'saved',
          lastSaved: new Date()
        });

        lastSavedContentRef.current = currentContent;
        lastVersionIdRef.current = version.id;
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
