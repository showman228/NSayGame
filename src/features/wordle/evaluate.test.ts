import { describe, expect, it } from 'vitest';
import {
  detectAlphabet,
  evaluateGuess,
  getRevealedTileCount,
  mergeKeyStates,
  normalizeWord,
} from './evaluate';

describe('Wordle evaluateGuess', () => {
  it('handles exact matches', () => {
    expect(evaluateGuess('АРСЕНАЛ', 'Арсенал')).toEqual([
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
    ]);
  });

  it('handles duplicate letters without over-marking present', () => {
    // Target: АЛЛА (А:2, Л:2). Guess: ЛАЛА -> pos0 Л(present), pos1 А(present), pos2 Л(correct), pos3 А(correct)
    expect(evaluateGuess('ЛАЛА', 'АЛЛА')).toEqual([
      'present',
      'present',
      'correct',
      'correct',
    ]);

    // Target: БАРС (one А). Guess: АААА -> pos1 is correct, all other А must be absent
    expect(evaluateGuess('АААА', 'БАРС')).toEqual([
      'absent',
      'correct',
      'absent',
      'absent',
    ]);
  });

  it('normalizes spaces, punctuation and Ё to Е', () => {
    expect(normalizeWord('Астон Вилла!')).toBe('АСТОНВИЛЛА');
    expect(normalizeWord('Ёж')).toBe('ЕЖ');
    expect(detectAlphabet('АСТОНВИЛЛА')).toBe('ru');
    expect(detectAlphabet('ARSENAL')).toBe('en');
  });

  it('merges key states preserving highest priority', () => {
    const merged = mergeKeyStates(
      ['БАРС', 'АААА'],
      [
        ['absent', 'present', 'absent', 'absent'],
        ['absent', 'correct', 'absent', 'absent'],
      ],
    );
    expect(merged['А']).toBe('correct');
    expect(merged['Б']).toBe('absent');
  });

  it('reveals 9 tiles when finished', () => {
    expect(getRevealedTileCount(0, false)).toBe(0);
    expect(getRevealedTileCount(1, false)).toBe(1);
    expect(getRevealedTileCount(2, true)).toBe(9);
  });
});
