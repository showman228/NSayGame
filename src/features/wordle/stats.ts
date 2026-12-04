export interface WordleStats {
  played: number;
  won: number;
  currentStreak: number;
  maxStreak: number;
  distribution: [number, number, number, number, number, number];
}

const STATS_PREFIX = 'nsaygame_wordle_stats_v2_len_';

function makeEmpty(): WordleStats {
  return {
    played: 0,
    won: 0,
    currentStreak: 0,
    maxStreak: 0,
    distribution: [0, 0, 0, 0, 0, 0],
  };
}

export function loadWordleStats(wordLength = 5): WordleStats {
  try {
    const raw = localStorage.getItem(`${STATS_PREFIX}${wordLength}`);
    if (!raw) return makeEmpty();
    const parsed = JSON.parse(raw) as Partial<WordleStats>;
    return {
      played: parsed.played ?? 0,
      won: parsed.won ?? 0,
      currentStreak: parsed.currentStreak ?? 0,
      maxStreak: parsed.maxStreak ?? 0,
      distribution:
        Array.isArray(parsed.distribution) && parsed.distribution.length === 6
          ? (parsed.distribution as WordleStats['distribution'])
          : [0, 0, 0, 0, 0, 0],
    };
  } catch {
    return makeEmpty();
  }
}

export function recordWordleResult(
  won: boolean,
  attemptsUsed: number,
  wordLength = 5,
): WordleStats {
  const prev = loadWordleStats(wordLength);
  const next: WordleStats = {
    played: prev.played + 1,
    won: prev.won + (won ? 1 : 0),
    currentStreak: won ? prev.currentStreak + 1 : 0,
    maxStreak: won ? Math.max(prev.maxStreak, prev.currentStreak + 1) : prev.maxStreak,
    distribution: [...prev.distribution] as WordleStats['distribution'],
  };

  if (won && attemptsUsed >= 1 && attemptsUsed <= 6) {
    next.distribution[attemptsUsed - 1] += 1;
  }

  try {
    localStorage.setItem(`${STATS_PREFIX}${wordLength}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  return next;
}
