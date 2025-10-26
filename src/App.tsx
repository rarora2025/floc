import React from 'react';
import { useStore } from './store/useStore';

function App() {
  const currentProject = useStore((state) => state.currentProject);

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#1e1e1e',
      color: '#d4d4d4'
    }}>
      <header style={{
        padding: '16px',
        borderBottom: '1px solid #333',
        backgroundColor: '#252526'
      }}>
        <h1 style={{ fontSize: '20px', fontWeight: '600' }}>Floc - Academic Text Editor</h1>
      </header>
      <main style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        {!currentProject ? (
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ marginBottom: '16px' }}>Welcome to Floc</h2>
            <p>Create a new project or open an existing one to get started.</p>
          </div>
        ) : (
          <div>
            <p>Project: {currentProject.name}</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
