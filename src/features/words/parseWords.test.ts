import { describe, expect, it } from 'vitest';
import { DEFAULT_RU_WORDS } from './defaultRu';
import { serializeWordsMd, serializeWordsTxt } from './exportWords';
import { countByLength, parseWords } from './parseWords';

describe('parseWords & exportWords', () => {
  it('splits by spaces and newlines, normalizes Ё -> Е, strips punctuation, deduplicates', () => {
    const raw = 'арбуз   ёлка,\nдорога!\n\nАРБУЗ лампа\tкнига.';
    const { added, rejected } = parseWords(raw);
    expect(added).toEqual(['АРБУЗ', 'ЕЛКА', 'ДОРОГА', 'ЛАМПА', 'КНИГА']);
    expect(rejected).toEqual([{ raw: 'АРБУЗ', reason: 'duplicate' }]);
  });

  it('rejects non-cyrillic, too short (<4), and too long (>8) words with reasons', () => {
    const raw = 'hello дом суперслово котик 12345';
    const { added, rejected } = parseWords(raw);
    expect(added).toEqual(['КОТИК']);
    expect(rejected).toEqual([
      { raw: 'hello', reason: 'non_cyrillic' },
      { raw: 'дом', reason: 'too_short' },
      { raw: 'суперслово', reason: 'too_long' },
      { raw: '12345', reason: 'non_cyrillic' },
    ]);
  });

  it('roundtrips .txt export and import', () => {
    const words = ['АРКА', 'ЛАМПА', 'ДОРОГА', 'АБРИКОС', 'АПЕЛЬСИН'];
    const txt = serializeWordsTxt(words);
    const { added, rejected } = parseWords(txt);
    expect(added).toEqual(words);
    expect(rejected).toEqual([]);
  });

  it('roundtrips .md export and import without importing headings', () => {
    const words = ['АРКА', 'ЛАМПА', 'ДОРОГА', 'АБРИКОС', 'АПЕЛЬСИН'];
    const md = serializeWordsMd('Мой словарь', words);
    expect(md).toContain('# Мой словарь');
    expect(md).toContain('## 5 букв');
    expect(md).toContain('- ЛАМПА');

    const { added, rejected } = parseWords(md, [], { isMarkdown: true });
    expect(added).toEqual(words);
    expect(rejected).toEqual([]);
  });

  it('has valid built-in Russian word list across lengths 4..8', () => {
    const counts = countByLength(DEFAULT_RU_WORDS);
    for (const len of [4, 5, 6, 7, 8]) {
      expect(counts[len]).toBeGreaterThanOrEqual(50);
    }
    const { added, rejected } = parseWords(DEFAULT_RU_WORDS.join(' '));
    expect(rejected).toEqual([]);
    expect(added.length).toBe(DEFAULT_RU_WORDS.length);
  });
});
