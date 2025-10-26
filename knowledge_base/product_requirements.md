Product Requirements Document: Cross-Platform Academic Text Editor
Overview and Goals
This PRD outlines the requirements for a desktop Academic Text Editor – a cross-platform document editor built with Electron and React. The product targets students, researchers, and writers who need a simple, offline tool for writing and formatting academic papers (e.g. essays or reports) in standard styles (MLA or Chicago). The editor will allow users to import existing documents (Word .docx or PDF) or create new documents from scratch, edit text in a clean IDE-like interface, and export to properly formatted PDF. The initial release focuses on core editing and formatting features, with an architecture that allows future enhancements (such as AI writing assistance and spellchecking).
Product Vision: Provide an intuitive, local-only writing environment that combines the familiarity of a coding editor (for distraction-free text editing) with the output quality of a word processor. Users should be able to focus on writing content in plain text, while the application handles document organization, version history, auto-saving, and final formatting (MLA/Chicago style) automatically.
User Persona and Use Cases
Target User: Jamie is a college student or academic researcher who writes essays and papers frequently. Jamie wants a lightweight desktop app to draft assignments. They may start with an existing document (from Microsoft Word or a PDF of an article) or begin a new paper in the app. They need to ensure the final output meets strict formatting guidelines (like MLA or Chicago style for class submissions). Jamie values not losing work (hates losing progress due to crashes), so auto-save and version history are critical. They prefer working offline for privacy (no cloud storage) and appreciate a simple interface without the clutter of full- fledged office suites.
Key Use Cases: - Import & Edit Existing Document: Jamie drags a .docx or .pdf file into the app. The app creates a new project (or adds to an open project) with that document, converts the content to plain text, and displays it in the editor for revision. - Create New Document: Jamie starts a new project in the app, adds one or multiple text documents via the interface (each could represent a chapter or section), and begins writing from scratch. - Continuous Writing & Auto-Save: As Jamie types, the app continuously auto-saves changes. A status indicator informs them when changes are being saved or have been saved, similar to Google Docs or Notion (“Saving...” then “Saved” once complete) 1 . - Version History & Recovery: Jamie can access a version history of the document to review or restore earlier drafts. This gives peace of mind that they can recover from mistakes or see progress over time (like an offline Google Docs revision history). - Formatting & Export: When ready to submit, Jamie uses the export function. They choose a format (MLA or Chicago), fill in any required metadata (title, name, instructor, etc.), and the app produces a PDF with correct formatting (margins, font, spacing, headers) as per the chosen style.
  1
Functional Requirements
1. Project & Document Management
• Project Creation: The app organizes work into projects. Each project corresponds to a directory on the user’s file system (e.g., a folder named after the project). All files for that project, including text of documents and version history data, are stored here. This enables easy local access and backup by the user if needed.
• Multi-Document Sidebar: The UI includes a left sidebar listing all documents in the current project. When a user imports a file or creates a new document, it appears in this list. Selecting a document from the sidebar opens its content in the main editor view. The sidebar allows managing multiple documents (akin to an IDE’s file explorer showing open files).
• Importing Files: Users can import a Word document ( .docx ) or PDF into a project. Upon import, the file’s text content is extracted and converted to plain text for editing. Formatting from the source (fonts, bold/italics, images, etc.) will not be preserved in the editor – only the raw text and basic structure (paragraph breaks, perhaps headings) are kept. This limitation is by design, as fully preserving complex formatting in an editor is outside the scope of the initial version (editing .docx directly in a browser/app is traditionally challenging to do with full fidelity 2 ). The original file could optionally be stored in the project directory for reference, but the editable version is a plain text
.txt (or similar format).
• Creating New Documents: Users can create a new blank document within a project (e.g.,
“Untitled.txt” which they can rename). This opens a blank editor space to start typing.
• Project Directory Structure: Each project directory will contain:
• A project metadata file (for internal use, e.g., a JSON with project name, maybe list of documents).
• A folder or designated area for document files (each document as a .txt file, named after the
document).
• A sub-folder for version history (details in the Version History section below).
• Cross-Platform File Paths: Ensure the app uses Electron’s file system APIs to create and manage
project directories in a user-accessible location (like Documents or a chosen path) in a way that works on Windows, Mac, and Linux. (Electron allows accessing OS-specific paths via
app.getPath(name) for user directories 3 .) 2. Editing Interface (IDE-like Editor)
• Text Editor Component: The main editing area should resemble an IDE or code editor in behavior:
• Use a monospaced font for the text by default (for an “editor” feel and easy alignment).
• Show line numbers optionally (this could be a nice-to-have feature toggle, not strictly required, but
common in IDEs).
• Page Break Indicators: The editor must visually indicate where page breaks would occur in the
formatted document. These should appear as dashed horizontal lines across the editor at appropriate intervals 4 . The logic: based on the current export format settings (page size, margins, font size, line spacing), calculate how much text constitutes one page and draw a line. For example, in MLA format (Times New Roman 12pt, double-spaced, 1-inch margins on letter size), approximately 27 lines of text is one page. The editor will simulate this by inserting a dashed line when the content exceeds what fits on one page, giving the user a sense of page breaks even while editing in plain text (similar to Microsoft Word’s “Normal” view showing page breaks as lines 4 ). These lines are non- editable markers.
    2

