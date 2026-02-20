import type { Token } from '@speed-reader/types';
import { getOrpIndex, getPauseMultiplier } from './orp.js';

/**
 * Splits raw text into an array of word strings, removing empty entries
 * and normalising whitespace / line-breaks.
 */
export function splitIntoWords(text: string): string[] {
  return text
    .replace(/\r\n/g, ' ')
    .replace(/\r/g, ' ')
    .replace(/\n/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Converts raw words into Token objects with ORP indices and pause multipliers.
 */
export function tokenize(
  words: string[],
  pauseOpts?: Parameters<typeof getPauseMultiplier>[1],
): Token[] {
  return words.map((word, position) => {
    // Strip leading/trailing punctuation only for length calculation
    const clean = word.replace(/^[^a-zA-ZÀ-ÿ0-9]+|[^a-zA-ZÀ-ÿ0-9]+$/g, '');
    const len = clean.length || word.length;

    return {
      word,
      orpIndex: getOrpIndex(len),
      pauseMultiplier: getPauseMultiplier(word, pauseOpts),
      position,
    };
  });
}

/**
 * Groups tokens into display chunks of `chunkSize` words each.
 * The ORP of the chunk is based on the middle token.
 * The pause multiplier of the chunk is that of its last token.
 *
 * @param tokens — flat array of tokens from tokenize()
 * @param chunkSize — words per display (1, 2, 3 …)
 * @param wpm — reading speed for duration calculation
 */
export function buildChunks(
  tokens: Token[],
  chunkSize: number,
  wpm: number,
): import('@speed-reader/types').DisplayChunk[] {
  const msPerWord = 60_000 / wpm;
  const chunks: import('@speed-reader/types').DisplayChunk[] = [];

  for (let i = 0; i < tokens.length; i += chunkSize) {
    const slice = tokens.slice(i, i + chunkSize);
    const lastToken = slice[slice.length - 1];
    const durationMs = msPerWord * lastToken.pauseMultiplier * chunkSize;

    chunks.push({
      tokens: slice,
      startIndex: i,
      durationMs,
    });
  }

  return chunks;
}

/**
 * Count words in a string (rough estimate for metadata).
 */
export function countWords(text: string): number {
  return splitIntoWords(text).length;
}
