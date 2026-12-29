import type { NpcId } from '../../content/data/npcs';
import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';

// Maren's Weave (docs/chapter-4-graslatten.md, step 7): Craft, Kin and Thought in
// one. It makes them want what she wants, and it never fails. Afterwards there is
// nobody left there to give her anything, so those who had are not in her Hearth
// any more. Nothing in the game says so.

/** All three in one, from Gråslätten on. */
export const canReachInto = (s: Readonly<GameState>): boolean => s.chapter >= 4 && (['craft', 'kin', 'thought'] as const).every((d) => s.domains.includes(d));

/** Why it can't be used on them, or null if it can. */
export function cannotReach(s: Readonly<GameState>, id: NpcId): string | null {
  const n = s.npcs[id];
  if (!canReachInto(s)) return 'You do not hold all of it.';
  if (n.gone) return 'They are not here.';
  if (n.hollowed) return 'There is nobody in there to reach.';
  if (n.wants) return 'They want it already.';
  return null;
}

export function reachInto(s: GameState, t: Tuning, id: NpcId): void {
  const why = cannotReach(s, id);
  if (why || !A.spendPower(s, t.reachCost)) throw new Error(`She can't reach into "${id}": ${why ?? 'not enough Power'}`);
  makeWant(s, t, id);
}

/** What it does, however many it is aimed at. */
export function makeWant(s: GameState, t: Tuning, id: NpcId): void {
  s.npcs[id].wants = true;
  A.clampPower(s, t);
}
