/**
 * ORP — Optimal Recognition Point
 *
 * Returns the 0-based index of the focal letter for a given word length.
 *
 * | Length | ORP index |
 * |--------|-----------|
 * | 1      | 0         |
 * | 2–3    | 1         |
 * | 4–5    | 2         |
 * | 6–9    | 3         |
 * | 10–13  | 4         |
 * | 14+    | 5         |
 */
export function getOrpIndex(wordLength: number): number {
  if (wordLength <= 1) return 0;
  if (wordLength <= 3) return 1;
  if (wordLength <= 5) return 2;
  if (wordLength <= 9) return 3;
  if (wordLength <= 13) return 4;
  return 5;
}

/**
 * Returns the pause multiplier based on the trailing character of a word.
 *
 * Checks only the last non-space character.
 */
export function getPauseMultiplier(
  word: string,
  opts: {
    dot: number;
    colon: number;
    comma: number;
    bracket: number;
  } = { dot: 3.0, colon: 2.0, comma: 1.5, bracket: 1.2 },
): number {
  if (!word) return 1.0;

  const lastChar = word[word.length - 1];

  if ('.!?'.includes(lastChar)) return opts.dot;
  if (':—'.includes(lastChar)) return opts.colon;
  if (',;'.includes(lastChar)) return opts.comma;
  if (`()"'`.includes(lastChar)) return opts.bracket;

  return 1.0;
}
