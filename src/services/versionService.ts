import { Version, VersionMetadata, DiffChange } from '../types';
import { DiffService } from './diffService';
import DiffMatchPatch from 'diff-match-patch';

/**
 * Service for managing version history using forward diffs with periodic snapshots
 *
 * Architecture:
 * - Every Nth version (e.g., every 10th) is a full snapshot
 * - Between snapshots, versions store forward diffs
 * - To reconstruct a version: find nearest snapshot before it, then apply forward diffs
 * - Versions are stored as JSON files in versions/ directory
 *
 * Example chain:
 * v1 (snapshot) -> v2 (diff) -> v3 (diff) -> ... -> v10 (snapshot) -> v11 (diff) -> ...
 */
export class VersionService {
  private static dmp = new DiffMatchPatch();

  // Create a snapshot every N versions
  static readonly SNAPSHOT_INTERVAL = 10;

  /**
   * Create a new version (either snapshot or diff)
   * @param shouldCreateSnapshot - If true, creates a snapshot; if false, creates a diff
   * @param summary - Optional summary/title for this version
   */
  static createVersion(
    documentId: string,
    previousContent: string,
    currentContent: string,
    shouldCreateSnapshot: boolean,
    previousVersionId?: string,
    summary?: string
  ): Version {
    const changeCount = this.calculateChangeCount(previousContent, currentContent);

    if (shouldCreateSnapshot) {
      // Create a full snapshot
      return {
        id: crypto.randomUUID(),
        documentId,
        timestamp: new Date(),
        type: 'snapshot',
        content: currentContent,
        changeCount,
        summary
      };
    } else {
      // Create a forward diff
      const forwardDiff = DiffService.generateForwardDiff(previousContent, currentContent);

      return {
        id: crypto.randomUUID(),
        documentId,
        timestamp: new Date(),
        type: 'diff',
        forwardDiff,
        baseVersionId: previousVersionId,
        changeCount,
        summary
      };
    }
  }

  /**
   * Reconstruct document content at a specific version
   * Finds nearest snapshot before target, then applies forward diffs
   */
  static reconstructVersion(
    targetVersion: Version,
    allVersions: Version[]
  ): string {
    // If target is a snapshot, return its content directly
    if (targetVersion.type === 'snapshot') {
      return targetVersion.content || '';
    }

    // Sort versions by timestamp (oldest first for forward reconstruction)
    const sortedVersions = [...allVersions]
      .filter(v => v.documentId === targetVersion.documentId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    // Find the target version index
    const targetIndex = sortedVersions.findIndex(v => v.id === targetVersion.id);
    if (targetIndex === -1) {
      throw new Error('Target version not found');
    }

    // Find the nearest snapshot before or at the target version
    let snapshotIndex = -1;
    for (let i = targetIndex; i >= 0; i--) {
      if (sortedVersions[i].type === 'snapshot') {
        snapshotIndex = i;
        break;
      }
    }

    if (snapshotIndex === -1) {
      throw new Error('No snapshot found before target version');
    }

    // Start with snapshot content
    let reconstructedContent = sortedVersions[snapshotIndex].content || '';

    // Apply forward diffs from snapshot to target
    for (let i = snapshotIndex + 1; i <= targetIndex; i++) {
      const version = sortedVersions[i];
      if (version.type === 'diff' && version.forwardDiff) {
        reconstructedContent = DiffService.applyPatch(
          reconstructedContent,
          version.forwardDiff
        );
      }
    }

    return reconstructedContent;
  }

  /**
   * Get all versions for a document, sorted by timestamp (newest first)
   */
  static getVersionsForDocument(
    documentId: string,
    allVersions: Version[]
  ): Version[] {
    return allVersions
      .filter(v => v.documentId === documentId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Determine if the next version should be a snapshot
   * Returns true every SNAPSHOT_INTERVAL versions
   */
  static shouldCreateSnapshot(
    documentId: string,
    allVersions: Version[]
  ): boolean {
    const documentVersions = this.getVersionsForDocument(documentId, allVersions);

    // First version should always be a snapshot
    if (documentVersions.length === 0) {
      return true;
    }

    // Find the most recent snapshot
    const lastSnapshot = documentVersions.find(v => v.type === 'snapshot');
    if (!lastSnapshot) {
      return true; // No snapshot exists, create one
    }

    // Count versions since last snapshot
    const versionsSinceSnapshot = documentVersions.filter(
      v => v.timestamp > lastSnapshot.timestamp
    ).length;

    return versionsSinceSnapshot >= this.SNAPSHOT_INTERVAL - 1;
  }

  /**
   * Generate visual diff between two versions
   * Returns array of changes for display
   */
  static generateVisualDiff(oldText: string, newText: string): DiffChange[] {
    const diffs = this.dmp.diff_main(oldText, newText);
    this.dmp.diff_cleanupSemantic(diffs);

    return diffs.map(([type, text]) => ({
      type: type === 1 ? 'insert' : type === -1 ? 'delete' : 'equal',
      text
    }));
  }

  /**
   * Calculate number of changes between two versions
   */
  private static calculateChangeCount(oldText: string, newText: string): number {
    const diffs = this.dmp.diff_main(oldText, newText);
    return diffs.filter(([type]) => type !== 0).length;
  }

  /**
   * Convert Version to VersionMetadata for JSON serialization
   */
  static toMetadata(version: Version): VersionMetadata {
    return {
      id: version.id,
      documentId: version.documentId,
      timestamp: version.timestamp.toISOString(),
      type: version.type,
      content: version.content,
      forwardDiff: version.forwardDiff,
      baseVersionId: version.baseVersionId,
      summary: version.summary,
      changeCount: version.changeCount
    };
  }

  /**
   * Convert VersionMetadata to Version (deserialize from JSON)
   */
  static fromMetadata(metadata: VersionMetadata): Version {
    return {
      id: metadata.id,
      documentId: metadata.documentId,
      timestamp: new Date(metadata.timestamp),
      type: metadata.type,
      content: metadata.content,
      forwardDiff: metadata.forwardDiff,
      baseVersionId: metadata.baseVersionId,
      summary: metadata.summary,
      changeCount: metadata.changeCount
    };
  }

  /**
   * Validate that a version chain is complete and can be reconstructed
   */
  static validateVersionChain(versions: Version[]): boolean {
    if (versions.length === 0) return true;

    // Check that there's at least one snapshot
    const hasSnapshot = versions.some(v => v.type === 'snapshot');
    if (!hasSnapshot) return false;

    // Check that all diffs have valid forward diffs
    const allDiffsValid = versions
      .filter(v => v.type === 'diff')
      .every(v => v.forwardDiff && v.forwardDiff.length > 0);

    return allDiffsValid;
  }
}
