import DiffMatchPatch from 'diff-match-patch';

/**
 * Service for generating and applying text diffs using diff-match-patch library
 * Uses forward diffs: apply diff to oldText to get newText (going forward in time)
 * Combined with periodic snapshots for efficient version reconstruction
 */
export class DiffService {
  private static dmp = new DiffMatchPatch();

  /**
   * Generate a forward diff from oldText to newText
   * This patch can be applied to oldText to get newText (going forward in time)
   */
  static generateForwardDiff(oldText: string, newText: string): string {
    const diffs = this.dmp.diff_main(oldText, newText);
    this.dmp.diff_cleanupSemantic(diffs);
    const patches = this.dmp.patch_make(oldText, diffs);
    return this.dmp.patch_toText(patches);
  }

  /**
   * Apply a forward diff patch to text
   * Used to reconstruct newer versions by going forward in time
   */
  static applyPatch(text: string, patchText: string): string {
    const patches = this.dmp.patch_fromText(patchText);
    const [patchedText, results] = this.dmp.patch_apply(patches, text);

    // Check if all patches applied successfully
    const allSuccess = results.every(result => result === true);
    if (!allSuccess) {
      console.warn('Some patches failed to apply cleanly');
    }

    return patchedText;
  }

  /**
   * Calculate the size of a diff in bytes
   * Useful for monitoring storage efficiency
   */
  static getDiffSize(patchText: string): number {
    return new Blob([patchText]).size;
  }

  /**
   * Check if two texts are identical (no diff needed)
   */
  static areTextsEqual(text1: string, text2: string): boolean {
    return text1 === text2;
  }
}
