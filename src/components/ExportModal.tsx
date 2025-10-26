import React, { useState } from 'react';
import { ExportMetadata } from '../types';
import { ExportService } from '../services/exportService';
import { useStore } from '../store/useStore';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const currentDocument = useStore(state => state.currentDocument);

  const [metadata, setMetadata] = useState<ExportMetadata>({
    authorName: '',
    professorName: '',
    courseName: '',
    date: new Date().toLocaleDateString('en-US'),
    title: '',
    format: 'MLA'
  });

  const handleExport = () => {
    if (!currentDocument) return;

    // Validate required fields
    if (!metadata.authorName || !metadata.title) {
      alert('Please fill in all required fields');
      return;
    }

    // Export
    ExportService.export(currentDocument.content, metadata);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>Export Document</h2>

        <div className="form-group">
          <label>Format</label>
          <select
            value={metadata.format}
            onChange={e => setMetadata({
              ...metadata,
              format: e.target.value as 'MLA' | 'Chicago'
            })}
          >
            <option value="MLA">MLA</option>
            <option value="Chicago">Chicago</option>
          </select>
        </div>

        <div className="form-group">
          <label>Title *</label>
          <input
            type="text"
            value={metadata.title}
            onChange={e => setMetadata({ ...metadata, title: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Author Name *</label>
          <input
            type="text"
            value={metadata.authorName}
            onChange={e => setMetadata({ ...metadata, authorName: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Professor/Instructor Name</label>
          <input
            type="text"
            value={metadata.professorName}
            onChange={e => setMetadata({ ...metadata, professorName: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Course Name/Number</label>
          <input
            type="text"
            value={metadata.courseName}
            onChange={e => setMetadata({ ...metadata, courseName: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Date</label>
          <input
            type="text"
            value={metadata.date}
            onChange={e => setMetadata({ ...metadata, date: e.target.value })}
          />
        </div>

        <div className="modal-actions">
          <button onClick={onClose}>Cancel</button>
          <button onClick={handleExport} className="primary">Export PDF</button>
        </div>
      </div>
    </div>
  );
};
