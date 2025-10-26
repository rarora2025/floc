import { Document } from '../types';
import { FileConverter } from '../utils/fileConverters';
import { FileSystemService } from './fileSystem';

export class DocumentService {
  /**
   * Import file and convert to document
   */
  static async importFile(
    file: File,
    projectHandle: FileSystemDirectoryHandle
  ): Promise<Document> {
    // Convert to text
    const content = await FileConverter.convertToText(file);

    // Generate document name
    const baseName = file.name.replace(/\.(docx|pdf)$/, '');
    const documentName = `${baseName}.txt`;

    // Save to file system
    await FileSystemService.saveDocument(projectHandle, documentName, content);

    // Create document object
    const doc: Document = {
      id: crypto.randomUUID(),
      name: documentName,
      content,
      createdAt: new Date(),
      updatedAt: new Date(),
      path: `documents/${documentName}`
    };

    return doc;
  }

  /**
   * Create new blank document
   */
  static async createNewDocument(
    projectHandle: FileSystemDirectoryHandle,
    name: string
  ): Promise<Document> {
    const documentName = name.endsWith('.txt') ? name : `${name}.txt`;
    const content = '';

    // Save to file system
    await FileSystemService.saveDocument(projectHandle, documentName, content);

    const doc: Document = {
      id: crypto.randomUUID(),
      name: documentName,
      content,
      createdAt: new Date(),
      updatedAt: new Date(),
      path: `documents/${documentName}`
    };

    return doc;
  }
}
