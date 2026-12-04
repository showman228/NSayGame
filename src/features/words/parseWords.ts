export const MIN_WORD_LEN = 4;
export const MAX_WORD_LEN = 8;
export const ALLOWED_WORD_LENGTHS = [4, 5, 6, 7, 8] as const;

export type WordRejectReason = 'non_cyrillic' | 'too_short' | 'too_long' | 'duplicate';

export interface RejectedWord {
  raw: string;
  reason: WordRejectReason;
}

export interface ParseWordsResult {
  added: string[];
  rejected: RejectedWord[];
}

const CYRILLIC_ONLY = /^[А-Я]+$/;

/**
 * Strips markdown formatting markers (# headings, bullet dashes/asterisks, list numbers, backticks)
 * so exported .md files can be imported back cleanly without picking up headings like "## 5 букв".
 */
function preprocessMarkdown(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      // Skip markdown headings (e.g. "# Мой словарь", "## 5 букв")
      if (/^#{1,6}\s+/.test(trimmed)) {
        return '';
      }
      // Strip leading list markers (- , * , + , 1. )
      return trimmed.replace(/^(?:[-*+]|\d+\.)\s+/, '');
    })
    .join('\n');
}

/**
 * Splits raw input by whitespace (spaces, tabs, newlines), normalizes (UPPERCASE, Ё -> Е),
 * strips edge punctuation, validates Cyrillic-only and length 4..8, and deduplicates.
 */
export function parseWords(
  rawText: string,
  existingWords: string[] = [],
  options?: { isMarkdown?: boolean },
): ParseWordsResult {
  const source = options?.isMarkdown ? preprocessMarkdown(rawText) : rawText;
  const tokens = source.split(/\s+/).filter(Boolean);

  const seen = new Set(existingWords.map((w) => w.toUpperCase().replace(/Ё/g, 'Е')));
  const added: string[] = [];
  const rejected: RejectedWord[] = [];

  for (const token of tokens) {
    // Trim edge punctuation & markdown inline symbols
    const cleaned = token
      .replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '')
      .toUpperCase()
      .replace(/Ё/g, 'Е');

    if (!cleaned) continue;

    if (!CYRILLIC_ONLY.test(cleaned)) {
      rejected.push({ raw: token, reason: 'non_cyrillic' });
      continue;
    }

    if (cleaned.length < MIN_WORD_LEN) {
      rejected.push({ raw: token, reason: 'too_short' });
      continue;
    }

    if (cleaned.length > MAX_WORD_LEN) {
      rejected.push({ raw: token, reason: 'too_long' });
      continue;
    }

    if (seen.has(cleaned)) {
      rejected.push({ raw: token, reason: 'duplicate' });
      continue;
    }

    seen.add(cleaned);
    added.push(cleaned);
  }

  return { added, rejected };
}

export function formatRejectReason(reason: WordRejectReason): string {
  switch (reason) {
    case 'non_cyrillic':
      return 'не кириллица';
    case 'too_short':
      return '< 4 букв';
    case 'too_long':
      return '> 8 букв';
    case 'duplicate':
      return 'повтор';
  }
}

export function countByLength(words: string[]): Record<number, number> {
  const counts: Record<number, number> = { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 };
  for (const w of words) {
    if (w.length >= MIN_WORD_LEN && w.length <= MAX_WORD_LEN) {
      counts[w.length] = (counts[w.length] ?? 0) + 1;
    }
  }
  return counts;
}
