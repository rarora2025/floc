import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { DocumentService } from '../services/documentService';
import { NewDocumentModal } from './NewDocumentModal';
import { UploadModal } from './UploadModal';

export const DocumentList: React.FC = () => {
  const documents = useStore(state => state.documents);
  const currentDocument = useStore(state => state.currentDocument);
  const setCurrentDocument = useStore(state => state.setCurrentDocument);
  const addDocument = useStore(state => state.addDocument);
  const currentProject = useStore(state => state.currentProject);

  const [isNewDocModalOpen, setIsNewDocModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const handleFileUpload = async (files: File[]) => {
    if (!currentProject?.directoryHandle) return;

    for (const file of files) {
      try {
        const doc = await DocumentService.importFile(file, currentProject.directoryHandle);
        addDocument(doc);
      } catch (error) {
        console.error('Failed to import file:', error);
        alert(`Failed to import ${file.name}`);
      }
    }
  };

  const handleNewDocument = async (name: string) => {
    if (!currentProject?.directoryHandle) return;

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
    <>
      <div className="document-list">
        <div className="document-list-header">
          <h2>Documents</h2>
          <div className="document-actions">
            <button onClick={() => setIsNewDocModalOpen(true)}>New</button>
            <button onClick={() => setIsUploadModalOpen(true)}>Upload</button>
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

      <NewDocumentModal
        isOpen={isNewDocModalOpen}
        onClose={() => setIsNewDocModalOpen(false)}
        onCreate={handleNewDocument}
      />

      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUpload={handleFileUpload}
      />
    </>
  );
};
