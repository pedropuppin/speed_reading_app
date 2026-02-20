import { describe, it, expect } from 'vitest';
import { getOrpIndex, getPauseMultiplier } from '../orp.js';

describe('getOrpIndex', () => {
  it('returns 0 for 1-letter words', () => {
    expect(getOrpIndex(1)).toBe(0);
  });

  it('returns 1 for 2-3 letter words', () => {
    expect(getOrpIndex(2)).toBe(1);
    expect(getOrpIndex(3)).toBe(1);
  });

  it('returns 2 for 4-5 letter words', () => {
    expect(getOrpIndex(4)).toBe(2);
    expect(getOrpIndex(5)).toBe(2);
  });

  it('returns 3 for 6-9 letter words', () => {
    expect(getOrpIndex(6)).toBe(3);
    expect(getOrpIndex(9)).toBe(3);
  });

  it('returns 4 for 10-13 letter words', () => {
    expect(getOrpIndex(10)).toBe(4);
    expect(getOrpIndex(13)).toBe(4);
  });

  it('returns 5 for 14+ letter words', () => {
    expect(getOrpIndex(14)).toBe(5);
    expect(getOrpIndex(20)).toBe(5);
  });
});

describe('getPauseMultiplier', () => {
  const opts = { dot: 3.0, colon: 2.0, comma: 1.5, bracket: 1.2 };

  it('returns 3.0 for words ending in . ! ?', () => {
    expect(getPauseMultiplier('hello.', opts)).toBe(3.0);
    expect(getPauseMultiplier('really!', opts)).toBe(3.0);
    expect(getPauseMultiplier('why?', opts)).toBe(3.0);
  });

  it('returns 2.0 for words ending in : or —', () => {
    expect(getPauseMultiplier('note:', opts)).toBe(2.0);
    expect(getPauseMultiplier('word—', opts)).toBe(2.0);
  });

  it('returns 1.5 for words ending in , or ;', () => {
    expect(getPauseMultiplier('however,', opts)).toBe(1.5);
    expect(getPauseMultiplier('thus;', opts)).toBe(1.5);
  });

  it('returns 1.2 for words ending in bracket/quote characters', () => {
    expect(getPauseMultiplier("said'", opts)).toBe(1.2);
    expect(getPauseMultiplier('hello)', opts)).toBe(1.2);
    expect(getPauseMultiplier('hello"', opts)).toBe(1.2);
  });

  it('returns 1.0 for plain words', () => {
    expect(getPauseMultiplier('hello', opts)).toBe(1.0);
    expect(getPauseMultiplier('world', opts)).toBe(1.0);
  });
});
