import React, { useState } from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (projectName: string) => void;
}

export const CreateProjectModal: React.FC<Props> = ({ isOpen, onClose, onSubmit }) => {
  const [projectName, setProjectName] = useState('');

  const handleSubmit = () => {
    if (!projectName.trim()) {
      alert('Please enter a project name');
      return;
    }

    onSubmit(projectName.trim());
    setProjectName(''); // Reset for next time
  };

  const handleCancel = () => {
    setProjectName(''); // Reset on cancel
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>Create New Project</h2>

        <div className="form-group">
          <label>Project Name *</label>
          <input
            type="text"
            value={projectName}
            onChange={e => setProjectName(e.target.value)}
            placeholder="Enter project name"
            autoFocus
            onKeyDown={e => {
              if (e.key === 'Enter') {
                handleSubmit();
              } else if (e.key === 'Escape') {
                handleCancel();
              }
            }}
            required
          />
        </div>

        <div className="modal-actions">
          <button onClick={handleCancel}>Cancel</button>
          <button onClick={handleSubmit} className="primary">Create</button>
        </div>
      </div>
    </div>
  );
};
