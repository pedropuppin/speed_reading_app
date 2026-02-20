import { describe, it, expect } from 'vitest';
import { splitIntoWords, tokenize, buildChunks, countWords } from '../text-parser.js';

describe('splitIntoWords', () => {
  it('splits by whitespace', () => {
    expect(splitIntoWords('hello world')).toEqual(['hello', 'world']);
  });

  it('handles multiple spaces and newlines', () => {
    expect(splitIntoWords('one\ntwo  three\r\nfour')).toEqual([
      'one', 'two', 'three', 'four',
    ]);
  });

  it('filters empty strings', () => {
    expect(splitIntoWords('  ')).toEqual([]);
  });
});

describe('tokenize', () => {
  const opts = { dot: 3.0, colon: 2.0, comma: 1.5, bracket: 1.2 };

  it('assigns correct ORP index', () => {
    const tokens = tokenize(['I', 'am', 'gets', 'hello', 'reading'], opts);
    expect(tokens[0].orpIndex).toBe(0); // 'I' length 1
    expect(tokens[1].orpIndex).toBe(1); // 'am' length 2
    expect(tokens[2].orpIndex).toBe(2); // 'gets' length 4 → strip punct → 4
    expect(tokens[3].orpIndex).toBe(2); // 'hello' length 5
    expect(tokens[4].orpIndex).toBe(3); // 'reading' length 7
  });

  it('assigns pause multiplier from trailing punctuation', () => {
    const tokens = tokenize(['hello.', 'world'], opts);
    expect(tokens[0].pauseMultiplier).toBe(3.0);
    expect(tokens[1].pauseMultiplier).toBe(1.0);
  });

  it('preserves word position', () => {
    const tokens = tokenize(['a', 'b', 'c'], opts);
    expect(tokens.map((t) => t.position)).toEqual([0, 1, 2]);
  });
});

describe('buildChunks', () => {
  const words = ['The', 'quick', 'brown', 'fox'];
  const opts = { dot: 3.0, colon: 2.0, comma: 1.5, bracket: 1.2 };

  it('builds single-word chunks', () => {
    const tokens = tokenize(words, opts);
    const chunks = buildChunks(tokens, 1, 300);
    expect(chunks.length).toBe(4);
    expect(chunks[0].tokens[0].word).toBe('The');
    expect(chunks[0].startIndex).toBe(0);
  });

  it('builds 2-word chunks', () => {
    const tokens = tokenize(words, opts);
    const chunks = buildChunks(tokens, 2, 300);
    expect(chunks.length).toBe(2);
    expect(chunks[0].tokens.map((t) => t.word)).toEqual(['The', 'quick']);
  });

  it('duration formula: 60000/wpm * pauseMultiplier * chunkSize', () => {
    const tokens = tokenize(['hello.'], opts);
    const chunks = buildChunks(tokens, 1, 300);
    const expected = (60_000 / 300) * 3.0 * 1;
    expect(chunks[0].durationMs).toBeCloseTo(expected);
  });
});

describe('countWords', () => {
  it('counts words correctly', () => {
    expect(countWords('one two three')).toBe(3);
    expect(countWords('')).toBe(0);
  });
});
