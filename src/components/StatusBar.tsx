import React from 'react';
import { useStore } from '../store/useStore';
import { formatDistanceToNow } from 'date-fns';

export const StatusBar: React.FC = () => {
  const saveStatus = useStore(state => state.saveStatus);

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
    </div>
  );
};
