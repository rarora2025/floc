# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Floc is a React-based web application for editing documents with version control, auto-save functionality, and academic formatting export capabilities (MLA/Chicago). It's designed for students and writers who need to manage research papers and export them in proper academic formats.

## Development Commands

```bash
# Start development server (default: http://localhost:5173)
npm run dev

# Type-check and build for production
npm run build

# Preview production build
npm run preview
```

## Technology Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5
- **State Management**: Zustand
- **Text Editor**: CodeMirror 6
- **PDF Export**: jsPDF
- **File Conversion**:
  - mammoth.js for .docx parsing
  - pdfjs-dist for PDF text extraction
- **Storage**: File System Access API (browser-based local file access)

## Architecture

### State Management (Zustand)

The application uses a single Zustand store ([src/store/useStore.ts](src/store/useStore.ts)) that manages:
- **Project state**: Current project and directory handle
- **Document state**: All documents, current document, CRUD operations
- **Save status**: Tracking save state (idle/saving/saved/error)
- **Version history**: Snapshots of document versions

### Service Layer

Services handle all business logic and external interactions:

- **[FileSystemService](src/services/fileSystem.ts)**: Manages File System Access API operations
  - Creates project directory structure: `project_[name]/documents/`, `project_[name]/versions/`, `metadata.json`
  - Handles document save/load operations
  - Manages version snapshots

- **[DocumentService](src/services/documentService.ts)**: Document creation and import
  - Converts uploaded files (.docx, .pdf) to plain text
  - Creates new blank documents

- **[ExportService](src/services/exportService.ts)**: PDF generation with academic formatting
  - MLA format: Header with author/professor/course/date, last name + page number headers
  - Chicago format: Title page, centered page numbers starting from page 2
  - Both use Times New Roman 12pt, double-spacing, 1-inch margins

### Components

- **[Editor](src/components/Editor.tsx)**: CodeMirror 6 integration with line numbers and update listeners
- **[DocumentList](src/components/DocumentList.tsx)**: Sidebar showing all documents, handles file upload and new document creation
- **[StatusBar](src/components/StatusBar.tsx)**: Displays save status and timestamp
- **[ExportModal](src/components/ExportModal.tsx)**: Collects metadata for PDF export

### Custom Hooks

- **[useAutoSave](src/hooks/useAutoSave.ts)**: Auto-saves with 1000ms debounce, creates version snapshots on each save

## Important Implementation Details

### File System Access API

- **Browser Requirements**: Chrome/Edge 86+, Safari 15.2+
- Users must grant permission via `showDirectoryPicker()` on project creation
- Directory handles are stored in Zustand but lost on page refresh (requires re-permission)
- All file operations are async and may throw if permission is denied

### Project Directory Structure

```
project_[name]/
├── documents/
│   ├── doc1.txt
│   └── doc2.txt
├── versions/
│   ├── doc1_v1234567890.txt
│   └── doc1_v1234567891.txt
└── metadata.json
```

### Auto-Save Behavior

- Triggered on document content change with 1000ms debounce
- Status transitions: idle → saving → saved/error
- Creates version snapshot with timestamp on each successful save
- Version filenames use Unix timestamp: `documentname_v[timestamp].txt`

### Document Workflow

1. User selects/creates project → requests directory access
2. User uploads file (.docx/.pdf) or creates new document
3. File is converted to plain text and saved in `documents/` folder
4. CodeMirror editor displays content with line numbers
5. Changes trigger auto-save which updates both the document and creates a version
6. User can export to PDF with MLA or Chicago formatting

## TypeScript Configuration

- **Target**: ES2020
- **Strict mode**: Enabled
- **Module resolution**: Bundler mode (Vite-optimized)
- Unused locals/parameters are errors
- No emit (Vite handles compilation)

## Known Limitations & TODOs

- Loading existing documents on project open is not yet implemented (see [App.tsx:47](src/App.tsx#L47))
- No version history UI panel (versions are saved but not displayed)
- File System Access API permission is not persisted across page refreshes
- No search/replace functionality
- No word count feature
- Page break visualization is designed but not implemented in current CodeMirror setup

## Testing Approach

When making changes:
1. Test file upload for both .docx and .pdf files
2. Verify auto-save status indicator updates correctly
3. Check that version files are created in `versions/` directory
4. Test PDF export for both MLA and Chicago formats
5. Verify proper formatting: fonts, spacing, headers, page numbers
6. Test keyboard shortcuts (particularly Cmd/Ctrl+S in CodeMirror)

## Common Pitfalls

- **File System Permission Errors**: Always wrap File System Access API calls in try/catch and provide clear error messages
- **Version Number Collisions**: Using `Date.now()` for version numbers prevents collisions but versions created in same millisecond may overwrite
- **CodeMirror Re-renders**: Editor is destroyed and recreated when `currentDocument.id` changes to prevent state issues
- **Directory Handle Serialization**: `FileSystemDirectoryHandle` cannot be serialized to JSON, so projects can't be fully persisted without user re-granting permission
