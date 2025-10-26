import jsPDF from 'jspdf';
import { ExportMetadata } from '../types';

export class ExportService {
  /**
   * Export document in MLA format
   */
  static exportMLA(content: string, metadata: ExportMetadata): void {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'in',
      format: 'letter'
    });

    // Set font
    doc.setFont('times', 'normal');
    doc.setFontSize(12);

    const margin = 1;
    const pageWidth = 8.5;
    const pageHeight = 11;
    const textWidth = pageWidth - (margin * 2);
    let y = margin;

    // MLA Header (top left)
    doc.text(metadata.authorName, margin, y);
    y += 0.5; // Double spacing
    doc.text(metadata.professorName, margin, y);
    y += 0.5;
    doc.text(metadata.courseName, margin, y);
    y += 0.5;
    doc.text(metadata.date, margin, y);
    y += 0.5;

    // Title (centered)
    doc.text(metadata.title, pageWidth / 2, y, { align: 'center' });
    y += 0.5;

    // Body text (double-spaced)
    const lines = doc.splitTextToSize(content, textWidth);
    lines.forEach((line: string) => {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 0.25; // Double spacing (12pt font * 2 = 24pt = 0.25in approximately)
    });

    // Add page numbers with last name (top right)
    const pageCount = (doc as any).internal.getNumberOfPages();
    const lastName = metadata.authorName.split(' ').pop() || '';

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.text(`${lastName} ${i}`, pageWidth - margin, 0.5, { align: 'right' });
    }

    // Save
    doc.save(`${metadata.title}_MLA.pdf`);
  }

  /**
   * Export document in Chicago format
   */
  static exportChicago(content: string, metadata: ExportMetadata): void {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'in',
      format: 'letter'
    });

    doc.setFont('times', 'normal');
    doc.setFontSize(12);

    const margin = 1;
    const pageWidth = 8.5;
    const pageHeight = 11;
    const textWidth = pageWidth - (margin * 2);

    // Title Page
    let y = pageHeight / 3;
    doc.setFontSize(14);
    doc.text(metadata.title, pageWidth / 2, y, { align: 'center' });
    y += 1;

    doc.setFontSize(12);
    doc.text(`By ${metadata.authorName}`, pageWidth / 2, y, { align: 'center' });
    y += 1;

    doc.text(metadata.courseName, pageWidth / 2, y, { align: 'center' });
    y += 0.5;
    doc.text(metadata.professorName, pageWidth / 2, y, { align: 'center' });
    y += 0.5;
    doc.text(metadata.date, pageWidth / 2, y, { align: 'center' });

    // Add new page for content
    doc.addPage();
    y = margin;

    // Body text (double-spaced)
    const lines = doc.splitTextToSize(content, textWidth);
    lines.forEach((line: string) => {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 0.25; // Double spacing
    });

    // Add page numbers (centered at bottom, starting from page 2)
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 2; i <= pageCount; i++) {
      doc.setPage(i);
      doc.text(`${i - 1}`, pageWidth / 2, pageHeight - 0.5, { align: 'center' });
    }

    // Save
    doc.save(`${metadata.title}_Chicago.pdf`);
  }

  /**
   * Export based on selected format
   */
  static export(content: string, metadata: ExportMetadata): void {
    if (metadata.format === 'MLA') {
      this.exportMLA(content, metadata);
    } else {
      this.exportChicago(content, metadata);
    }
  }
}
