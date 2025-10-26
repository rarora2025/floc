# Floc - AI-Powered Writing Editor

An intelligent writing environment inspired by Cursor, built specifically for writers and researchers. Floc combines a powerful text editor with AI assistance, scholarly research capabilities, and version control.

## Features

### MVP Features (Implemented)
- ✅ **ProseMirror Editor** - Rich text editing with markdown support
- ✅ **AI Chat Assistant** - Context-aware AI that understands your document
- ✅ **RAG System** - Document indexing with semantic search
- ✅ **Research Integration** - Search scholarly articles via Semantic Scholar API
- ✅ **Command Menu** (Cmd+K) - Quick access to AI writing commands
- ✅ **Version Control** - Git-based document versioning
- ✅ **Diff Visualization** - See what changed in your text
- ✅ **File Operations** - Open, save, and manage markdown documents

### Coming Soon
- 🔜 Fine-tuning on your writing style
- 🔜 Advanced citation management
- 🔜 Collaborative editing
- 🔜 Cloud sync

## Tech Stack

- **Frontend**: React + TypeScript
- **Editor**: ProseMirror
- **Desktop**: Electron
- **Styling**: Tailwind CSS + Radix UI
- **State**: Zustand
- **AI**: OpenAI API (GPT-4)
- **Research**: Semantic Scholar API
- **Version Control**: simple-git

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- OpenAI API key (get one at https://platform.openai.com)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run electron:dev
```

3. Enter your OpenAI API key when prompted in the app

### Building for Production

```bash
npm run electron:build
```

## Usage

### Keyboard Shortcuts

- `Cmd/Ctrl+K` - Open command menu
- `Cmd/Ctrl+S` - Save document
- `Cmd/Ctrl+O` - Open document
- `Cmd/Ctrl+N` - New document
- `Cmd/Ctrl+Z` - Undo
- `Cmd/Ctrl+Y` - Redo

### AI Commands (via Cmd+K)

- **Continue writing...** - AI continues your text
- **Improve this** - Enhance clarity and style
- **Make it shorter** - Condense the text
- **Make it longer** - Expand with more detail
- **Make it more academic** - Formal academic tone
- **Make it more casual** - Conversational tone

### Research Panel

1. Search scholarly articles via Semantic Scholar
2. Add sources to your library
3. Toggle "Add to knowledge base" for RAG integration
4. AI references these sources in responses

## License

MIT
