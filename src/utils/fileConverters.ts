import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export class FileConverter {
  /**
   * Convert .docx to plain text
   */
  static async docxToText(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }

  /**
   * Convert PDF to plain text with layout preservation
   */
  static async pdfToText(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    const pageTexts: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = this.reconstructLayout(textContent);
      pageTexts.push(pageText);
    }

    return pageTexts.join('\n\n');
  }

  /**
   * Reconstruct text layout from PDF text content items
   * Uses position metadata to preserve visual structure
   */
  private static reconstructLayout(textContent: any): string {
    interface TextItem {
      str: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }

    // Extract text items with position data
    const items: TextItem[] = textContent.items
      .filter((item: any) => item.str.trim().length > 0)
      .map((item: any) => ({
        str: item.str,
        x: item.transform[4], // X position
        y: item.transform[5], // Y position
        width: item.width,
        height: item.height,
      }));

    if (items.length === 0) return '';

    // Sort by Y position (top to bottom), then X position (left to right)
    // Note: PDF coordinates have Y increasing upward, so we sort descending
    items.sort((a, b) => {
      const yDiff = b.y - a.y;
      // If on same line (within height threshold), sort by X
      if (Math.abs(yDiff) < Math.max(a.height, b.height) * 0.5) {
        return a.x - b.x;
      }
      return yDiff;
    });

    // Group items into lines based on Y position
    const lines: TextItem[][] = [];
    let currentLine: TextItem[] = [];
    let lastY = items[0].y;

    for (const item of items) {
      // Check if this item is on a new line
      const yDiff = Math.abs(item.y - lastY);
      const heightThreshold = Math.max(item.height,
        currentLine.length > 0 ? currentLine[0].height : item.height) * 0.5;

      if (yDiff > heightThreshold && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = [item];
        lastY = item.y;
      } else {
        currentLine.push(item);
        // Update lastY to average for the line
        if (currentLine.length === 1) {
          lastY = item.y;
        }
      }
    }

    // Don't forget the last line
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }

    // Reconstruct text with spacing
    const result: string[] = [];
    let previousY = lines[0]?.[0]?.y ?? 0;

    for (const line of lines) {
      if (line.length === 0) continue;

      // Check if we need to add extra newlines for vertical spacing
      const currentY = line[0].y;
      const yDiff = Math.abs(previousY - currentY);
      const avgHeight = line[0].height;

      // Add extra newline for paragraph breaks (spacing > 1.5x line height)
      if (yDiff > avgHeight * 1.5 && result.length > 0) {
        result.push('');
      }

      // Sort items in line by X position
      line.sort((a, b) => a.x - b.x);

      // Build the line with horizontal spacing
      let lineText = '';
      let lastX = line[0].x;

      for (let i = 0; i < line.length; i++) {
        const item = line[i];

        if (i > 0) {
          const xGap = item.x - (lastX + line[i - 1].width);
          // Average character width (approximate)
          const avgCharWidth = line[i - 1].width / Math.max(line[i - 1].str.length, 1);

          // Add spaces if there's a significant gap (more than 1 character width)
          if (xGap > avgCharWidth * 1.5) {
            const numSpaces = Math.max(1, Math.round(xGap / avgCharWidth));
            lineText += ' '.repeat(Math.min(numSpaces, 10)); // Cap at 10 spaces
          } else if (!item.str.startsWith(' ') && !lineText.endsWith(' ')) {
            // Add single space if text items don't already have spacing
            lineText += ' ';
          }
        }

        lineText += item.str;
        lastX = item.x;
      }

      result.push(lineText.trim());
      previousY = currentY;
    }

    return result.join('\n');
  }

  /**
   * Convert uploaded file based on type
   */
  static async convertToText(file: File): Promise<string> {
    const extension = file.name.split('.').pop()?.toLowerCase();

    switch (extension) {
      case 'docx':
        return await this.docxToText(file);
      case 'pdf':
        return await this.pdfToText(file);
      case 'txt':
        return await file.text();
      default:
        throw new Error(`Unsupported file type: ${extension}`);
    }
  }
}
