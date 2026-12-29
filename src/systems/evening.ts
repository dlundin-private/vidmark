import { HEARD, type Heard } from '../../content/data/heard';
import type { NpcId } from '../../content/data/npcs';
import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';

// The evenings in Runhem's hall (docs/chapter-3-runhem.md, step 3). There is
// wood for three tellings, and listening to someone takes one. Taking
// everything takes no time at all, but everyone in there sees it.

/** Those who come in to the hall in the evening: all but Vidar. */
export const TELLERS: readonly NpcId[] = [...new Set(HEARD.map((h) => h.from))];

const FLAG_EVENINGS = 'runhem_evenings';
const FLAG_LEFT = 'tellings_left';
/** The others have gone to bed, and only Ylva is still up (content/ink/thought.ink). */
export const FLAG_EMPTY = 'hall_empty';
const FLAG_BY = 'seen_by';
const tonight = (who: NpcId) => `told_tonight_${who}`;
const heardFlag = (id: string) => `heard_${id}`;

/** How many evenings she has sat there, this one included. */
export const eveningsSat = (s: Readonly<GameState>): number => Number(s.flags[FLAG_EVENINGS] ?? 0);

export const tellingsLeft = (s: Readonly<GameState>): number => Number(s.flags[FLAG_LEFT] ?? 0);

/** Someone in Runhem saw her empty a person. */
export const seenInRunhem = (s: Readonly<GameState>): boolean =>
  !!s.flags[A.FLAG_VILLAGE_KNOWS] && [...TELLERS, 'vidar'].includes(String(s.flags[FLAG_BY]));

/** She can sit down with them tonight. */
export const canSit = (s: Readonly<GameState>, t: Tuning): boolean => s.map === 'runhem' && eveningsSat(s) < t.evenings;

/** Those who come in tonight and know what they see. */
export const present = (s: Readonly<GameState>): NpcId[] => TELLERS.filter((id) => !s.npcs[id].hollowed && !s.npcs[id].gone);

/** Enough lives in her to drown out the hall for a while. */
export const echoesTalk = (s: Readonly<GameState>, t: Tuning): boolean => A.echoes(s as GameState).length >= t.echoesTalkAt;

export function sitDown(s: GameState, t: Tuning): void {
  s.flags[FLAG_EVENINGS] = eveningsSat(s) + 1;
  for (const who of TELLERS) delete s.flags[tonight(who)];
  delete s.flags[FLAG_EMPTY];
  // Nobody tells her anything if they know what she did here: she overhears one of them, from the door.
  s.flags[FLAG_LEFT] = seenInRunhem(s) ? t.tellingsFromDoor : t.tellings - (echoesTalk(s, t) ? 1 : 0);
}

/** What someone would tell next, if she has not heard it all. */
export const nextFrom = (s: Readonly<GameState>, who: NpcId): Heard | undefined => HEARD.find((h) => h.from === who && !h.found && !s.flags[heardFlag(h.id)] && !(h.given && s.npcs[who].offered));

/** One telling each an evening, while there is wood. */
export const canTell = (s: Readonly<GameState>, who: NpcId): boolean =>
  tellingsLeft(s) > 0 && !s.npcs[who].hollowed && !s.npcs[who].gone && !s.flags[tonight(who)] && nextFrom(s, who) !== undefined;

/** She has listened to one of them to the end. */
export function hear(s: GameState, id: string): void {
  const h = HEARD.find((q) => q.id === id);
  if (!h) throw new Error(`Nobody tells "${id}"`);
  s.flags[heardFlag(id)] = true;
  s.flags[tonight(h.from)] = true;
  s.flags[FLAG_LEFT] = Math.max(0, tellingsLeft(s) - 1);
}

/** The evening is over, whatever wood there is left. */
export function goToBed(s: GameState): void {
  s.flags[FLAG_LEFT] = 0;
}

/** Everything she has been told in the hall, as the journal has it. */
export const heard = (s: Readonly<GameState>): Heard[] => HEARD.filter((h) => s.flags[heardFlag(h.id)]);
