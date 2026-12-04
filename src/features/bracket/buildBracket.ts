import type { ResolvedTemplateItem } from '../../types';

export interface BracketMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  a: ResolvedTemplateItem | null;
  b: ResolvedTemplateItem | null;
  winnerId: string | null;
  nextMatchId: string | null;
  nextSlot: 0 | 1 | null;
}

export interface BracketRound {
  index: number;
  title: string;
  isPlayIn: boolean;
  matches: BracketMatch[];
}

export interface BracketState {
  rounds: BracketRound[];
  champion: ResolvedTemplateItem | null;
}

export function shuffleItems<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getMainRoundTitle(matchCount: number): string {
  switch (matchCount) {
    case 8:
      return '1/8 финала';
    case 4:
      return 'Четвертьфинал';
    case 2:
      return 'Полуфинал';
    case 1:
      return 'Финал';
    default:
      return `Раунд (${matchCount})`;
  }
}

/**
 * Builds a single-elimination bracket for even counts 8..16.
 * - 8 or 16: clean power-of-two bracket (3 or 4 rounds).
 * - 10, 12, 14: includes an initial Play-in round reducing the field to 8,
 *   with remaining participants receiving a bye directly into the Quarterfinals.
 */
export function buildBracket(items: ResolvedTemplateItem[]): BracketState {
  const n = items.length;
  if (n < 2) {
    return { rounds: [], champion: items[0] ?? null };
  }

  const isPowerOfTwo = (n & (n - 1)) === 0;
  const rounds: BracketRound[] = [];

  if (isPowerOfTwo) {
    const totalRounds = Math.log2(n);
    for (let r = 0; r < totalRounds; r++) {
      const matchCount = n / Math.pow(2, r + 1);
      const matches: BracketMatch[] = [];
      for (let m = 0; m < matchCount; m++) {
        const isLast = r === totalRounds - 1;
        matches.push({
          id: `r${r}-m${m}`,
          roundIndex: r,
          matchIndex: m,
          a: r === 0 ? items[m * 2] ?? null : null,
          b: r === 0 ? items[m * 2 + 1] ?? null : null,
          winnerId: null,
          nextMatchId: isLast ? null : `r${r + 1}-m${Math.floor(m / 2)}`,
          nextSlot: isLast ? null : ((m % 2) as 0 | 1),
        });
      }
      rounds.push({
        index: r,
        title: getMainRoundTitle(matchCount),
        isPlayIn: false,
        matches,
      });
    }
    return { rounds, champion: null };
  }

  // Non-power-of-two (e.g., 10, 12, 14): reduce to basePow2 = largest power of 2 < n (8)
  const baseSize = Math.pow(2, Math.floor(Math.log2(n)));
  const playInMatchCount = n - baseSize;
  const playInParticipantsCount = playInMatchCount * 2;
  const byeCount = n - playInParticipantsCount;

  const byeItems = items.slice(0, byeCount);
  const playInItems = items.slice(byeCount);

  // Distribute byes evenly across the base round slots (0..baseSize-1):
  // Fill slot `a` (even indices) of each match first, then slot `b` (odd indices).
  const slotOrder: number[] = [];
  for (let i = 0; i < baseSize; i += 2) slotOrder.push(i);
  for (let i = 1; i < baseSize; i += 2) slotOrder.push(i);

  const byeSlotMap = new Map<number, ResolvedTemplateItem>();
  for (let i = 0; i < byeItems.length; i++) {
    byeSlotMap.set(slotOrder[i], byeItems[i]);
  }

  const playInTargetSlots = slotOrder.slice(byeItems.length);

  // Round 0: Play-in
  const playInMatches: BracketMatch[] = [];
  for (let m = 0; m < playInMatchCount; m++) {
    const targetFlatSlot = playInTargetSlots[m];
    const targetMatchIdx = Math.floor(targetFlatSlot / 2);
    const targetSlot = (targetFlatSlot % 2) as 0 | 1;

    playInMatches.push({
      id: `r0-m${m}`,
      roundIndex: 0,
      matchIndex: m,
      a: playInItems[m * 2] ?? null,
      b: playInItems[m * 2 + 1] ?? null,
      winnerId: null,
      nextMatchId: `r1-m${targetMatchIdx}`,
      nextSlot: targetSlot,
    });
  }

  rounds.push({
    index: 0,
    title: 'Отбор (Play-in)',
    isPlayIn: true,
    matches: playInMatches,
  });

  // Main rounds starting from baseSize (e.g. 8 -> 4 -> 2 -> 1)
  const mainRoundsCount = Math.log2(baseSize);
  for (let mr = 0; mr < mainRoundsCount; mr++) {
    const r = mr + 1;
    const matchCount = baseSize / Math.pow(2, mr + 1);
    const isLast = mr === mainRoundsCount - 1;
    const matches: BracketMatch[] = [];

    for (let m = 0; m < matchCount; m++) {
      const a = mr === 0 ? byeSlotMap.get(m * 2) ?? null : null;
      const b = mr === 0 ? byeSlotMap.get(m * 2 + 1) ?? null : null;

      matches.push({
        id: `r${r}-m${m}`,
        roundIndex: r,
        matchIndex: m,
        a,
        b,
        winnerId: null,
        nextMatchId: isLast ? null : `r${r + 1}-m${Math.floor(m / 2)}`,
        nextSlot: isLast ? null : ((m % 2) as 0 | 1),
      });
    }

    rounds.push({
      index: r,
      title: getMainRoundTitle(matchCount),
      isPlayIn: false,
      matches,
    });
  }

  return { rounds, champion: null };
}

