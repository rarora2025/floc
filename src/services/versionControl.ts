import simpleGit, { SimpleGit } from 'simple-git';
import path from 'path';

class VersionControlService {
  private git: SimpleGit | null = null;
  private repoPath: string | null = null;

  async initRepository(documentPath: string): Promise<void> {
    this.repoPath = path.dirname(documentPath);
    this.git = simpleGit(this.repoPath);

    try {
      await this.git.init();
      console.log('Git repository initialized');
    } catch (error) {
      console.error('Failed to initialize git:', error);
    }
  }

  async commit(message: string, files: string[] = ['.']): Promise<void> {
    if (!this.git) {
      throw new Error('Git not initialized');
    }

    try {
      await this.git.add(files);
      await this.git.commit(message);
      console.log('Changes committed:', message);
    } catch (error) {
      console.error('Commit failed:', error);
      throw error;
    }
  }

  async autoCommit(documentName: string): Promise<void> {
    const timestamp = new Date().toISOString();
    const message = `Auto-save: ${documentName} at ${timestamp}`;
    await this.commit(message);
  }

  async getHistory(limit: number = 10): Promise<readonly any[]> {
    if (!this.git) {
      throw new Error('Git not initialized');
    }

    try {
      const log = await this.git.log({ maxCount: limit });
      return log.all;
    } catch (error) {
      console.error('Failed to get history:', error);
      return [];
    }
  }

  async getDiff(commitHash1?: string, commitHash2?: string): Promise<string> {
    if (!this.git) {
      throw new Error('Git not initialized');
    }

    try {
      if (commitHash1 && commitHash2) {
        return await this.git.diff([commitHash1, commitHash2]);
      } else {
        return await this.git.diff();
      }
    } catch (error) {
      console.error('Failed to get diff:', error);
      return '';
    }
  }

  async revertToCommit(commitHash: string): Promise<void> {
    if (!this.git) {
      throw new Error('Git not initialized');
    }

    try {
      await this.git.checkout(commitHash);
      console.log('Reverted to commit:', commitHash);
    } catch (error) {
      console.error('Failed to revert:', error);
      throw error;
    }
  }

  async createBranch(branchName: string): Promise<void> {
    if (!this.git) {
      throw new Error('Git not initialized');
    }

    try {
      await this.git.checkoutLocalBranch(branchName);
      console.log('Created branch:', branchName);
    } catch (error) {
      console.error('Failed to create branch:', error);
      throw error;
    }
  }

  async listBranches(): Promise<string[]> {
    if (!this.git) {
      throw new Error('Git not initialized');
    }

    try {
      const branches = await this.git.branch();
      return branches.all;
    } catch (error) {
      console.error('Failed to list branches:', error);
      return [];
    }
  }
}

export const versionControl = new VersionControlService();
