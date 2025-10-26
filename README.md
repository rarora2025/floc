# Floc - Academic Text Editor

A cross-platform desktop application for academic writing with support for MLA and Chicago formatting.

## Development Setup

### Prerequisites
- Node.js (v18 or higher)
- npm

### Installation

```bash
npm install
```

### Development

Run the application in development mode:

```bash
npm run electron:dev
```

This will start the Vite dev server and launch the Electron application.

### Building

Build the application for production:

```bash
npm run build
```

Package the application for distribution:

```bash
npm run electron:build
```

## Project Structure

```
floc/
├── electron/              # Electron main process
│   ├── main.ts           # Main process entry point
│   ├── preload.ts        # Preload script (IPC bridge)
│   ├── build.js          # Build script for Electron
│   └── services/         # Backend services
│       ├── fileSystem.ts # File system operations
│       └── fileImport.ts # DOCX and PDF import
├── src/                  # React renderer process
│   ├── components/       # React components
│   ├── services/         # Frontend services
│   ├── store/           # Zustand state management
│   ├── types/           # TypeScript type definitions
│   └── utils/           # Utility functions
└── knowledge_base/      # Project documentation
```

## Implemented Features (Phase 0 & 1)

### Phase 0: Foundation
- ✅ Vite + React + TypeScript + Electron setup
- ✅ Cross-platform build configuration (macOS, Windows, Linux)
- ✅ ESLint and Prettier configuration
- ✅ Electron security best practices (context isolation, sandboxing)
- ✅ Secure IPC communication layer
- ✅ Zustand state management
- ✅ TypeScript interfaces for core data models

### Phase 1: Project & File Management
- ✅ Project creation with directory structure
- ✅ Git-based version control initialization
- ✅ Document creation, deletion, and renaming
- ✅ Document file management (UTF-8 text files)
- ✅ DOCX import (using mammoth)
- ✅ PDF import (using pdf-parse)
- ✅ Project loading and metadata management
- ✅ Automatic git commits for version history

## Technology Stack

- **Frontend**: React 19, TypeScript, Zustand
- **Backend**: Electron 38, Node.js
- **Build Tools**: Vite, esbuild
- **File Import**: mammoth (DOCX), pdf-parse (PDF)
- **Version Control**: simple-git

## Next Steps

See [knowledge_base/steps.md](knowledge_base/steps.md) for the complete implementation plan.

Upcoming phases:
- Phase 2: Core Text Editor (CodeMirror 6 integration)
- Phase 3: Auto-Save & Status System
- Phase 4: Version History UI
- Phase 5: MLA Export
- Phase 6: Chicago Export

## License

ISC
