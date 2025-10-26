export class DocumentService {
  /**
   * Create a new document
   */
  static async createDocument(projectPath: string, name: string) {
    return await window.electronAPI.createDocument(projectPath, name);
  }

  /**
   * Delete a document
   */
  static async deleteDocument(projectPath: string, documentId: string) {
    return await window.electronAPI.deleteDocument(projectPath, documentId);
  }

  /**
   * Rename a document
   */
  static async renameDocument(projectPath: string, documentId: string, newName: string) {
    return await window.electronAPI.renameDocument(projectPath, documentId, newName);
  }

  /**
   * Load document content
   */
  static async loadDocument(projectPath: string, documentId: string) {
    return await window.electronAPI.loadDocument(projectPath, documentId);
  }

  /**
   * Save document content
   */
  static async saveDocument(projectPath: string, documentId: string, content: string) {
    return await window.electronAPI.saveDocument(projectPath, documentId, content);
  }

  /**
   * Import a file (DOCX or PDF)
   */
  static async importFile(projectPath: string): Promise<{ success: boolean; documentId?: string; error?: string }> {
    const result = await window.electronAPI.showOpenDialog({
      properties: ['openFile'],
      title: 'Import File',
      buttonLabel: 'Import',
      filters: [
        { name: 'Documents', extensions: ['docx', 'pdf'] },
        { name: 'Word Documents', extensions: ['docx'] },
        { name: 'PDF Files', extensions: ['pdf'] },
      ],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, error: 'Import canceled' };
    }

    return await window.electronAPI.importFile(projectPath, result.filePaths[0]);
  }
}
