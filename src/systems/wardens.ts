import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { FLAG_DARK, FLAG_RUNHEM_NIGHT, FLAG_RUNNERS, nightsHad } from './night';

// Kronvall's wardens at the north mark (docs/chapter-3-runhem.md, step 7).
// From the second night there are three of them, and they stop whoever tries to
// turn a walker back close to the sled. They can be fought, or left with no
// light to be found by, or their leader can be called: Vidar walked once
// himself, and Sten says his name every evening among the dead.

/** 'beaten' or 'called': there is nobody at the mark any more. */
export const FLAG_WARDENS = 'wardens';
/** Vidar went in to the hall. */
export const FLAG_VIDAR_HOME = 'vidar_home';
const FLAG_AFTER = 'vidar_after_fight';
/** On the map. */
export const LANTERNS = [9, 10, 11];
export const SLED = 8;
/** The first night that all three of them are there. */
const FROM_NIGHT = 2;

/** Somebody is there to help people onto the sled. */
export const manned = (s: Readonly<GameState>): boolean => !s.flags[FLAG_WARDENS] && !s.npcs.vidar.hollowed && !s.npcs.vidar.gone;

const weakened = (s: Readonly<GameState>, id: number) => s.world.objects[id]?.effect?.kind === 'weakened';
/** This lantern gives no light: Craft has been in it since the last rest, or since before this night. */
export const isDark = (s: Readonly<GameState>, id: number): boolean => LANTERNS.includes(id) && (weakened(s, id) || !!s.flags[FLAG_DARK]);
export const lanternsOut = (s: Readonly<GameState>): boolean => LANTERNS.every((id) => isDark(s, id));
export const runnersGone = (s: Readonly<GameState>): boolean => weakened(s, SLED) || !!s.flags[FLAG_RUNNERS];

/** Whoever comes up to the mark now is taken. If not, they stand there and don't know where to go, until morning. */
export const takesThem = (s: Readonly<GameState>): boolean => manned(s) && !lanternsOut(s);

/** They stand by the sled tonight, and won't have anyone turned back. */
export const wardensStand = (s: Readonly<GameState>): boolean => s.map === 'runhem' && !!s.flags[FLAG_RUNHEM_NIGHT] && nightsHad(s) >= FROM_NIGHT && takesThem(s);

/** Her rest is about to take the Craft out of things: what she did at the mark by day lasts this night, too. */
export function keepDark(s: GameState): void {
  if (LANTERNS.every((id) => weakened(s, id))) s.flags[FLAG_DARK] = true;
  if (weakened(s, SLED)) s.flags[FLAG_RUNNERS] = true;
}

export function wardensBeaten(s: GameState): void {
  s.flags[FLAG_WARDENS] = 'beaten';
}

/** He was somebody before. He puts his staff down, and goes home. */
export function callVidar(s: GameState): void {
  s.flags[FLAG_WARDENS] = 'called';
  s.flags[FLAG_VIDAR_HOME] = true;
  A.remember(s, 'vidar', 'called');
}

/** After the fight, with Vidar on his knees. Whatever is left of him goes north with the others. */
export function afterVidar(s: GameState, t: Tuning, choice: 'spare' | 'offer' | 'hollow' | 'call'): void {
  s.flags[FLAG_AFTER] = choice;
  if (choice === 'call') return callVidar(s);
  if (choice === 'offer') {
    A.recordOffering(s, 'vidar', t);
    A.remember(s, 'vidar', 'given');
  }
  if (choice === 'hollow') {
    A.recordHollowing(s, 'vidar', t);
    // The two others saw it, and Kronvall will hear of it.
    A.seenHollowing(s, 'vidar');
  }
  s.npcs.vidar.gone = true;
}
