import type { NpcId } from '../../content/data/npcs';
import { NPCS } from '../../content/data/npcs';
import { ROWS, type RowDef, type RowId } from '../../content/data/rows';
import { TROUBLES, troubleDef, type Side, type TroubleDef, type TroubleId } from '../../content/data/troubles';
import { WALKERS } from '../../content/data/walkers';
import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { ChapterThreeRecord, GameState } from '../state/GameState';
import { fateOf } from './night';

// Four days on Gråslätten (docs/chapter-4-graslatten.md, steps 3 to 6): who
// waits for Signe in the morning, what she does about it, how long the light
// lasts, whose names she has found in the rows, and who has walked here to give
// her more. The game never says what the quick way leaves behind; it only
// keeps count.

type State = Readonly<GameState>;

/** Which day it is, 1 to 5; 0 if she has not come here. Things on the map come and go by it. */
export const FLAG_DAY = 'gras_day';
/** Parts of the day that are left. */
export const FLAG_LIGHT = 'light_left';
export const LAST_DAY = 5;
const FLAG_NAMES = 'names_found';
/** Who has walked here on the third day: somebody's id, or `t_` and that of a trouble. */
export const FLAG_GUEST = 'guest';
export const FLAG_GUEST_FATE = 'guest_fate';

export const dayOf = (s: State): number => Number(s.flags[FLAG_DAY] ?? 0);
export const lightLeft = (s: State): number => Number(s.flags[FLAG_LIGHT] ?? 0);

/**
 * What came of a trouble. going: she has said that she will come, and they have
 * gone ahead. left: night fell on it.
 */
export type Help = 'going' | 'slow' | 'quick' | 'left';
const helpFlag = (id: TroubleId) => `trouble_${id}`;
export const helpOf = (s: State, id: TroubleId): Help | null => (s.flags[helpFlag(id)] as Help | undefined) ?? null;
export const helpedBy = (s: State, how: Help): TroubleId[] => TROUBLES.filter((q) => helpOf(s, q.id) === how).map((q) => q.id);

const lastRecord = (s: State) => s.chapters.find((c): c is ChapterThreeRecord => c.chapter === 3);

/** Somebody here has seen her empty a person. */
export const seenHere = (s: State): boolean =>
  !!s.flags[A.FLAG_VILLAGE_KNOWS] && NPCS.some((n) => n.map === 'graslatten' && n.id === s.flags.seen_by);

/** She comes to the plain, the first time. */
export function comeToThePlain(s: GameState, t: Tuning): void {
  if (dayOf(s) > 0) return;
  s.flags[FLAG_DAY] = 1;
  s.flags[FLAG_LIGHT] = t.lightParts;
  s.flags.gras_had_kin = s.domains.includes('kin');
  s.flags.gras_had_thought = s.domains.includes('thought');
  // Nobody was left in the hall: they went past here on sleds, and some got off.
  if (lastRecord(s)?.home.length === 0) s.flags.runhem_stands_here = true;
}

/** Those who stand and wait this morning, and have not been dealt with. Nobody does, once they have seen what she can do. */
export const waiting = (s: State): TroubleDef[] => (seenHere(s) ? [] : TROUBLES.filter((q) => q.day === dayOf(s) && helpOf(s, q.id) === null));

export const canTouch = (s: State, t: Tuning, id: TroubleId): boolean =>
  helpOf(s, id) === null && s.domains.includes(troubleDef(id).domain) && A.availablePower(s as GameState) >= t.troubleCost;

/** The quick way. It always works. */
export function touch(s: GameState, t: Tuning, id: TroubleId): void {
  if (!canTouch(s, t, id)) throw new Error(`She can't touch "${id}"`);
  A.spendPower(s, t.troubleCost);
  s.flags[helpFlag(id)] = 'quick';
}

export const canGoWith = (s: State, t: Tuning, id: TroubleId): boolean => helpOf(s, id) === null && lightLeft(s) >= t.slowLight;

/** The slow way: they go ahead, and she comes after. */
export function goWith(s: GameState, t: Tuning, id: TroubleId): void {
  if (!canGoWith(s, t, id)) throw new Error(`There is no light left for "${id}"`);
  spendLight(s, t.slowLight);
  s.flags[helpFlag(id)] = 'going';
}

export function spendLight(s: GameState, parts: number): void {
  s.flags[FLAG_LIGHT] = Math.max(0, lightLeft(s) - parts);
}