export function pickBracketWinner(
  state: BracketState,
  matchId: string,
  winner: ResolvedTemplateItem,
): BracketState {
  const nextRounds: BracketRound[] = state.rounds.map((r) => ({
    ...r,
    matches: r.matches.map((m) => ({ ...m })),
  }));

  const matchMap = new Map<string, BracketMatch>();
  for (const r of nextRounds) {
    for (const m of r.matches) {
      matchMap.set(m.id, m);
    }
  }

  const target = matchMap.get(matchId);
  if (!target) return state;
  if (target.a?.id !== winner.id && target.b?.id !== winner.id) {
    return state;
  }

  const previousWinnerId = target.winnerId;
  target.winnerId = winner.id;

  // Clear downstream if changing a previous choice
  if (previousWinnerId && previousWinnerId !== winner.id) {
    clearDownstream(matchMap, target.nextMatchId, target.nextSlot, previousWinnerId);
  }

  let champion = state.champion;

  if (target.nextMatchId && target.nextSlot !== null) {
    const nextMatch = matchMap.get(target.nextMatchId);
    if (nextMatch) {
      if (target.nextSlot === 0) {
        nextMatch.a = winner;
      } else {
        nextMatch.b = winner;
      }
    }
    if (previousWinnerId && champion?.id === previousWinnerId) {
      champion = null;
    }
  } else {
    champion = winner;
  }

  return { rounds: nextRounds, champion };
}

function clearDownstream(
  matchMap: Map<string, BracketMatch>,
  matchId: string | null,
  slot: 0 | 1 | null,
  removedItemId: string,
) {
  if (!matchId || slot === null) return;
  const match = matchMap.get(matchId);
  if (!match) return;

  if (slot === 0 && match.a?.id === removedItemId) {
    match.a = null;
  } else if (slot === 1 && match.b?.id === removedItemId) {
    match.b = null;
  }

  if (match.winnerId === removedItemId) {
    match.winnerId = null;
    clearDownstream(matchMap, match.nextMatchId, match.nextSlot, removedItemId);
  }
}

export interface PlayableMatchInfo {
  round: BracketRound;
  match: BracketMatch;
  matchNumberInRound: number;
  totalInRound: number;
  completedMatches: number;
  totalMatches: number;
  isFinal: boolean;
}

export function getNextPlayableMatch(state: BracketState): PlayableMatchInfo | null {
  const totalMatches = state.rounds.reduce((sum, r) => sum + r.matches.length, 0);
  const completedMatches = state.rounds.reduce(
    (sum, r) => sum + r.matches.filter((m) => m.winnerId !== null).length,
    0,
  );

  for (let rIdx = 0; rIdx < state.rounds.length; rIdx++) {
    const round = state.rounds[rIdx];
    for (let mIdx = 0; mIdx < round.matches.length; mIdx++) {
      const match = round.matches[mIdx];
      if (match.a && match.b && match.winnerId === null) {
        return {
          round,
          match,
          matchNumberInRound: mIdx + 1,
          totalInRound: round.matches.length,
          completedMatches,
          totalMatches,
          isFinal: rIdx === state.rounds.length - 1,
        };
      }
    }
  }

  return null;
}

export interface BracketPick {
  matchId: string;
  winner: ResolvedTemplateItem;
}

export function replayBracketHistory(
  initialState: BracketState,
  picks: BracketPick[],
): BracketState {
  return picks.reduce(
    (acc, pick) => pickBracketWinner(acc, pick.matchId, pick.winner),
    initialState,
  );
}

