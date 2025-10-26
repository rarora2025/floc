import DiffMatchPatch from 'diff-match-patch';

const dmp = new DiffMatchPatch();

export interface DiffSegment {
  type: 'equal' | 'insert' | 'delete';
  text: string;
}

/**
 * Compute diff between two texts
 */
export function computeDiff(original: string, modified: string): DiffSegment[] {
  const diffs = dmp.diff_main(original, modified);
  dmp.diff_cleanupSemantic(diffs);

  return diffs.map(([type, text]) => ({
    type: type === 0 ? 'equal' : type === 1 ? 'insert' : 'delete',
    text,
  }));
}

/**
 * Apply a patch to text
 */
export function applyPatch(original: string, patch: string): string {
  const patches = dmp.patch_fromText(patch);
  const [result] = dmp.patch_apply(patches, original);
  return result;
}

/**
 * Create a patch from original to modified
 */
export function createPatch(original: string, modified: string): string {
  const diffs = dmp.diff_main(original, modified);
  const patches = dmp.patch_make(original, diffs);
  return dmp.patch_toText(patches);
}

/**
 * Format diff for display
 */
export function formatDiff(segments: DiffSegment[]): string {
  return segments
    .map((seg) => {
      switch (seg.type) {
        case 'insert':
          return `[+${seg.text}+]`;
        case 'delete':
          return `[-${seg.text}-]`;
        default:
          return seg.text;
      }
    })
    .join('');
}

/**
 * Get statistics about the diff
 */
export function getDiffStats(segments: DiffSegment[]): {
  additions: number;
  deletions: number;
  unchanged: number;
} {
  const stats = {
    additions: 0,
    deletions: 0,
    unchanged: 0,
  };

  segments.forEach((seg) => {
    switch (seg.type) {
      case 'insert':
        stats.additions += seg.text.length;
        break;
      case 'delete':
        stats.deletions += seg.text.length;
        break;
      case 'equal':
        stats.unchanged += seg.text.length;
        break;
    }
  });

  return stats;
}
