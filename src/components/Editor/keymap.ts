import { Command } from 'prosemirror-state';

export function createEditorKeymap(
  openCommandMenu: (open: boolean) => void
): Record<string, Command> {
  return {
    // Cmd/Ctrl + K to open command menu
    'Mod-k': () => {
      openCommandMenu(true);
      return true;
    },

    // Cmd/Ctrl + S to save (handled by app)
    'Mod-s': () => {
      // Will be handled by keyboard event listener in App
      return false;
    },
  };
}
