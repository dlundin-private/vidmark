import { HEARD } from '../../content/data/heard';
import type { WalkerId } from '../../content/data/walkers';
import type { GameState } from '../state/GameState';
import { heard } from './evening';
import { turned, walkerDef } from './night';
import { hasThought } from './thought';

// A pole that calls (docs/chapter-3-runhem.md, step 8): Craft and Thought in one
// Weave. A road-pole says one thing Signe has heard to whoever goes past it,
// until morning. To anyone it isn't meant for, it is only a pole. What someone has
// given her she can put there too: it is hers to put, and going past they have it
// again for a moment, as with Remind.

const poleFlag = (id: number) => `pole_${id}`;

/** She holds both domains, and has something to put in a pole. */
export const canShapePole = (s: Readonly<GameState>): boolean => hasThought(s) && heard(s).length > 0;

export const heardDef = (id: string) => {
  const h = HEARD.find((q) => q.id === id);
  if (!h) throw new Error(`Nobody tells "${id}"`);
  return h;
};

/** What a pole says, if anything. */
export const poleSays = (s: Readonly<GameState>, id: number): string | null => {
  const v = s.flags[poleFlag(id)];
  return typeof v === 'string' ? v : null;
};

export function setPole(s: GameState, id: number, what: string): void {
  s.flags[poleFlag(id)] = heardDef(what).id;
}

/** Every pole that says something. */
export const speaking = (s: Readonly<GameState>): { id: number; what: string }[] =>
  Object.entries(s.flags).flatMap(([k, v]) => (/^pole_\d+$/.test(k) && typeof v === 'string' ? [{ id: Number(k.slice(5)), what: v }] : []));

/** Someone goes past a pole. True if it was for them, and they turned round. */
export function goesPast(s: GameState, who: WalkerId, what: string): boolean {
  const { npc } = walkerDef(who);
  if (!npc || heardDef(what).calls !== npc) return false;
  turned(s, who);
  return true;
}
