Product Requirements Document: Text Editor Web App
Overview
A React-based web application for editing documents with version control, auto-save functionality, and academic formatting export capabilities.
Core Features
1. Document Management

Upload Support: Accept .docx and .pdf file uploads
New Document Creation: Allow users to create blank documents from scratch
File Conversion: Automatically convert uploaded documents to plain text (.txt) for editing
Project Storage: Store all projects in ~/Downloads/project_[timestamp] or ~/Downloads/project_[name] directory structure
Left Sidebar: Display list of all documents in the current project

2. Editor Interface

IDE-Style Editing: Provide code editor-like experience with:

Line numbers
Keyboard shortcuts (Ctrl/Cmd+S, Ctrl/Cmd+Z, etc.)


Page Break Visualization: Display page breaks as dashed horizontal lines in the editor
Main Editing Area: Clean, distraction-free text editing interface

3. Auto-Save & Status

Live Auto-Save: Automatically save changes after user stops typing (debounced)
Save Status Indicator: Display status above editor:

"Saving..." during save operation
"Saved" when complete
Timestamp of last save (optional)



4. Version History

Automatic Versioning: Create version snapshots on save
Version Metadata: Store timestamp and change summary for each version
Version Storage: Maintain history in project directory structure

5. Export Functionality

Format Options: Export to MLA or Chicago format
Metadata Collection: Prompt user for required information:

Author name
Professor/Instructor name
Course name/number
Date
Title
Other format-specific requirements


PDF Generation: Output properly formatted PDF with:

Correct font (Times New Roman, 12pt)
Proper spacing (double-spacing for body text)
Headers (MLA: Last name + page number; Chicago: varies)
Page numbers
Title page (Chicago) or header block (MLA)
Margins (1-inch all sides)



Technical Requirements
Technology Stack

Framework: React (recommend using Vite or Create React App)
File Handling:

mammoth.js for .docx parsing
pdf.js or similar for PDF text extraction


Editor Component: CodeMirror
PDF Generation: jsPDF
Storage: Use File System Access API with user permission

Architecture Considerations

Component Structure:

DocumentList (sidebar)
EditorView (main editing area)
StatusBar (save status)
ExportWizard (formatting modal)
VersionHistory (optional panel)



Data Structure

project_[name]/
├── documents/
│   ├── doc1.txt
│   ├── doc2.txt
├── versions/
│   ├── doc1_v1.txt
│   ├── doc1_v2.txt
├── metadata.json

User Stories

As a student, I want to upload my research paper and edit it in a clean interface
As a user, I want my changes saved automatically so I don't lose work
As a student, I want to export my paper in MLA format without manual formatting
As a user, I want to see previous versions in case I need to revert changes
As a user, I want to work on multiple documents in one project

Notes

Important: Since this is a web app, true file system access to ~/Downloads is restricted by browser security. 

Use File System Access API with user permission
