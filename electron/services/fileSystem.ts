import fs from 'fs/promises';
import path from 'path';
import { app } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import { ProjectMetadata, DocumentMetadata } from '../../src/types';

export class FileSystemService {
  /**
   * Get default project location based on platform
   */
  static getDefaultProjectLocation(): string {
    return path.join(app.getPath('documents'), 'Floc Projects');
  }

  /**
   * Create a new project directory structure
   */
  static async createProject(name: string, location: string): Promise<{ success: boolean; projectPath?: string; error?: string }> {
    try {
      const projectPath = path.join(location, name);

      // Check if project already exists
      try {
        await fs.access(projectPath);
        return { success: false, error: 'Project already exists at this location' };
      } catch {
        // Project doesn't exist, continue
      }

      // Create project directory structure
      await fs.mkdir(projectPath, { recursive: true });
      await fs.mkdir(path.join(projectPath, 'documents'), { recursive: true });
      await fs.mkdir(path.join(projectPath, '.history'), { recursive: true });
      await fs.mkdir(path.join(projectPath, '.git'), { recursive: true });

      // Create project metadata
      const metadata: ProjectMetadata = {
        id: uuidv4(),
        name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        documents: [],
      };

      await fs.writeFile(
        path.join(projectPath, 'project.json'),
        JSON.stringify(metadata, null, 2),
        'utf-8'
      );

      // Initialize git repository
      const simpleGit = (await import('simple-git')).default;
      const git = simpleGit(projectPath);
      await git.init();
      await git.addConfig('user.name', 'Floc User');
      await git.addConfig('user.email', 'user@floc.local');

      // Create initial .gitignore
      await fs.writeFile(
        path.join(projectPath, '.gitignore'),
        'node_modules/\n.DS_Store\n',
        'utf-8'
      );

      await git.add('.gitignore');
      await git.add('project.json');
      await git.commit('Initial project setup');

      return { success: true, projectPath };
    } catch (error) {
      console.error('Error creating project:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Load project metadata from disk
   */
  static async loadProject(projectPath: string): Promise<{ success: boolean; project?: ProjectMetadata; error?: string }> {
    try {
      const metadataPath = path.join(projectPath, 'project.json');
      const metadataContent = await fs.readFile(metadataPath, 'utf-8');
      const project: ProjectMetadata = JSON.parse(metadataContent);

      return { success: true, project };
    } catch (error) {
      console.error('Error loading project:', error);
      return { success: false, error: 'Failed to load project. The project file may be corrupted.' };
    }
  }

  /**
   * Update project metadata on disk
   */
  static async saveProjectMetadata(projectPath: string, metadata: ProjectMetadata): Promise<void> {
    metadata.updatedAt = new Date().toISOString();
    await fs.writeFile(
      path.join(projectPath, 'project.json'),
      JSON.stringify(metadata, null, 2),
      'utf-8'
    );
  }

  /**
   * Create a new document
   */
  static async createDocument(projectPath: string, name: string): Promise<{ success: boolean; documentId?: string; error?: string }> {
    try {
      const { project } = await this.loadProject(projectPath);
      if (!project) {
        return { success: false, error: 'Project not found' };
      }

      const documentId = uuidv4();
      const filename = `${documentId}.txt`;
      const documentPath = path.join(projectPath, 'documents', filename);

      // Create empty document file
      await fs.writeFile(documentPath, '', 'utf-8');

      // Update project metadata
      const docMetadata: DocumentMetadata = {
        id: documentId,
        name,
        filename,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      project.documents.push(docMetadata);
      await this.saveProjectMetadata(projectPath, project);

      // Commit to git
      const simpleGit = (await import('simple-git')).default;
      const git = simpleGit(projectPath);
      await git.add(['project.json', `documents/${filename}`]);
      await git.commit(`Create document: ${name}`);

      return { success: true, documentId };
    } catch (error) {
      console.error('Error creating document:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Delete a document
   */
  static async deleteDocument(projectPath: string, documentId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { project } = await this.loadProject(projectPath);
      if (!project) {
        return { success: false, error: 'Project not found' };
      }

      const docIndex = project.documents.findIndex((d) => d.id === documentId);
      if (docIndex === -1) {
        return { success: false, error: 'Document not found' };
      }

      const document = project.documents[docIndex];
      const documentPath = path.join(projectPath, 'documents', document.filename);

      // Delete file
      await fs.unlink(documentPath);

      // Update project metadata
      project.documents.splice(docIndex, 1);
      await this.saveProjectMetadata(projectPath, project);

      // Commit to git
      const simpleGit = (await import('simple-git')).default;
      const git = simpleGit(projectPath);
      await git.add('project.json');
      await git.commit(`Delete document: ${document.name}`);

      return { success: true };
    } catch (error) {
      console.error('Error deleting document:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Rename a document
   */
  static async renameDocument(projectPath: string, documentId: string, newName: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { project } = await this.loadProject(projectPath);
      if (!project) {
        return { success: false, error: 'Project not found' };
      }

      const document = project.documents.find((d) => d.id === documentId);
      if (!document) {
        return { success: false, error: 'Document not found' };
      }

      const oldName = document.name;
      document.name = newName;
      document.updatedAt = new Date().toISOString();

      await this.saveProjectMetadata(projectPath, project);

      // Commit to git
      const simpleGit = (await import('simple-git')).default;
      const git = simpleGit(projectPath);
      await git.add('project.json');
      await git.commit(`Rename document: "${oldName}" → "${newName}"`);

      return { success: true };
    } catch (error) {
      console.error('Error renaming document:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Load document content
   */
  static async loadDocument(projectPath: string, documentId: string): Promise<{ success: boolean; content?: string; error?: string }> {
    try {
      const { project } = await this.loadProject(projectPath);
      if (!project) {
        return { success: false, error: 'Project not found' };
      }

      const document = project.documents.find((d) => d.id === documentId);
      if (!document) {
        return { success: false, error: 'Document not found' };
      }

      const documentPath = path.join(projectPath, 'documents', document.filename);
      const content = await fs.readFile(documentPath, 'utf-8');

      return { success: true, content };
    } catch (error) {
      console.error('Error loading document:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Save document content
   */
  static async saveDocument(projectPath: string, documentId: string, content: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { project } = await this.loadProject(projectPath);
      if (!project) {
        return { success: false, error: 'Project not found' };
      }

      const document = project.documents.find((d) => d.id === documentId);
      if (!document) {
        return { success: false, error: 'Document not found' };
      }

      const documentPath = path.join(projectPath, 'documents', document.filename);
      await fs.writeFile(documentPath, content, 'utf-8');

      // Update document metadata
      document.updatedAt = new Date().toISOString();
      await this.saveProjectMetadata(projectPath, project);

      // Commit to git (create version history)
      const simpleGit = (await import('simple-git')).default;
      const git = simpleGit(projectPath);
      await git.add(['project.json', `documents/${document.filename}`]);
      await git.commit(`Update document: ${document.name}`);

      return { success: true };
    } catch (error) {
      console.error('Error saving document:', error);
      return { success: false, error: (error as Error).message };
    }
  }
}
