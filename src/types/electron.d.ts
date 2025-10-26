export interface ElectronAPI {
  openFile: () => Promise<{ path: string; content: string; name: string } | null>;
  saveFile: (content: string, currentPath?: string) => Promise<{ path: string; name: string } | null>;
  readFile: (filePath: string) => Promise<{ success: boolean; content?: string; error?: string }>;
  writeFile: (filePath: string, content: string) => Promise<{ success: boolean; error?: string }>;
  getPath: (name: string) => Promise<string>;
}

declare global {
  interface Window {
    electron: ElectronAPI;
  }
}