• Basic Text Editing Features: At minimum, the editor supports typing, deleting, copy-paste, undo/ redo, and selection – essentially all the default editing capabilities of a text area or rich text editor component. It should handle large text content without significant lag (targeting at least documents of 50-100 pages of text).
• Find and Replace: Include a find & replace function accessible via a menu or shortcut (e.g., Ctrl+F for find, Ctrl+H for replace). This should allow searching the current document for keywords (with options like case sensitivity) and replacing text instances. Electron’s webContents API can assist in finding text within the web page 5 , or we can implement a custom search overlay in the React UI. Even without code syntax highlighting (since this is not code), find/replace is crucial for an editor UX.
• No Rich Text Formatting in Editor: The initial version will not implement rich text styling (no bold, italics, underlines, or font changes in the editor). The editor is essentially plaintext. Users will see plain text, which keeps the interface simple. (If a user imported a PDF or DOCX that had bold/italic text, those markers might be lost or perhaps replaced by markdown-like syntax at best, but likely just lost – the focus is content, not style.)
• No Spellcheck (Initial): The editor will not highlight spelling or grammar mistakes in the first release. However, we plan to add spell-checking later, so the architecture should not preclude it. For instance, we should use a standard <textarea> or contenteditable div for text so that enabling Electron/Chromium’s built-in spellchecker later is possible. (Electron has built-in support for
Chromium's spellchecker since v8, using Hunspell on Windows/Linux and native APIs on macOS 6 . Enabling it in the future might be as simple as toggling webPreferences.spellcheck:true and handling suggestions via context menu.) For now, spellcheck is out of scope, but the code structure should allow injecting this feature later.
• Responsive Design & Window Management: The editor window should be resizable, and the layout (sidebar and editor) should adjust accordingly. On smaller screens, the sidebar might collapse or become hideable. The app should also support full-screen editing mode (distraction-free writing, possibly hide sidebar in full-screen).
3. Auto-Save and Status Indication
• Live Auto-Save: The application will automatically save the document as the user types (without requiring a manual "Save" action). This should be implemented with a short delay (debounce) to avoid excessive disk writes – e.g., save 1-2 seconds after the last keystroke or at a steady interval (like every 5 seconds). If using a debounce approach, each new keystroke resets the timer so that we only save when the user pauses typing.
• Saving Feedback: Prominently above the editor (or in a status bar), there should be a save status indicator. For example, a small label that changes from “Saved” to “Saving...” whenever there are unsaved changes, then back to “Saved” once the latest changes are written to disk. This mimics
popular apps like Google Docs which reassure the user that their work is continuously saved 1 . For instance: when Jamie stops typing, a “Saving...” message might appear for a second, then “All changes saved” when done 1 .
• Manual Save Option: Although auto-save is present, provide a manual “Save Now” command (in a menu or Ctrl+S shortcut) for users who want to force a save at a given moment. This will trigger the same save function and update the status indicator accordingly.
• Failure Handling: If a save operation fails (e.g., disk error, or writing to a read-only directory), the user should be alerted with a warning icon or message (“Error: Could not save”). The app should retry or allow the user to retry. These error states should be rare (especially if the project directory is properly set up with write permissions), but must be handled gracefully to prevent data loss.
  3

4. Version History (Change Tracking)
• Versioning Mechanism: The app will keep a history of document versions, enabling the user to view or restore previous versions of a document. Each time a significant save occurs (or perhaps at set intervals or when the user explicitly checkpoints), the app should create a version entry. The simplest approach is to maintain a copy of the entire text at various save points (with timestamps). These could be stored as separate files (e.g., in a .history subfolder, with filenames like
DocumentName_2025-10-26T14-45-00.txt for timestamp) or as diffs.
• Local Git Integration (Potential): As an implementation detail (not exposed directly to the user in
this version), we might use a lightweight Git repository in the project folder to track changes. This would allow robust diff and rollback functionality. In fact, experts have suggested using local Git for versioning text documents to achieve a reliable history without a cloud service 7 8 . Each auto- save could commit a new revision (perhaps with an automated commit message/timestamp), and the app could leverage Git’s mechanisms to show diffs between versions or restore an old version. This approach ensures every change is recorded and auditable, similar to enterprise version control systems 7 .
• UI for Version History: Provide a “History” view (could be a panel or a modal dialog) where the user can see a list of saved versions (with timestamps). For each version, they can:
• Preview it (open in a read-only view to see what the document looked like at that point).
• Restore it (replace the current document content with the content from that version, effectively
rolling back. The app should confirm this action and perhaps create a new version from the rollback
point as well, to not lose the current content).
• Change Comparisons (Stretch Goal): If feasible, implement a simple diff view highlighting what
changed between the current version and a selected older version (e.g., showing added/deleted text). This might be complex to implement from scratch, but if using Git internally, we could tap into a diff library to display differences. This is a nice-to-have for the initial version, not a must.
5. Exporting to MLA or Chicago PDF
One of the core features is the ability to export the edited content into a properly formatted PDF in either MLA or Chicago style. This involves applying formatting rules to the plain text content and prompting the user for any additional information needed.
• Export Workflow: The user initiates export (e.g., by clicking “Export” then choosing “MLA” or “Chicago”). A wizard or dialog appears asking for:
• Author's name (the student or writer’s name).
• Instructor’s name (for academic papers, if applicable).
• Course name/number.
• Date of submission.
• Paper Title (if not already given as part of the document – if the document text starts with a title, the
app might detect and use that; otherwise, ask for it). These inputs are only those not already present in the document. We might attempt to parse the first page of the text for something that looks like a title or name, but reliable extraction is hard, so it's safer to just prompt the user each time.
• MLA Formatting Rules: The export module will layout the PDF according to MLA 9th edition guidelines:
• Use Times New Roman 12pt font (or similarly legible serif font) throughout 9 . • 1-inch margins on all sides 9 .
• Double-space all text, including the heading and bibliography 9 .
  4

• In the header of each page, right-align a running header with the author's last name and page number. 10 The page numbering should start at 1 on the first page of the essay (MLA does not require a separate title page, so page 1 is the first content page).
• On the first page, include the heading on the top-left (not in the header, but in the main body, above the title): the student's name, the instructor’s name, the course, and the date, each on a new line 11 . All of these should also be double-spaced (no extra gaps) and left-justified.
• After the heading, center the title of the paper on a new line. The title should be in Title Case and not bolded/italicized/underlined (except if it contains its own italicized portions, e.g., a book title) 12 .
• Begin the essay text on the line after the title, left-aligned. The first line of each paragraph should be indented by 0.5 inches (one tab) 13 .
• Ensure there's a Works Cited page if the user’s document includes a bibliography. (This may be outside the scope of automated handling; likely the user will have the references as part of the text. We will not generate citations in this version, but if the text contains a section that starts with "Works Cited:", we might ensure it starts on a new page as per MLA.)
• The app should handle page breaks appropriately so that the heading appears only on page 1, and subsequent pages just have the running header.
Example of an MLA-formatted first page. The student's name, instructor, course, and date are on the upper-left. The title is centered, and the text starts double-spaced with a half-inch paragraph indent. Note the running header on the top-right (“Freeman 1”) showing last name and page number.
• Chicago Formatting Rules: The export for Chicago (assume we are using the Notes-Bibliography style common for humanities):
• Title Page: Unlike MLA, Chicago style typically requires a separate title page for student papers The first page of the PDF will be a title page containing:
◦ The title of the paper, centered roughly one-third or halfway down the page (in bold or regular font, according to Chicago/Turabian guidelines, usually regular font).
14 .
◦ Several lines below the title (centered) the student's name.
◦ The course number or name.
◦ The instructor’s name.
◦ The date of submission. These items might be each on separate lines, all centered, typically
near the middle or bottom of the title page 15 . We will prompt the user for these details and then generate this page. No page number is shown on the title page (in formal Chicago, it’s not numbered).
• Body Text: The main document text begins on page 2. Use a running header or footer if required: Chicago may either omit a running head or use one – in many cases, a page number in the top-right corner of each page is used 16 (without a last name, just the number). We will include just the page number in the header or footer on each page after the title page.
• Font and spacing: also use a readable font like Times New Roman; 12pt is standard. Double-space the text of the paper 16 , and use 1 inch margins (Chicago allows 1–1.5 inch margins, but we will use 1 inch for consistency with MLA unless the user specifies otherwise) 16 . The first line of paragraphs is usually indented 0.5 inches (Chicago/Turabian has the same convention for indenting new paragraphs).
• If footnotes or endnotes are needed (Chicago NB style uses footnotes for citations), the app will not automatically generate these in this version. However, if the user has included markers like [^1] or some placeholder, those should ideally carry over. Full support for managing citations is out-of-scope for now – we assume the user handles their citations manually.
5

• Bibliography: If the user’s text contains a bibliography section, it should ideally start on a new page at the end (Chicago typically requires a Bibliography page, with entries in hanging indent format). We can attempt to insert a page break before a line that starts with "Bibliography" or "References" if present. Otherwise, instruct the user to ensure a page break before their bibliography in the text.
• PDF Generation: Under the hood, the app will take the plain text and format it according to the chosen style rules (likely by injecting the text into an HTML/CSS template or using a PDF generation library). Using a hidden browser window with a print-to-PDF is a viable approach: Electron’s
BrowserWindow.webContents.printToPDF() can generate a PDF from HTML content 17 18 . We can have predefined HTML templates for MLA and Chicago:
• The MLA template will apply the required margins via CSS, set the appropriate font and spacing, and include a header element for the running head on each page (this might be done via the CSS
@page rules or by manually adding the content on each page if needed).
• The Chicago template will have a separate title page layout and then the main text layout.
• We must be careful to ensure page numbers and headers do not overlap content. The print settings
should include background graphics if we use any for the dashed lines (though dashed lines were
only in the editor view, not in final print).
• Prompting Missing Info: The export dialog will use the project or document metadata when
possible. For instance, the user's name might be stored in app settings (if the user sets it once). If an imported docx had the student's name in it, we likely won’t parse that automatically; it’s safer to always prompt. The user’s entries (name, etc.) can be cached per project for convenience (e.g., stored in the project metadata file) so that exporting again doesn’t require re-entering.
• Quality Check: The generated PDF should closely match official guidelines. For example, in MLA, check that the header font matches the body font and is properly aligned, that the title is not in a larger font (it should be same 12pt), etc. In Chicago, ensure the title page has no page number and that page numbering begins on the first content page as "2". We might include a small note in the UI that “Chicago style export will include a title page.”
6. Additional Editing Features
Besides the core writing and exporting, a few extra features (mostly inherited from IDE conventions) will be included: - Undo/Redo: Must have multiple levels of undo/redo for text editing (this is typically built-in to the editor component or contenteditable, but ensure it’s exposed in the menu and via shortcuts Ctrl+Z / Ctrl+Y). - Find in Files (Future): In this initial version, find/replace operates on the currently open document. In the future, we might allow searching across all documents in the project (like an IDE “search in project” function), but that can be a future enhancement. - No Syntax Highlighting: Since this is not a coding editor, we will not apply any syntax highlighting to text. All text will appear uniform. (In the future, we might allow a “styled” mode for things like Markdown syntax or comments, but not now.) - No Images or Embedded Media Editing: If an imported document had images or equations, those will not be editable or possibly not even shown (we might replace them with a placeholder text like “[Image]” in the text). The initial scope is text content only. This is a limitation users should be aware of: the tool is meant for text-heavy academic writing, not layout of figures. - Copy/Paste with Formatting: Pasting text from another source should strip formatting by default (to keep it plain). If a user copies from Word and pastes, we only take plain text. This prevents introduction of unsupported rich text into our editor.
  6

Non-Functional Requirements Cross-Platform Desktop App
• The application must run natively on Windows, macOS, and Linux. We choose Electron for this purpose, which allows building cross-platform desktop apps with a single codebase using web technologies 19 . Electron wraps a Chromium browser and Node.js environment, enabling us to use HTML/CSS for the UI and access OS features with JavaScript. Many popular apps (VS Code, Atom, Slack, etc.) use Electron to achieve cross-platform compatibility 20 , so we are confident in this approach.
• Packaging: Use Electron Forge or a similar tool to package installers for each OS (EXE/MSI for Windows, DMG for Mac, AppImage or DEB for Linux) 21 22 . The build pipeline should produce binaries for all target platforms.
• Native Feel: Despite being built with web tech, the app should feel native. This means using appropriate OS window decorations (or a custom title bar that still allows drag, resize, minimize/ maximize/close), respecting OS-specific shortcuts (e.g., on macOS, using Cmd instead of Ctrl for shortcuts), and ensuring file dialogs and menus use native UI where possible (Electron provides access to native dialogs and menu APIs).
• Performance: The app should load in a reasonable time (<5 seconds to open the main window on a typical machine) and be memory-efficient with text files. Electron apps can be memory heavy due to Chromium; we should not introduce unnecessary background processes. Use efficient libraries for text editing (if using a virtual DOM approach via React, ensure large texts are handled efficiently).
Privacy and Local-Only Usage
• No Cloud Storage: All user data (documents, projects, history) are stored locally on the user’s machine. The app will not upload any content to any server. This is important for users like students who might have sensitive work or simply prefer offline tools. It also simplifies compliance with academic integrity concerns (no risk of sharing content with third-party services).
• Analytics/Tracking: For the initial version, avoid any telemetry that would send user data out. If we include update checking, make it opt-in and clearly separate from user content.
• Future AI Assistant: The user has indicated a future plan to integrate an AI chat assistant for writing help. When that comes, we will need to consider privacy (possibly the AI could run on-device or use an API with user permission). For now, the architecture should keep this in mind by modularizing the editor’s core logic vs. any network or AI logic.
Extensibility and Future Features
• Modular Architecture: Design the application in a modular way so that new features can plug in. For example, the future "AI Research Assistant" sidebar can be developed as a React component that interacts with the editor content via a well-defined interface (perhaps accessing the document model or using events to get selected text, etc.). The core editor should expose hooks or an API (even if internal) for extensions to read/update content (with appropriate user permission for AI).
• Possibly reserve space or a toggle for a side panel on the right side of the editor where an AI assistant could live, so adding it later doesn’t require a complete UI overhaul. The data flow should separate concerns: the editor component manages text, a separate module manages AI interactions.
• Spellcheck integration: As noted, we plan to enable spellchecking later. To facilitate this, ensure the text is in a DOM element where the Chromium spellchecker can function. When we do enable it, we'll
7

use Electron/Chromium’s native spellchecker which supports multiple languages via dictionaries 6 . The code should be structured so that enabling spellcheck (and a context menu for suggestions) is straightforward.
• Plugin System (Long-term): Consider if a plugin system is desirable in the future (for example, allowing third-party extensions to add features like citation management or markdown preview). If so, keep core and plugins separate, and perhaps use an IPC or message-passing mechanism to let external modules interact. This is not immediate, but if architecture allows it, it will extend the app’s lifespan.
Security
• Although this is a local app, basic security measures should be in place:
• Use Electron’s recommended security settings (disable remote module, handle creating
BrowserWindow with context isolation, etc.) 23 to avoid injection risks.
• Loading of files: Only allow the app to open local file URLs or trusted paths (the editor should not be
an arbitrary web browser).
• Sandboxing: Use Electron’s sandbox for the renderer if possible to limit capabilities (since we can do
file system operations via the main process only).
• File Permissions: When creating project directories and files, ensure proper permissions (user-only
access if possible, to protect sensitive data). Especially on Linux/macOS, consider setting file modes
to user-read/write only.
• Auto-Update: If we include an auto-update mechanism in the future, it should be secure (code-
signed updates, etc.). For now, manual updates or no update mechanism (user downloads new version) is acceptable.
Testing and Quality Assurance
• Testing Plan: Each core feature should have accompanying test cases:
• Importing various file types (DOCX/PDF) – e.g., test with a simple DOCX containing text and one with
some formatting to ensure the text extraction works without crashing.
• Editing – type a long document, ensure auto-save doesn’t lag, try copy/paste large text, find-replace
edge cases (replace all occurrences, etc.).
• Export – verify the PDF output visually and by automated checks (e.g., the PDF text contains expected
strings like the user’s name in header, etc.). Possibly use PDF parsing in tests or manual QA for layout
correctness.
• Cross-platform – test on Windows, Mac, Linux for any path or rendering issues. For example, fonts:
ensure Times New Roman (or fallback) is available or bundled for PDF generation on each platform
to avoid font substitution.
• Acceptance Criteria: For each requirement, define a criterion:
• Example: “Auto-save indicator shows ‘Saving...’ within one second of stopping typing, and ‘Saved’
within 3 seconds, on a modern PC, for a simple edit.” 1 .
• “On exporting to MLA, the first page of the PDF matches the MLA sample format (verified by
comparing to an official sample). The heading lines are present and correct, title is centered, etc.”
• “Version history: after 10 minutes of editing, the history list shows multiple entries with timestamps,
and restoring an older version updates the editor text accordingly without app restart.”
8

Out of Scope (for Initial Release)
It’s important to clarify what this version will not include: - Real-time Collaboration: No multi-user or cloud sync. The document cannot be edited by two people at once, and there is no server component to sync changes. - Rich Text WYSIWYG Editing: Users cannot apply styling (bold, italics), insert images, tables, or any non-text elements within the editor. The focus is on plain text editing. Any formatting in source files will be lost on import. The output PDF will have standard styling (font, spacing) but not custom styling per word. - Citation Management: The app will not manage references or citations beyond placing the formatted sections (like “Works Cited” or footnotes) as part of the text. Users must input their citations manually in the document text. (In the future, an AI assistant might help generate citations, or a plugin could be developed, but not now.) - Advanced Layout: Features like widows/orphans control, keeping certain lines on the same page, etc., will not be handled. The PDF generation will be straightforward. For most academic papers, this is fine. - Mobile/Web Versions: The focus is desktop. We will not provide a mobile app or a web-based version in this iteration. Electron inherently is desktop-focused. - Extensive Preferences UI: Initially, there will be minimal settings (perhaps theme/light-dark mode, or a toggle for line numbers). Things like customizing style templates, changing fonts, or other advanced preferences won’t be exposed to avoid complexity.
Future Plans
Looking beyond the first release, a few major improvements are envisioned: - AI Writing Assistant Sidebar: Integrate a GPT-powered (or similar) assistant that can help the user with researching topics, suggesting rephrasings, or generating outlines. This would appear as a collapsible sidebar in the UI. The assistant should be “agentic” in that it can take actions like searching the web or the user’s library (with permission) to gather information. We’ll need to incorporate APIs or on-device models. The architecture we design now will keep this in mind (e.g., the text editor content can be exposed to the assistant module so it can contextually help). Security and privacy will be crucial here (ensuring the user approves what content, if any, is sent to an AI service). - Spellcheck & Grammar: As noted, enabling the built-in spellchecker to underline misspelled words and provide corrections via right-click is a high priority enhancement. Grammar suggestions could come via the AI or a library. We will likely enable Electron’s native spellcheck first 6 . The UI could also show a sidebar list of all spelling errors in the document, etc. - Syntax Highlighting / Markdown Mode: While the default is plain text, we might introduce an optional Markdown mode where users can use simple markdown syntax and the preview (especially in export) would render accordingly. This could help if we want to support italic or bold in a controlled way, or headings. This is speculative; many academic users just write in plain text or use Word. If there’s demand, this could be added. - Additional Format Templates: Support for APA or other citation styles could be added to export, since a lot of code will be shared with MLA/Chicago (just different layout rules). - Collaboration or Cloud Sync: Long term, we might allow saving projects to a cloud service or at least syncing between devices. That would require user accounts and a backend, which is a significant project and contradicts the “local-only” nature. We would only consider this if there’s strong demand, and we’d do it in a privacy-conscious way (maybe optional integration with services like Dropbox or Google Drive for those who want it). - Mobile Companion App: Perhaps allow viewing or light editing of documents on a mobile device, syncing via a local network or cloud. Again, this is beyond initial scope. - Plugins/Extensibility: As mentioned, if we see users wanting to extend functionality (e.g., add a third-party grammar checker, or a plugin that integrates with reference managers like Zotero), we might develop a plugin API.
9

Open Questions
• PDF to Text Conversion Quality: How well can we extract text from PDF? We might use a library (like PDF.js or an npm package) to parse PDFs. Simple text PDFs will be fine, but PDFs that are scans or have complex layout might not convert cleanly. We need to decide how to handle those (perhaps warn the user if the PDF import yields garbled text). For now, assume PDFs are textual (like journal articles or exported Word docs).
• DOCX Footnotes/Endnotes: If an imported Word document has footnotes, do we bring them into the text? Possibly we append them at end as plain text references. This detail can be refined.
• Performance with Large Documents: We should test the limits. If a user loads a 200-page thesis, will the editor hold up? Electron/Chromium can handle large DOM but we might need to optimize (e.g., use a virtualized list of lines). This may not be an immediate concern if typical use is essays (~5-20 pages).
• Printing directly: Should we allow printing (to a physical printer) in addition to PDF export? Electron can print. It could be a minor addition, though PDF export covers printing use-case indirectly.
• Name of the App: We refer to it generally as "Academic Text Editor" here. A product name is to be decided (“WriteRight” or “ScholarEdit” for example, as a marketing consideration, but not needed in the PRD itself except to replace generic terms).
• Licensing: If this is for public release, determine if it will be open-source or proprietary. This affects which libraries we can use (need to check licenses of any components like PDF generators, etc.). As a PRD, we assume we can procure or develop any needed component.
Conclusion
The requirements above define a focused writing tool that emphasizes simplicity, reliability (through auto- save and versioning), and correct formatting output for academic needs. By building on Electron and React, we ensure cross-platform support and a foundation for future intelligent features. The initial release will deliver a robust plain-text editing experience with one-click export to MLA/Chicago PDFs, alleviating students’ pain of formatting papers manually. The roadmap beyond that will gradually add intelligence and convenience features to further differentiate the product. This PRD will serve as the blueprint for guiding design and development, ensuring all stakeholders are aligned on what we are building and why.
Sources:
1. O’Reilly Media – Word 2000 in a Nutshell: Page and section breaks appear as dashed lines in Normal view 4 .
2. Quackit: Auto-saving form UI template demonstrating “Unsaved... Saving... All changes saved” status updates 1 .
3. Reddit – Local text editor with version history: Suggests using a local Git repository to maintain version control and history without cloud dependency 7 8 .
4. Electron Documentation: Electron is used for building cross-platform desktop apps (Windows, Mac, Linux); originally created for GitHub’s Atom editor 19 . Also, Electron has built-in spellchecking (Hunspell on Win/Linux, native on macOS) from v8 onward 6 .
5. Nutrient Blog: Notes that editing .docx in a browser is traditionally challenging to do while preserving formatting 2 – justifying our plain text editing approach.
 10

6. MLA Formatting (Quillbot/Boundless): Guidelines for MLA format – 12pt font, 1-inch margins, double spacing, 0.5-inch paragraph indent, running header with last name and page # 9 10 . First-page includes student name, instructor, course, date (left-aligned) and title centered 11 12 .
7. Chicago Style (Medium/Calltutors): Chicago format typically uses a separate title page with title, author name, course, professor, date 15 , and expects double-spaced text, 1-inch margins, and page numbers in header 16 (without author name). The title page is required in Chicago, versus no title page in MLA 14 .