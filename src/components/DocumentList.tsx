import React from 'react';
import { useStore } from '../store/useStore';
import { DocumentService } from '../services/documentService';

export const DocumentList: React.FC = () => {
  const documents = useStore(state => state.documents);
  const currentDocument = useStore(state => state.currentDocument);
  const setCurrentDocument = useStore(state => state.setCurrentDocument);
  const addDocument = useStore(state => state.addDocument);
  const currentProject = useStore(state => state.currentProject);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || !currentProject?.directoryHandle) return;

    for (const file of Array.from(files)) {
      try {
        const doc = await DocumentService.importFile(file, currentProject.directoryHandle);
        addDocument(doc);
      } catch (error) {
        console.error('Failed to import file:', error);
        alert(`Failed to import ${file.name}`);
      }
    }
  };

  const handleNewDocument = async () => {
    if (!currentProject?.directoryHandle) return;

    const name = prompt('Enter document name:');
    if (!name) return;

    try {
      const doc = await DocumentService.createNewDocument(
        currentProject.directoryHandle,
        name
      );
      addDocument(doc);
      setCurrentDocument(doc);
    } catch (error) {
      console.error('Failed to create document:', error);
      alert('Failed to create document');
    }
  };

  return (
    <div className="document-list">
      <div className="document-list-header">
        <h2>Documents</h2>
        <div className="document-actions">
          <button onClick={handleNewDocument}>New</button>
          <label htmlFor="file-upload" className="upload-button">
            Upload
          </label>
          <input
            id="file-upload"
            type="file"
            accept=".txt,.docx,.pdf"
            multiple
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </div>
      </div>

      <ul className="document-items">
        {documents.map(doc => (
          <li
            key={doc.id}
            className={currentDocument?.id === doc.id ? 'active' : ''}
            onClick={() => setCurrentDocument(doc)}
          >
            {doc.name}
          </li>
        ))}
      </ul>
    </div>
  );
};
