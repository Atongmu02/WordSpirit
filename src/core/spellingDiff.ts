import type { SpellingDiffInfo } from './types';

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function normalizeSpelling(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Detects whether a spelling attempt is "just one letter off" (substitution,
 * deletion, insertion, or adjacent transposition) and pinpoints the exact position.
 */
export function analyzeSpellingDiff(expectedRaw: string, actualRaw: string): SpellingDiffInfo {
  const expected = normalizeSpelling(expectedRaw);
  const actual = normalizeSpelling(actualRaw);

  if (expected === actual) {
    return {
      isNearMiss: false,
      distance: 0,
      expected,
      actual,
      mismatchIndex: -1,
      kind: 'other',
      hintText: '',
    };
  }

  // Check adjacent transposition (e.g., reluctant vs reluctnat)
  if (expected.length === actual.length) {
    const diffs: number[] = [];
    for (let i = 0; i < expected.length; i++) {
      if (expected[i] !== actual[i]) diffs.push(i);
    }
    if (
      diffs.length === 2 &&
      diffs[1] === diffs[0] + 1 &&
      expected[diffs[0]] === actual[diffs[1]] &&
      expected[diffs[1]] === actual[diffs[0]]
    ) {
      const pos = diffs[0] + 1;
      return {
        isNearMiss: true,
        distance: 1,
        expected,
        actual,
        mismatchIndex: diffs[0],
        kind: 'transposition',
        hintText: `就差一点：第 ${pos} 和第 ${pos + 1} 个字母顺序写反了。`,
      };
    }
    if (diffs.length === 1) {
      const idx = diffs[0];
      return {
        isNearMiss: true,
        distance: 1,
        expected,
        actual,
        mismatchIndex: idx,
        kind: 'substitution',
        hintText: `就差一个字母：第 ${idx + 1} 位（你写了 "${actual[idx]}"）再核对一下。`,
      };
    }
  }

  // Check single deletion (user missed 1 letter)
  if (actual.length + 1 === expected.length) {
    let i = 0;
    while (i < actual.length && expected[i] === actual[i]) i++;
    if (expected.slice(i + 1) === actual.slice(i)) {
      return {
        isNearMiss: true,
        distance: 1,
        expected,
        actual,
        mismatchIndex: i,
        kind: 'deletion',
        hintText: `就差一个字母：第 ${i + 1} 位附近少写了一个字母。`,
      };
    }
  }

  // Check single insertion (user typed 1 extra letter)
  if (actual.length === expected.length + 1) {
    let i = 0;
    while (i < expected.length && expected[i] === actual[i]) i++;
    if (actual.slice(i + 1) === expected.slice(i)) {
      return {
        isNearMiss: true,
        distance: 1,
        expected,
        actual,
        mismatchIndex: i,
        kind: 'insertion',
        hintText: `就差一个字母：第 ${i + 1} 位多写了一个 "${actual[i]}"。`,
      };
    }
  }

  const dist = levenshtein(expected, actual);
  return {
    isNearMiss: false,
    distance: dist,
    expected,
    actual,
    mismatchIndex: -1,
    kind: 'other',
    hintText: '',
  };
}
