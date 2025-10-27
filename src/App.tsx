import { useState, useEffect } from 'react';
import { DocumentList } from './components/DocumentList';
import { Editor } from './components/Editor';
import { StatusBar } from './components/StatusBar';
import { ExportModal } from './components/ExportModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { VersionHistory } from './components/VersionHistory';
import { Auth } from './components/Auth';
import { ProjectList } from './components/ProjectList';
import { useStore } from './store/useStore';
import { useAutoSave } from './hooks/useAutoSave';
import { SupabaseService } from './services/supabaseService';
import { Project } from './types';
import './App.css';
import { supabase } from './services/supabaseClient';

type AppState = 'auth' | 'project-list' | 'project-view';

function App() {
  const [appState, setAppState] = useState<AppState>('auth');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  
  const setStoreProject = useStore(state => state.setCurrentProject);
  const setSaveStatus = useStore(state => state.setSaveStatus);

  // Initialize auto-save (10 seconds debounce for version snapshots)
  useAutoSave(10000);

  // Check if user is authenticated
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await SupabaseService.getCurrentUser();
        if (user) {
          setAppState('project-list');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      }
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setAppState('auth');
        setCurrentProject(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAuthSuccess = () => {
    setAppState('project-list');
  };

  const handleSelectProject = async (project: Project) => {
    try {
      const fullProject = await SupabaseService.getProject(project.id);
      if (fullProject) {
        setCurrentProject(fullProject);
        setStoreProject(fullProject);
        setAppState('project-view');
        
        // Load documents into store
        const addDocument = useStore.getState().addDocument;
        fullProject.documents.forEach(doc => addDocument(doc));
      }
    } catch (error) {
      console.error('Failed to load project:', error);
      alert('Failed to load project');
    }
  };

  const handleCreateProject = async (projectName: string) => {
    setIsCreateProjectModalOpen(false);

    try {
      const user = await SupabaseService.getCurrentUser();
      if (!user) {
        alert('You must be logged in to create a project');
        return;
      }

      const project = await SupabaseService.createProject(projectName, user.id);
      
      // Load the full project with empty documents
      const fullProject = await SupabaseService.getProject(project.id);
      if (fullProject) {
        setCurrentProject(fullProject);
        setStoreProject(fullProject);
        setAppState('project-view');
      }
    } catch (error) {
      console.error('Failed to create project:', error);
      alert('Failed to create project');
    }
  };

  const handleBackToProjects = () => {
    useStore.getState().setCurrentDocument(null);
    useStore.getState().documents.length = 0;
    useStore.setState({ documents: [] });
    setCurrentProject(null);
    setStoreProject(null);
    setAppState('project-list');
  };

  if (appState === 'auth') {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  if (appState === 'project-list') {
    return (
      <>
        <ProjectList
          onSelectProject={handleSelectProject}
          onCreateProject={() => setIsCreateProjectModalOpen(true)}
        />
        <CreateProjectModal
          isOpen={isCreateProjectModalOpen}
          onClose={() => setIsCreateProjectModalOpen(false)}
          onSubmit={handleCreateProject}
        />
      </>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Floc Editor</h1>
        <div className="header-actions">
          {currentProject && (
            <>
              <span className="project-name">{currentProject.name}</span>
              <button onClick={handleBackToProjects}>Back to Projects</button>
              <button onClick={() => setIsExportModalOpen(true)}>Export</button>
            </>
          )}
        </div>
      </header>

      <div className="app-content">
        <aside className="sidebar">
          <DocumentList />
        </aside>

        <main className="main-content">
          <StatusBar />
          <Editor />
        </main>
      </div>

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />

      <VersionHistory />
    </div>
  );
}

export default App;
