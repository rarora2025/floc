# Testing Checklist for Floc Editor

## Phase 10: Testing & Verification

### Setup Verification
- [x] Project structure created
- [x] Dependencies installed
- [x] TypeScript configuration in place
- [x] Vite configuration set up

### Core Functionality Testing

#### Project Management
- [ ] Create new project with proper directory structure
- [ ] Verify project_[name] folder is created
- [ ] Verify documents/ and versions/ subdirectories exist
- [ ] Verify metadata.json file is created

#### Document Operations
- [ ] Create new blank document
- [ ] Upload .txt file and verify content
- [ ] Upload .docx file and verify text extraction
- [ ] Upload .pdf file and verify text extraction
- [ ] Switch between multiple documents
- [ ] Delete document (if implemented)

#### Editor Functionality
- [ ] Edit document and see changes reflected
- [ ] Verify line numbers display
- [ ] Verify auto-save indicator appears when typing
- [ ] Check save status updates correctly (saving → saved)
- [ ] Verify content persists after switching documents

#### Auto-Save & Versioning
- [ ] Edit document and wait for auto-save (1 second debounce)
- [ ] Verify save status shows "Saved" after auto-save
- [ ] Check that version snapshots are created in versions/ folder
- [ ] Verify version files follow naming convention: [docname]_v[timestamp].txt

#### Export Functionality
- [ ] Open export modal
- [ ] Fill in metadata fields (author, professor, course, date, title)
- [ ] Export to MLA format and verify:
  - [ ] Header with author, professor, course, date
  - [ ] Centered title
  - [ ] Double-spaced body text
  - [ ] Page numbers with last name (top right)
- [ ] Export to Chicago format and verify:
  - [ ] Title page with metadata
  - [ ] Body text starts on page 2
  - [ ] Double-spaced content
  - [ ] Page numbers centered at bottom (starting from page 2)

#### UI/UX Testing
- [ ] Verify document list sidebar displays correctly
- [ ] Check active document is highlighted
- [ ] Test New Document button functionality
- [ ] Test Upload button with file picker
- [ ] Verify Export button opens modal
- [ ] Test modal close functionality (X button and outside click)
- [ ] Check welcome screen displays when no project is open

### Browser Compatibility
- [ ] Test in Chrome/Edge (86+)
- [ ] Test in Safari (15.2+)
- [ ] Verify File System Access API is supported
- [ ] Test feature detection and error messages

### Error Handling
- [ ] Test with unsupported file type
- [ ] Test without granting file system permissions
- [ ] Test with corrupted .docx/.pdf file
- [ ] Verify error messages are user-friendly
- [ ] Check console for errors during normal operation

### Performance Testing
- [ ] Test with large document (10,000+ words)
- [ ] Test with multiple documents (10+)
- [ ] Verify auto-save doesn't lag with large files
- [ ] Check memory usage doesn't grow excessively
- [ ] Test PDF export with long documents

### Keyboard Shortcuts
- [ ] Test Ctrl/Cmd+S (if implemented)
- [ ] Test standard editor shortcuts (Ctrl+A, Ctrl+Z, etc.)

### Edge Cases
- [ ] Create document with special characters in name
- [ ] Test with empty document
- [ ] Test rapid typing with auto-save
- [ ] Switch documents while saving is in progress
- [ ] Close browser and reopen project

## Known Limitations
- File System Access API requires Chrome/Edge 86+ or Safari 15.2+
- No offline mode (requires browser support)
- PDF.js worker needs CDN access

## Next Steps
1. Run `npm run dev` to start development server
2. Test each item in the checklist
3. Document any bugs or issues found
4. Implement fixes as needed
5. Consider Phase 11 optional features (version history panel, search/replace, etc.)
