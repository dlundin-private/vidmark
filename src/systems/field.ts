import type { KeepsakeId } from '../../content/data/keepsakes';
import { peopleOf } from '../../content/data/npcs';
import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { ChapterFourRecord, GameState } from '../state/GameState';
import { dayOf, helpedBy, LAST_DAY, named, trust } from './days';
import { canReachInto, makeWant } from './reach';

// The fifth morning on Gråslätten (docs/chapter-4-graslatten.md, step 7): both
// villages stand on the field, and there are six ways it can go. What is said is
// in content/ink/field.ink; the fight is in src/kallsjo/life.ts.

type State = Readonly<GameState>;
export type FieldEnd = ChapterFourRecord['field'];

const FLAG_FIELD = 'field';
/** What she has burned to stand there, in Power. */
const FLAG_HELD = 'field_held';
/** She has said the names, and it was not enough. */
export const FLAG_NAMES_FAILED = 'names_failed';
/** They are at it, and she is in the middle of it. */
export const FLAG_FIGHT = 'field_fight';

export const fieldEnd = (s: State): FieldEnd | null => (s.flags[FLAG_FIELD] as FieldEnd | undefined) ?? null;
/** They stand there, and nothing has happened yet. */
export const theyStandThere = (s: State): boolean => s.map === 'graslatten' && dayOf(s) === LAST_DAY && fieldEnd(s) === null;

export const canCompel = (s: State, t: Tuning): boolean => canReachInto(s) && A.availablePower(s as GameState) >= t.reachCost;

/** All of them at once. It costs no more than one does. */
export function compel(s: GameState, t: Tuning): void {
  if (!canCompel(s, t) || !A.spendPower(s, t.reachCost)) throw new Error('She can not reach into them');
  for (const n of peopleOf('graslatten')) if (!s.npcs[n.id].hollowed && n.id !== 'ansgar') makeWant(s, t, n.id);
  endField(s, 'thankful');
}

/** She says the names she has. It takes enough of them, and enough who believe her. */
export function sayNames(s: GameState, t: Tuning): boolean {
  const holds = named(s).length >= t.namesNeeded && trust(s) >= t.trustNeeded;
  if (holds) endField(s, 'shared');
  else s.flags[FLAG_NAMES_FAILED] = named(s).length >= t.namesNeeded ? 'trust' : 'few';
  return holds;
}

/** A memory of her own, and all the Power in it goes into standing there. True when they have tired before she has. */
export function holdWith(s: GameState, t: Tuning, id: KeepsakeId): boolean {
  const gained = A.burnKeepsake(s, id, t);
  // It never gets as far as her reserve.
  A.addReserve(s, -gained);
  s.flags[FLAG_HELD] = Number(s.flags[FLAG_HELD] ?? 0) + gained;
  const holds = Number(s.flags[FLAG_HELD]) >= t.fieldHold;
  if (holds) endField(s, 'held');
  return holds;
}

/** So many raise what they have in their hands. Those she took her time with don't. */
export const fighters = (s: State, t: Tuning): number => Math.max(t.fieldFewest, t.fieldFighters - helpedBy(s, 'slow').length);

export function endField(s: GameState, end: FieldEnd): void {
  s.flags[FLAG_FIELD] = end;
  delete s.flags[FLAG_FIGHT];
  // Whoever lost goes north, to give what is left.
  if (end === 'east' && !s.npcs.birger.hollowed) s.npcs.birger.gone = true;
  if (end === 'west' && !s.npcs.gunnel.hollowed) s.npcs.gunnel.gone = true;
  if (end === 'war') for (const id of ['gunnel', 'birger'] as const) if (!s.npcs[id].hollowed) s.npcs[id].gone = true;
}
