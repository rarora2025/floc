import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { VersionService } from '../services/versionService';
import { FileSystemService } from '../services/fileSystem';
import { DiffChange } from '../types';
import { formatDistanceToNow } from 'date-fns';

export const VersionHistory = () => {
  const currentDocument = useStore(state => state.currentDocument);
  const currentProject = useStore(state => state.currentProject);
  const versions = useStore(state => state.versions);
  const isOpen = useStore(state => state.isVersionHistoryOpen);
  const setIsOpen = useStore(state => state.setVersionHistoryOpen);
  const selectedVersionId = useStore(state => state.selectedVersionId);
  const setSelectedVersionId = useStore(state => state.setSelectedVersionId);
  const loadVersionsForDocument = useStore(state => state.loadVersionsForDocument);
  const updateDocument = useStore(state => state.updateDocument);

  const [reconstructedContent, setReconstructedContent] = useState<string>('');
  const [diffChanges, setDiffChanges] = useState<DiffChange[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load versions from filesystem when component mounts or document changes
  useEffect(() => {
    const loadVersions = async () => {
      if (!currentDocument || !currentProject?.directoryHandle) return;

      setIsLoading(true);
      try {
        const versionMetadata = await FileSystemService.listVersions(
          currentProject.directoryHandle,
          currentDocument.name
        );

        const loadedVersions = versionMetadata.map(meta =>
          VersionService.fromMetadata(meta)
        );

        loadVersionsForDocument(currentDocument.id, loadedVersions);
      } catch (error) {
        console.error('Failed to load versions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (isOpen) {
      loadVersions();
    }
  }, [currentDocument?.id, isOpen]);

  // Get versions for current document
  const documentVersions = currentDocument
    ? VersionService.getVersionsForDocument(currentDocument.id, versions)
    : [];

  // Reconstruct selected version and generate diff
  useEffect(() => {
    if (!selectedVersionId || !currentDocument) {
      setReconstructedContent('');
      setDiffChanges([]);
      return;
    }

    const selectedVersion = versions.find(v => v.id === selectedVersionId);
    if (!selectedVersion) return;

    try {
      // Reconstruct the version content using forward diffs
      const content = VersionService.reconstructVersion(
        selectedVersion,
        versions
      );
      setReconstructedContent(content);

      // Generate visual diff showing changes made IN this version (compared to previous version)
      const sortedVersions = [...versions]
        .filter(v => v.documentId === currentDocument.id)
        .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

      const selectedIndex = sortedVersions.findIndex(v => v.id === selectedVersionId);

      if (selectedIndex > 0) {
        // There's a previous version - show what changed
        const previousVersion = sortedVersions[selectedIndex - 1];
        const previousContent = VersionService.reconstructVersion(previousVersion, versions);
        const diff = VersionService.generateVisualDiff(previousContent, content);
        setDiffChanges(diff);
      } else {
        // This is the first version - show entire content as new
        const diff = VersionService.generateVisualDiff('', content);
        setDiffChanges(diff);
      }
    } catch (error) {
      console.error('Failed to reconstruct version:', error);
    }
  }, [selectedVersionId, currentDocument, versions]);

  const handleRestore = async () => {
    if (!currentDocument || !reconstructedContent || !currentProject?.directoryHandle) return;

    const selectedVersion = versions.find(v => v.id === selectedVersionId);
    if (!selectedVersion) return;

    // Calculate which version number is being restored
    const sortedVersions = [...versions]
      .filter(v => v.documentId === currentDocument.id)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    const versionIndex = sortedVersions.findIndex(v => v.id === selectedVersionId);
    const versionNumber = versionIndex + 1;

    if (confirm('Are you sure you want to restore this version? Current changes will be saved as a new version.')) {
      // Create a snapshot for the restored version
      const restoreVersion = VersionService.createVersion(
        currentDocument.id,
        currentDocument.content,
        reconstructedContent,
        true, // Always create snapshot for restores
        undefined,
        `Restored version ${versionNumber}`
      );

      try {
        // Save the restore snapshot to filesystem
        await FileSystemService.saveVersion(
          currentProject.directoryHandle,
          currentDocument.name,
          VersionService.toMetadata(restoreVersion)
        );

        // Add to store
        const addVersion = useStore.getState().addVersion;
        addVersion(restoreVersion);

        // Update the document content (this will trigger editor re-render)
        updateDocument(currentDocument.id, reconstructedContent);

        // Save the document file
        await FileSystemService.saveDocument(
          currentProject.directoryHandle,
          currentDocument.name,
          reconstructedContent
        );

        setIsOpen(false);
        setSelectedVersionId(null);
      } catch (error) {
        console.error('Failed to restore version:', error);
        alert('Failed to restore version. Please try again.');
      }
    }
  };

  const handleVersionSelect = (versionId: string) => {
    setSelectedVersionId(selectedVersionId === versionId ? null : versionId);
  };

  if (!isOpen) return null;

  return (
    <div className="version-history-overlay">
      <div className="version-history-panel">
        <div className="version-history-header">
          <h2>Version History</h2>
          <button className="close-button" onClick={() => setIsOpen(false)}>×</button>
        </div>

        <div className="version-history-content">
          {/* Version List Sidebar */}
          <div className="version-list">
            <h3>Versions ({documentVersions.length})</h3>
            {isLoading ? (
              <div className="loading">Loading versions...</div>
            ) : documentVersions.length === 0 ? (
              <div className="empty-state">No versions yet</div>
            ) : (
              <div className="version-items">
                {documentVersions.map((version, index) => (
                  <div
                    key={version.id}
                    className={`version-item ${selectedVersionId === version.id ? 'selected' : ''} ${version.type === 'snapshot' ? 'snapshot' : ''}`}
                    onClick={() => handleVersionSelect(version.id)}
                  >
                    <div className="version-title">
                      {version.summary || `Version ${documentVersions.length - index}`}
                      {version.type === 'snapshot' && <span className="snapshot-badge">Snapshot</span>}
                    </div>
                    <div className="version-timestamp">
                      {formatDistanceToNow(version.timestamp, { addSuffix: true })}
                    </div>
                    {version.changeCount && (
                      <div className="version-changes">
                        {version.changeCount} change{version.changeCount !== 1 ? 's' : ''}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Diff Viewer */}
          <div className="diff-viewer">
            {selectedVersionId ? (
              <>
                <div className="diff-header">
                  <h3>Changes</h3>
                  <button className="restore-button" onClick={handleRestore}>
                    Restore This Version
                  </button>
                </div>
                <div className="diff-content">
                  {diffChanges.map((change, index) => {
                    if (change.type === 'equal') {
                      return (
                        <span key={index} className="diff-equal">
                          {change.text}
                        </span>
                      );
                    } else if (change.type === 'delete') {
                      return (
                        <span key={index} className="diff-delete">
                          {change.text}
                        </span>
                      );
                    } else {
                      return (
                        <span key={index} className="diff-insert">
                          {change.text}
                        </span>
                      );
                    }
                  })}
                </div>
              </>
            ) : (
              <div className="empty-state">
                Select a version to view changes
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .version-history-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .version-history-panel {
          background: #1e1e1e;
          border: 1px solid #3e3e3e;
          border-radius: 8px;
          width: 90%;
          max-width: 1200px;
          height: 80vh;
          display: flex;
          flex-direction: column;
          color: #d4d4d4;
        }

        .version-history-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid #3e3e3e;
        }

        .version-history-header h2 {
          margin: 0;
          font-size: 18px;
          font-weight: 600;
        }

        .close-button {
          background: none;
          border: none;
          color: #d4d4d4;
          font-size: 28px;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
        }

        .close-button:hover {
          background: #3e3e3e;
        }

        .version-history-content {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        .version-list {
          width: 300px;
          border-right: 1px solid #3e3e3e;
          display: flex;
          flex-direction: column;
        }

        .version-list h3 {
          margin: 0;
          padding: 16px 20px;
          font-size: 14px;
          font-weight: 600;
          border-bottom: 1px solid #3e3e3e;
        }

        .version-items {
          flex: 1;
          overflow-y: auto;
        }

        .version-item {
          padding: 12px 20px;
          cursor: pointer;
          border-bottom: 1px solid #2e2e2e;
          transition: background 0.15s;
        }

        .version-item:hover {
          background: #2a2a2a;
        }

        .version-item.selected {
          background: #094771;
        }

        .version-title {
          font-weight: 500;
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .snapshot-badge {
          font-size: 10px;
          background: #0e639c;
          color: white;
          padding: 2px 6px;
          border-radius: 3px;
          font-weight: 600;
        }

        .version-timestamp {
          font-size: 12px;
          color: #888;
        }

        .version-changes {
          font-size: 11px;
          color: #888;
          margin-top: 4px;
        }

        .diff-viewer {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .diff-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid #3e3e3e;
        }

        .diff-header h3 {
          margin: 0;
          font-size: 14px;
          font-weight: 600;
        }

        .restore-button {
          background: #0e639c;
          border: none;
          color: white;
          padding: 8px 16px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 500;
        }

        .restore-button:hover {
          background: #1177bb;
        }

        .diff-content {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
          font-size: 13px;
          line-height: 1.6;
          white-space: pre-wrap;
          word-wrap: break-word;
        }

        .diff-equal {
          color: #d4d4d4;
        }

        .diff-delete {
          background: rgba(255, 0, 0, 0.2);
          color: #ff8080;
          text-decoration: line-through;
        }

        .diff-insert {
          background: rgba(0, 255, 0, 0.2);
          color: #80ff80;
        }

        .loading, .empty-state {
          padding: 20px;
          text-align: center;
          color: #888;
        }
      `}</style>
    </div>
  );
};
