export type LetterState = 'correct' | 'present' | 'absent' | 'empty';

export const MAX_ATTEMPTS = 6;

export function normalizeWord(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/Ё/g, 'Е')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function detectAlphabet(normalizedWord: string): 'ru' | 'en' {
  return /[А-Я]/.test(normalizedWord) ? 'ru' : 'en';
}

export const RU_KEYBOARD: string[][] = [
  ['Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ'],
  ['Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э'],
  ['ENTER', 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', 'BACK'],
];

export const EN_KEYBOARD: string[][] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

/**
 * Standard NYT Wordle two-pass evaluation handling duplicate letters accurately.
 */
export function evaluateGuess(guess: string, target: string): LetterState[] {
  const g = normalizeWord(guess);
  const t = normalizeWord(target);
  const len = t.length;
  const result: LetterState[] = new Array(len).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < len; i++) {
    const ch = t[i];
    if (g[i] === ch) {
      result[i] = 'correct';
    } else {
      remaining[ch] = (remaining[ch] ?? 0) + 1;
    }
  }

  for (let i = 0; i < len; i++) {
    if (result[i] === 'correct') continue;
    const ch = g[i];
    if (ch && (remaining[ch] ?? 0) > 0) {
      result[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return result;
}

const STATE_PRIORITY: Record<LetterState, number> = {
  empty: 0,
  absent: 1,
  present: 2,
  correct: 3,
};

export function mergeKeyStates(
  guesses: string[],
  evaluations: LetterState[][],
): Record<string, LetterState> {
  const map: Record<string, LetterState> = {};

  for (let row = 0; row < guesses.length; row++) {
    const word = guesses[row];
    const evalRow = evaluations[row];
    if (!evalRow) continue;
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const nextState = evalRow[i];
      const cur = map[ch] ?? 'empty';
      if (STATE_PRIORITY[nextState] > STATE_PRIORITY[cur]) {
        map[ch] = nextState;
      }
    }
  }

  return map;
}

/**
 * Number of 3x3 photo cover tiles opened based on wrong attempts.
 */
export function getRevealedTileCount(wrongAttempts: number, isFinished: boolean): number {
  if (isFinished) return 9;
  const schedule = [0, 1, 3, 5, 6, 7, 9];
  const idx = Math.max(0, Math.min(wrongAttempts, schedule.length - 1));
  return schedule[idx];
}
