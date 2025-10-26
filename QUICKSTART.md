# Quick Start Guide

Get Floc up and running in 5 minutes!

## Step 1: Install Dependencies

```bash
npm install
```

This will install all required packages including:
- Electron (desktop app framework)
- React + TypeScript (UI)
- ProseMirror (editor)
- OpenAI SDK (AI features)
- And more...

## Step 2: Get Your OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-...`)
5. Keep it secure!

> **Note**: You'll enter this in the app later. For now, just have it ready.

## Step 3: Start the App

```bash
npm run electron:dev
```

This starts both:
- Vite dev server (http://localhost:5173)
- Electron app window

The app window should open automatically!

## Step 4: Configure API Key

On first launch:
1. You'll see a warning: "API key not configured"
2. For now, you'll need to add it programmatically (Settings UI coming soon!)
3. Temporary solution: Edit `src/store/useStore.ts` and add your key to the initial settings

Or wait for the Settings panel to be implemented! 😊

## Step 5: Start Writing!

1. Click **New** to create a document
2. Start typing in the editor
3. Press **Cmd/Ctrl+K** to open the AI command menu
4. Try "Continue writing..." or other commands
5. Use the **Chat** tab to ask questions
6. Use the **Research** tab to find scholarly articles

## Troubleshooting

### "Cannot find module" errors
```bash
rm -rf node_modules package-lock.json
npm install
```

### Electron window won't open
- Check that port 5173 is available
- Try `lsof -ti:5173 | xargs kill` to free the port
- Restart with `npm run electron:dev`

### API errors
- Make sure your OpenAI API key is valid
- Check you have credits in your OpenAI account
- Verify the key starts with `sk-`

### ProseMirror errors
This is expected for MVP - the editor is functional but may have minor bugs.

## Next Steps

### Customize Your Workflow

1. **Keyboard Shortcuts** - Learn them all in README.md
2. **AI Commands** - Explore the Cmd+K menu
3. **Research** - Try searching for papers in your field
4. **Version Control** - Documents are auto-versioned with Git

### Build for Production

When you're ready to create a standalone app:

```bash
npm run electron:build
```

Find your app in the `release/` directory!

### Contribute

Found a bug or want to add a feature?
- Check out [CONTRIBUTING.md](CONTRIBUTING.md)
- Open an issue on GitHub
- Submit a pull request

## Tips for Best Results

### AI Writing Tips
- Give context: The more text you have, the better AI understands your style
- Be specific: "Make this paragraph more academic" works better than just "improve"
- Iterate: Try multiple commands to refine your text

### Research Tips
- Use specific keywords: "transformer architecture neural networks"
- Browse abstracts before adding to knowledge base
- Add sources early so AI can reference them in chat

### Performance Tips
- Save frequently (Cmd+S)
- Close unused panels
- Clear chat history if it gets long
- Restart the app if it feels slow

## What's Next?

Check the [Roadmap](README.md#roadmap) to see what features are coming!

Priority features:
- ⚙️ Settings UI (so you don't need to edit code)
- 🎨 Themes (light mode, custom colors)
- 📊 Writing analytics (word count over time, productivity tracking)
- 🔄 Auto-sync to cloud
- 📱 Mobile companion app

---

Happy writing! 🎉

If you run into issues, open an issue on GitHub or email support@floc.app
