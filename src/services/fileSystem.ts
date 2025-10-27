export class FileSystemService {
  /**
   * Request access to Downloads directory or let user choose location
   */
  static async requestProjectDirectory(): Promise<FileSystemDirectoryHandle> {
    // Request directory picker from user
    const dirHandle = await window.showDirectoryPicker({
      mode: 'readwrite',
      startIn: 'downloads'
    });

    return dirHandle;
  }

  /**
   * Create project directory structure
   */
  static async initializeProjectStructure(
    rootHandle: FileSystemDirectoryHandle,
    projectName: string
  ): Promise<FileSystemDirectoryHandle> {
    // Create project_[name] directory
    const projectDir = await rootHandle.getDirectoryHandle(
      `project_${projectName}`,
      { create: true }
    );

    // Create subdirectories
    await projectDir.getDirectoryHandle('documents', { create: true });
    await projectDir.getDirectoryHandle('versions', { create: true });

    // Create metadata.json
    const metadataFile = await projectDir.getFileHandle('metadata.json', { create: true });
    const writable = await metadataFile.createWritable();
    await writable.write(JSON.stringify({
      name: projectName,
      createdAt: new Date().toISOString(),
      documents: []
    }, null, 2));
    await writable.close();

    return projectDir;
  }

  /**
   * Save document to file system
   */
  static async saveDocument(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string,
    content: string
  ): Promise<void> {
    const docsDir = await projectHandle.getDirectoryHandle('documents');
    const fileHandle = await docsDir.getFileHandle(documentName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  /**
   * Load document from file system
   */
  static async loadDocument(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string
  ): Promise<string> {
    const docsDir = await projectHandle.getDirectoryHandle('documents');
    const fileHandle = await docsDir.getFileHandle(documentName);
    const file = await fileHandle.getFile();
    return await file.text();
  }

  /**
   * List all documents in project
   */
  static async listDocuments(
    projectHandle: FileSystemDirectoryHandle
  ): Promise<string[]> {
    const docsDir = await projectHandle.getDirectoryHandle('documents');
    const documents: string[] = [];

    for await (const entry of docsDir.values()) {
      if (entry.kind === 'file') {
        documents.push(entry.name);
      }
    }

    return documents;
  }

  /**
   * Save version with forward diff (JSON format)
   */
  static async saveVersion(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string,
    versionData: {
      id: string;
      documentId: string;
      timestamp: string;
      type: 'snapshot' | 'diff';
      content?: string;
      forwardDiff?: string;
      baseVersionId?: string;
      summary?: string;
      changeCount?: number;
    }
  ): Promise<void> {
    const versionsDir = await projectHandle.getDirectoryHandle('versions');
    const fileName = `${documentName.replace('.txt', '')}_v${versionData.id}.json`;
    const fileHandle = await versionsDir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(versionData, null, 2));
    await writable.close();
  }

  /**
   * Load a specific version from file system
   */
  static async loadVersion(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string,
    versionId: string
  ): Promise<any> {
    const versionsDir = await projectHandle.getDirectoryHandle('versions');
    const fileName = `${documentName.replace('.txt', '')}_v${versionId}.json`;
    const fileHandle = await versionsDir.getFileHandle(fileName);
    const file = await fileHandle.getFile();
    const content = await file.text();
    return JSON.parse(content);
  }

  /**
   * List all versions for a specific document
   */
  static async listVersions(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string
  ): Promise<any[]> {
    const versionsDir = await projectHandle.getDirectoryHandle('versions');
    const versions: any[] = [];
    const baseName = documentName.replace('.txt', '');

    for await (const entry of versionsDir.values()) {
      if (entry.kind === 'file' && entry.name.startsWith(`${baseName}_v`)) {
        try {
          const fileHandle = await versionsDir.getFileHandle(entry.name);
          const file = await fileHandle.getFile();
          const content = await file.text();
          versions.push(JSON.parse(content));
        } catch (error) {
          console.error(`Failed to load version ${entry.name}:`, error);
        }
      }
    }

    return versions;
  }

  /**
   * Validate that a directory has the required project structure
   */
  static async validateProjectStructure(
    projectHandle: FileSystemDirectoryHandle
  ): Promise<boolean> {
    try {
      // Check for documents/ directory
      await projectHandle.getDirectoryHandle('documents');

      // Check for versions/ directory
      await projectHandle.getDirectoryHandle('versions');

      // Check for metadata.json file
      await projectHandle.getFileHandle('metadata.json');

      return true;
    } catch (error) {
      return false;
    }
  }
}
