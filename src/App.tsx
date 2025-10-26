import React, { useState } from 'react';
import { DocumentList } from './components/DocumentList';
import { Editor } from './components/Editor';
import { StatusBar } from './components/StatusBar';
import { ExportModal } from './components/ExportModal';
import { useStore } from './store/useStore';
import { useAutoSave } from './hooks/useAutoSave';
import { FileSystemService } from './services/fileSystem';
import './App.css';

function App() {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const currentProject = useStore(state => state.currentProject);
  const setCurrentProject = useStore(state => state.setCurrentProject);

  // Initialize auto-save
  useAutoSave(1000);

  const handleOpenProject = async () => {
    try {
      // Request directory access
      const projectName = prompt('Enter project name:');
      if (!projectName) return;

      const rootHandle = await window.showDirectoryPicker({
        mode: 'readwrite',
        startIn: 'downloads'
      });

      // Initialize project structure
      const projectHandle = await FileSystemService.initializeProjectStructure(
        rootHandle,
        projectName
      );

      // Set current project
      setCurrentProject({
        id: crypto.randomUUID(),
        name: projectName,
        directoryHandle: projectHandle,
        documents: [],
        createdAt: new Date()
      });

      // Load existing documents
      const documentNames = await FileSystemService.listDocuments(projectHandle);
      // TODO: Load documents into store

    } catch (error) {
      console.error('Failed to open project:', error);
      alert('Failed to open project. Please grant file system access.');
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Floc Editor</h1>
        <div className="header-actions">
          {!currentProject && (
            <button onClick={handleOpenProject}>Open/Create Project</button>
          )}
          {currentProject && (
            <>
              <span className="project-name">{currentProject.name}</span>
              <button onClick={() => setIsExportModalOpen(true)}>Export</button>
            </>
          )}
        </div>
      </header>

      {currentProject ? (
        <div className="app-content">
          <aside className="sidebar">
            <DocumentList />
          </aside>

          <main className="main-content">
            <StatusBar />
            <Editor />
          </main>
        </div>
      ) : (
        <div className="welcome-screen">
          <h2>Welcome to Floc Editor</h2>
          <p>Open or create a project to get started</p>
          <button onClick={handleOpenProject}>Open/Create Project</button>
        </div>
      )}

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
}

export default App;
