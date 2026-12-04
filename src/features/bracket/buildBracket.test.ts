import { describe, expect, it } from 'vitest';
import type { ResolvedTemplateItem } from '../../types';
import {
  buildBracket,
  getNextPlayableMatch,
  pickBracketWinner,
  replayBracketHistory,
  type BracketPick,
} from './buildBracket';

function makeParticipants(count: number): ResolvedTemplateItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Team ${i + 1}`,
    imageUrl: `blob:p${i + 1}`,
    posterUrl: `blob:p${i + 1}`,
    kind: 'image',
  }));
}

describe('buildBracket', () => {
  it('builds a clean 3-round bracket for 8 participants', () => {
    const state = buildBracket(makeParticipants(8));
    expect(state.rounds).toHaveLength(3);
    expect(state.rounds.map((r) => r.matches.length)).toEqual([4, 2, 1]);
    expect(state.rounds[0].isPlayIn).toBe(false);
  });

  it('builds a clean 4-round bracket for 16 participants', () => {
    const state = buildBracket(makeParticipants(16));
    expect(state.rounds).toHaveLength(4);
    expect(state.rounds.map((r) => r.matches.length)).toEqual([8, 4, 2, 1]);
    expect(state.rounds[0].isPlayIn).toBe(false);
  });

  it.each([
    [10, 2, 6],
    [12, 4, 4],
    [14, 6, 2],
  ])(
    'builds play-in round for %d participants (%d play-in matches, %d byes)',
    (count, expectedPlayIn, expectedByes) => {
      const state = buildBracket(makeParticipants(count));
      expect(state.rounds).toHaveLength(4);
      expect(state.rounds[0].isPlayIn).toBe(true);
      expect(state.rounds[0].matches).toHaveLength(expectedPlayIn);
      expect(state.rounds[1].matches).toHaveLength(4);

      // Count pre-filled bye slots in QF (round 1)
      let byeSlots = 0;
      for (const m of state.rounds[1].matches) {
        if (m.a) byeSlots++;
        if (m.b) byeSlots++;
      }
      expect(byeSlots).toBe(expectedByes);
      expect(byeSlots + expectedPlayIn).toBe(8);
    },
  );

  it('advances winners to champion and cascades when a prior pick changes', () => {
    const items = makeParticipants(8);
    let state = buildBracket(items);

    // Play QF
    for (const m of state.rounds[0].matches) {
      state = pickBracketWinner(state, m.id, m.a!);
    }
    // Play SF
    for (const m of state.rounds[1].matches) {
      state = pickBracketWinner(state, m.id, m.a!);
    }
    // Play Final
    const finalMatch = state.rounds[2].matches[0];
    state = pickBracketWinner(state, finalMatch.id, finalMatch.a!);
    expect(state.champion?.id).toBe('p1');

    // Change QF0 winner from p1 to p2 -> should clear p1 from SF0, Final, and champion
    const qf0 = state.rounds[0].matches[0];
    state = pickBracketWinner(state, qf0.id, qf0.b!);
    expect(state.rounds[1].matches[0].a?.id).toBe('p2');
    expect(state.rounds[1].matches[0].winnerId).toBeNull();
    expect(state.rounds[2].matches[0].a).toBeNull();
    expect(state.champion).toBeNull();
  });

  it('plays duels sequentially for 12 participants: 4 play-ins, then QF, SF, Final (11 total)', () => {
    const initial = buildBracket(makeParticipants(12));
    const picks: BracketPick[] = [];
    let state = initial;
    let duelCount = 0;

    while (!state.champion) {
      const next = getNextPlayableMatch(state);
      expect(next).not.toBeNull();
      if (!next) break;

      if (duelCount < 4) {
        expect(next.round.isPlayIn).toBe(true);
      } else {
        expect(next.round.isPlayIn).toBe(false);
      }

      // Every duel must have 2 real participants (byes never appear as duels)
      expect(next.match.a).not.toBeNull();
      expect(next.match.b).not.toBeNull();

      picks.push({ matchId: next.match.id, winner: next.match.a! });
      state = replayBracketHistory(initial, picks);
      duelCount++;
    }

    // Single elimination with 12 participants always requires N - 1 = 11 matches
    expect(duelCount).toBe(11);
    expect(state.champion).not.toBeNull();
    expect(getNextPlayableMatch(state)).toBeNull();

    // Undo final pick -> returns to Final match
    const undone = replayBracketHistory(initial, picks.slice(0, -1));
    expect(undone.champion).toBeNull();
    const finalAgain = getNextPlayableMatch(undone);
    expect(finalAgain?.isFinal).toBe(true);
  });
});
