import { ProjectMetadata } from '../types';

export class ProjectService {
  /**
   * Get default project location
   */
  static async getDefaultLocation(): Promise<string> {
    // This will use Electron's app.getPath('documents') + 'Floc Projects'
    // For now, return a placeholder that will be handled by the backend
    return '';
  }

  /**
   * Create a new project
   */
  static async createProject(name: string, location: string) {
    return await window.electronAPI.createProject(name, location);
  }

  /**
   * Open an existing project
   */
  static async openProject(projectPath: string) {
    return await window.electronAPI.openProject(projectPath);
  }

  /**
   * Show directory picker for project location
   */
  static async selectProjectDirectory(): Promise<string | null> {
    const result = await window.electronAPI.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: 'Select Project Location',
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return result.filePaths[0];
  }

  /**
   * Show directory picker to open existing project
   */
  static async selectExistingProject(): Promise<string | null> {
    const result = await window.electronAPI.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Open Project',
      buttonLabel: 'Open',
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return result.filePaths[0];
  }
}
