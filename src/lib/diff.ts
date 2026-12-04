/** Line-based diff using LCS (pure, unit-tested). */

export type DiffOp = { type: 'equal' | 'add' | 'remove'; text: string };

export function diffLines(a: string, b: string, opts: { ignoreWhitespace?: boolean; ignoreCase?: boolean } = {}): DiffOp[] {
  const A = a === '' ? [] : a.split(/\r\n|\r|\n/);
  const B = b === '' ? [] : b.split(/\r\n|\r|\n/);
  const norm = (s: string) => {
    let t = s;
    if (opts.ignoreWhitespace) t = t.replace(/\s+/g, ' ').trim();
    if (opts.ignoreCase) t = t.toLowerCase();
    return t;
  };
  const na = A.map(norm);
  const nb = B.map(norm);
  const n = A.length;
  const m = B.length;
  // DP table of LCS lengths
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = na[i] === nb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (na[i] === nb[j]) {
      ops.push({ type: 'equal', text: A[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'remove', text: A[i++] });
    } else {
      ops.push({ type: 'add', text: B[j++] });
    }
  }
  while (i < n) ops.push({ type: 'remove', text: A[i++] });
  while (j < m) ops.push({ type: 'add', text: B[j++] });
  return ops;
}
