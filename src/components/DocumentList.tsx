import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { FileConverter } from '../utils/fileConverters';
import { SupabaseService } from '../services/supabaseService';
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
    if (!currentProject) return;

    for (const file of files) {
      try {
        // Convert to text
        const content = await FileConverter.convertToText(file);

        // Generate document name
        const baseName = file.name.replace(/\.(docx|pdf)$/, '');
        const documentName = `${baseName}.txt`;

        // Save to Supabase
        const doc = await SupabaseService.createDocument(
          currentProject.id,
          documentName,
          content
        );
        
        addDocument(doc);
      } catch (error) {
        console.error('Failed to import file:', error);
        alert(`Failed to import ${file.name}`);
      }
    }
  };

  const handleNewDocument = async (name: string) => {
    if (!currentProject) return;

    try {
      const doc = await SupabaseService.createDocument(
        currentProject.id,
        name.endsWith('.txt') ? name : `${name}.txt`,
        ''
      );
      
      addDocument(doc);
      setCurrentDocument(doc);
    } catch (error) {
      console.error('Failed to create document:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
      alert(`Failed to create document: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
