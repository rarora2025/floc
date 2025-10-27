import { useState } from 'react';
import { DocumentList } from './components/DocumentList';
import { Editor } from './components/Editor';
import { StatusBar } from './components/StatusBar';
import { ExportModal } from './components/ExportModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { VersionHistory } from './components/VersionHistory';
import { useStore } from './store/useStore';
import { useAutoSave } from './hooks/useAutoSave';
import { FileSystemService } from './services/fileSystem';
import './App.css';

function App() {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const currentProject = useStore(state => state.currentProject);
  const setCurrentProject = useStore(state => state.setCurrentProject);

  // Initialize auto-save
  useAutoSave(10000);

  const handleCreateProjectClick = () => {
    setIsCreateProjectModalOpen(true);
  };

  const handleCreateProject = async (projectName: string) => {
    setIsCreateProjectModalOpen(false);

    try {
      // Request directory access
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

      // Load existing documents (will be empty for new projects)
      const documentNames = await FileSystemService.listDocuments(projectHandle);
      const addDocument = useStore.getState().addDocument;

      for (const documentName of documentNames) {
        const content = await FileSystemService.loadDocument(projectHandle, documentName);
        const document = {
          id: crypto.randomUUID(),
          name: documentName,
          content,
          createdAt: new Date(),
          updatedAt: new Date(),
          path: `documents/${documentName}`
        };
        addDocument(document);
      }

    } catch (error) {
      console.error('Failed to create project:', error);
      alert('Failed to create project. Please grant file system access.');
    }
  };

  const handleOpenProject = async () => {
    try {
      // Request user to select project directory
      const projectHandle = await window.showDirectoryPicker({
        mode: 'readwrite',
        startIn: 'downloads'
      });

      // Validate project structure
      const isValid = await FileSystemService.validateProjectStructure(projectHandle);
      if (!isValid) {
        alert('Invalid project folder. The selected folder must contain documents/, versions/, and metadata.json');
        return;
      }

      // Read metadata to get project name
      const metadataFile = await projectHandle.getFileHandle('metadata.json');
      const file = await metadataFile.getFile();
      const metadata = JSON.parse(await file.text());

      // Set current project
      setCurrentProject({
        id: crypto.randomUUID(),
        name: metadata.name,
        directoryHandle: projectHandle,
        documents: [],
        createdAt: new Date(metadata.createdAt)
      });

      // Load existing documents
      const documentNames = await FileSystemService.listDocuments(projectHandle);
      const addDocument = useStore.getState().addDocument;

      for (const documentName of documentNames) {
        const content = await FileSystemService.loadDocument(projectHandle, documentName);
        const document = {
          id: crypto.randomUUID(),
          name: documentName,
          content,
          createdAt: new Date(), // We don't have original creation date, using current
          updatedAt: new Date(),
          path: `documents/${documentName}`
        };
        addDocument(document);
      }

    } catch (error) {
      console.error('Failed to open project:', error);
      alert('Failed to open project. Please ensure you selected a valid project folder.');
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Floc Editor</h1>
        <div className="header-actions">
          {!currentProject && (
            <>
              <button onClick={handleCreateProjectClick}>Create New Project</button>
              <button onClick={handleOpenProject}>Open Project</button>
            </>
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
          <h2>welcome to floc</h2>
          <ol>
            <li>If you haven't made one already, create a folder called floc in your Downloads or Documents</li>
            <li>Select and gave permission to this folder, your projects will be saved inside</li>
          </ol>
          <div className="welcome-actions">
            <button onClick={handleCreateProjectClick}>Create New Project</button>
            <button onClick={handleOpenProject}>Open Project</button>
          </div>
        </div>
      )}

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />

      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onSubmit={handleCreateProject}
      />

      <VersionHistory />
    </div>
  );
}

export default App;
