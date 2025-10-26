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
   * Save version snapshot
   */
  static async saveVersion(
    projectHandle: FileSystemDirectoryHandle,
    documentName: string,
    content: string,
    versionTimestamp: string
  ): Promise<void> {
    const versionsDir = await projectHandle.getDirectoryHandle('versions');
    const fileName = `${documentName.replace('.txt', '')}_v${versionTimestamp}.txt`;
    const fileHandle = await versionsDir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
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
