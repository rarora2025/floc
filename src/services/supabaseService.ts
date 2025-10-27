import { supabase } from './supabaseClient';
import { Document, Project, Version, VersionMetadata } from '../types';

export class SupabaseService {
  /**
   * Get current user
   */
  static async getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return user;
  }

  /**
   * Sign up a new user
   */
  static async signUp(email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }

  /**
   * Sign in an existing user
   */
  static async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  /**
   * Sign out
   */
  static async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  /**
   * Create a new project
   */
  static async createProject(projectName: string, userId: string): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .insert({
        name: projectName,
        user_id: userId,
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      createdAt: new Date(data.created_at),
      documents: []
    };
  }

  /**
   * Get all projects for current user
   */
  static async getProjects(userId: string): Promise<Project[]> {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Load documents for each project
    const projectsWithDocs = await Promise.all(
      data.map(async (project) => {
        const documents = await this.getDocuments(project.id);
        return {
          id: project.id,
          name: project.name,
          createdAt: new Date(project.created_at),
          documents
        };
      })
    );

    return projectsWithDocs;
  }

  /**
   * Get project by ID
   */
  static async getProject(projectId: string): Promise<Project | null> {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (error || !data) return null;

    const documents = await this.getDocuments(projectId);

    return {
      id: data.id,
      name: data.name,
      createdAt: new Date(data.created_at),
      documents
    };
  }

  /**
   * Update project
   */
  static async updateProject(projectId: string, updates: { name?: string }) {
    const { error } = await supabase
      .from('projects')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', projectId);

    if (error) throw error;
  }

  /**
   * Delete project
   */
  static async deleteProject(projectId: string) {
    // Delete all documents first (versions will be cascade deleted)
    await supabase
      .from('documents')
      .delete()
      .eq('project_id', projectId);

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId);

    if (error) throw error;
  }

  /**
   * Create a new document
   */
  static async createDocument(projectId: string, name: string, content: string): Promise<Document> {
    const { data, error } = await supabase
      .from('documents')
      .insert({
        project_id: projectId,
        name,
        currentTXT: content,
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      content: data.currentTXT,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      path: `documents/${data.name}`
    };
  }

  /**
   * Get all documents in a project
   */
  static async getDocuments(projectId: string): Promise<Document[]> {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(doc => ({
      id: doc.id,
      name: doc.name,
      content: doc.currentTXT,
      createdAt: new Date(doc.created_at),
      updatedAt: new Date(doc.updated_at),
      path: `documents/${doc.name}`
    }));
  }

  /**
   * Get document by ID
   */
  static async getDocument(documentId: string): Promise<Document | null> {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (error || !data) return null;

    return {
      id: data.id,
      name: data.name,
      content: data.currentTXT,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      path: `documents/${data.name}`
    };
  }

  /**
   * Update document content
   */
  static async updateDocument(documentId: string, content: string) {
    const { error } = await supabase
      .from('documents')
      .update({
        currentTXT: content,
        updated_at: new Date().toISOString()
      })
      .eq('id', documentId);

    if (error) throw error;
  }

  /**
   * Delete document
   */
  static async deleteDocument(documentId: string) {
    // Versions will be cascade deleted due to foreign key constraint
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId);

    if (error) throw error;
  }

  /**
   * Add a version to document's version history
   * Each version is stored as a separate row with JSONB data
   */
  static async addVersionToHistory(documentId: string, version: Version): Promise<void> {
    // Convert version to metadata JSONB
    const versionMetadata = {
      id: version.id,
      documentId: version.documentId,
      timestamp: version.timestamp.toISOString(),
      type: version.type,
      content: version.content,
      forwardDiff: version.forwardDiff,
      baseVersionId: version.baseVersionId,
      summary: version.summary,
      changeCount: version.changeCount
    };

    // Insert as a new row
    const { error } = await supabase
      .from('versions')
      .insert({
        document_id: documentId,
        version_data: versionMetadata
      });

    if (error) throw error;
  }

  /**
   * Get all versions for a document
   * Each version is a separate row with JSONB data
   */
  static async getVersions(documentId: string): Promise<Version[]> {
    const { data, error } = await supabase
      .from('versions')
      .select('id, version_data, created_at')
      .eq('document_id', documentId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map(row => {
      const meta = row.version_data as VersionMetadata;
      return {
        id: meta.id,
        documentId: meta.documentId,
        timestamp: new Date(meta.timestamp),
        type: meta.type,
        content: meta.content,
        forwardDiff: meta.forwardDiff,
        baseVersionId: meta.baseVersionId,
        summary: meta.summary,
        changeCount: meta.changeCount
      };
    });
  }

  /**
   * Get document's version history as metadata
   */
  static async getVersionHistory(documentId: string): Promise<VersionMetadata[]> {
    const { data, error } = await supabase
      .from('versions')
      .select('version_data')
      .eq('document_id', documentId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(row => row.version_data as VersionMetadata);
  }

  /**
   * Delete all versions for a document
   */
  static async deleteVersions(documentId: string): Promise<void> {
    const { error } = await supabase
      .from('versions')
      .delete()
      .eq('document_id', documentId);

    if (error) throw error;
  }
}

