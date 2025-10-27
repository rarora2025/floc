import React from 'react';
import { useStore } from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';

export const StatusBar: React.FC = () => {
  const saveStatus = useStore(state => state.saveStatus);
  const currentDocument = useStore(state => state.currentDocument);
  const setVersionHistoryOpen = useStore(state => state.setVersionHistoryOpen);

  const getStatusText = () => {
    switch (saveStatus.status) {
      case 'saving':
        return 'Saving...';
      case 'saved':
        return saveStatus.lastSaved
          ? `Saved ${formatDistanceToNow(saveStatus.lastSaved, { addSuffix: true })}`
          : 'Saved';
      case 'error':
        return 'Error saving';
      default:
        return '';
    }
  };

  return (
    <div className="status-bar">
      <span className={`status-text status-${saveStatus.status}`}>
        {getStatusText()}
      </span>
      {currentDocument && (
        <button
          className="version-history-button"
          onClick={() => setVersionHistoryOpen(true)}
          title="View version history"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 3a5 5 0 0 0-4.546 2.914.5.5 0 0 1-.908-.417A6 6 0 1 1 2 8a.5.5 0 0 1 1 0 5 5 0 1 0 5-5zM4.5 7.5A.5.5 0 0 1 5 7h3.5a.5.5 0 0 1 .5.5v3.5a.5.5 0 0 1-1 0V8H5a.5.5 0 0 1-.5-.5z"/>
          </svg>
          Version History
        </button>
      )}
    </div>
  );
};