/** She has been there, and it is seen to. They have told her things on the way. */
export function helped(s: GameState, id: TroubleId): void {
  s.flags[helpFlag(id)] = 'slow';
  const { tells } = troubleDef(id);
  if (tells) s.flags[`told_${tells}`] = true;
}

/** A night. What was not seen to is left as it was. Returns the day it is now. */
export function nextDay(s: GameState, t: Tuning): number {
  const now = dayOf(s);
  if (now >= LAST_DAY) return now;
  for (const q of TROUBLES) {
    const h = helpOf(s, q.id);
    if (q.day === now && (h === null || h === 'going')) s.flags[helpFlag(q.id)] = 'left';
  }
  s.flags[FLAG_DAY] = now + 1;
  s.flags[FLAG_LIGHT] = now + 1 === LAST_DAY ? 0 : t.lightParts;
  if (now + 1 === 3) {
    const who = whoWalksHere(s);
    if (who) s.flags[FLAG_GUEST] = who;
  }
  return now + 1;
}

/** Somebody in Runhem turned round, one night, because she called to them. */
export const calledHome = (s: State): boolean => WALKERS.some((w) => fateOf(s, w.id) === 'home');

/** How far they would follow her: those she took her time with, and what they have heard. */
export function trust(s: State): number {
  const knew = s.chapters.some((c) => 'villageKnew' in c && c.villageKnew);
  return helpedBy(s, 'slow').length + (calledHome(s) ? 1 : 0) - (knew ? 1 : 0) - (seenHere(s) ? 3 : 0);
}

// --- Whose they are ----------------------------------------------------------------------------------

const namedFlag = (id: RowId) => `named_${id}`;
export const named = (s: State): RowDef[] => ROWS.filter((r) => s.flags[namedFlag(r.id)]);

/** The one in the middle takes two to tell: Gunnel, and Birger. */
const told = (s: State, id: RowId): boolean => (id === 'erik' ? !!s.flags.told_erik_east && !!s.flags.told_erik_west : !!s.flags[`told_${id}`]);

/** Whether both halves of somebody have come together, and she has not seen it yet. */
const together = (s: State): RowDef[] => ROWS.filter((r) => s.flags[`saw_${r.id}`] && told(s, r.id) && !s.flags[namedFlag(r.id)]);

/** The names she has found since last. */
export function findNames(s: GameState): RowDef[] {
  const found = together(s);
  for (const r of found) s.flags[namedFlag(r.id)] = true;
  if (found.length) s.flags[FLAG_NAMES] = named(s).length;
  return found;
}
export const namesToFind = (s: State): boolean => together(s).length > 0;

// --- Whoever walked here -----------------------------------------------------------------------------

/** The last she leaned on who is still on their feet; or somebody here whom she helped the quick way; or nobody. */
export function whoWalksHere(s: State): string | null {
  const leaned = NPCS.filter((n) => n.map !== 'graslatten' && s.flags[`leaned_${n.id}`] && !s.npcs[n.id].hollowed && !s.npcs[n.id].gone);
  const last = leaned.at(-1);
  if (last) return last.id;
  const quick = helpedBy(s, 'quick').at(-1);
  return quick ? `t_${quick}` : null;
}

export interface Guest {
  id: string;
  name: string;
  /** Who they are, if she knows them from before; else the trouble she touched. */
  npc: NpcId | null;
}

/** Whoever has walked here, while they are still here. */
export function guestOf(s: State): Guest | null {
  const id = s.flags[FLAG_GUEST];
  if (typeof id !== 'string' || s.flags[FLAG_GUEST_FATE] === 'leaned') return null;
  if (id.startsWith('t_')) return { id, npc: null, name: troubleDef(id.slice(2)).name };
  const npc = NPCS.find((n) => n.id === id)!;
  return { id, npc: npc.id, name: npc.name };
}

/** They have more to give, and she takes it; or sends them home, which they don't hear; or leans, which works. */
export function treatGuest(s: GameState, t: Tuning, how: 'taken' | 'sent' | 'leaned'): void {
  if (how === 'leaned' && !A.spendPower(s, t.leanCost)) throw new Error('Not enough Power to lean on anyone');
  if (how === 'taken') A.addReserve(s, t.guestGives);
  s.flags[FLAG_GUEST_FATE] = how;
}

/** Everyone of a village who has had some trouble. */
export const folkOf = (side: Side): TroubleDef[] => TROUBLES.filter((q) => q.side === side);
