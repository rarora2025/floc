import fs from 'fs/promises';
import path from 'path';
import mammoth from 'mammoth';
import { FileSystemService } from './fileSystem.js';

// Dynamic import for pdf-parse to handle ESM/CommonJS compatibility
async function parsePdf(buffer: Buffer): Promise<any> {
  const pdfParse = await import('pdf-parse');
  return (pdfParse.default || pdfParse)(buffer);
}

export class FileImportService {
  /**
   * Import a file (DOCX or PDF) and create a new document
   */
  static async importFile(projectPath: string, filePath: string): Promise<{ success: boolean; documentId?: string; error?: string }> {
    try {
      const ext = path.extname(filePath).toLowerCase();
      let content = '';
      let name = path.basename(filePath, ext);

      // Extract text based on file type
      if (ext === '.docx') {
        content = await this.extractDocx(filePath);
      } else if (ext === '.pdf') {
        content = await this.extractPdf(filePath);
      } else {
        return { success: false, error: 'Unsupported file format. Only DOCX and PDF are supported.' };
      }

      // Create a new document with the extracted content
      const result = await FileSystemService.createDocument(projectPath, name);
      if (!result.success || !result.documentId) {
        return result;
      }

      // Save the imported content
      const saveResult = await FileSystemService.saveDocument(projectPath, result.documentId, content);
      if (!saveResult.success) {
        return { success: false, error: saveResult.error };
      }

      return { success: true, documentId: result.documentId };
    } catch (error) {
      console.error('Error importing file:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  /**
   * Extract plain text from DOCX file
   */
  private static async extractDocx(filePath: string): Promise<string> {
    try {
      const buffer = await fs.readFile(filePath);
      const result = await mammoth.extractRawText({ buffer });

      if (result.messages.length > 0) {
        console.warn('Mammoth conversion warnings:', result.messages);
      }

      return result.value;
    } catch (error) {
      console.error('Error extracting DOCX:', error);
      throw new Error('Failed to extract text from DOCX file. The file may be corrupted or in an unsupported format.');
    }
  }

  /**
   * Extract plain text from PDF file
   */
  private static async extractPdf(filePath: string): Promise<string> {
    try {
      const buffer = await fs.readFile(filePath);
      const data = await parsePdf(buffer);

      if (!data.text || data.text.trim().length === 0) {
        throw new Error('No text could be extracted. This PDF may be scanned or image-based.');
      }

      return data.text;
    } catch (error) {
      console.error('Error extracting PDF:', error);
      if ((error as Error).message.includes('No text could be extracted')) {
        throw error;
      }
      throw new Error('Failed to extract text from PDF file. The file may be corrupted, encrypted, or contain only images.');
    }
  }
}
