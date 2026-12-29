import type { Domain } from './keepsakes';
import type { RowId } from './rows';

// Those who wait for Signe in the mornings on Gråslätten (docs/chapter-4-graslatten.md,
// steps 3 and 4). Each has a trouble, a quick way and a slow way out of it; what
// is said is in content/ink/troubles.ink (knots trouble_<id>, slow_<id> and
// after_<id>). Where they live is in the map's numbers (<id>HomeX and Y).
// ALL OF IT IS A FIRST DRAFT by Claude, for Daniel to change.

export type TroubleId = 'roof' | 'ewe' | 'sisters' | 'well' | 'cough' | 'letter' | 'gate' | 'dream' | 'hand' | 'beaten' | 'scythe' | 'fear' | 'coatless' | 'old';
export type Side = 'east' | 'west';
/** How they are drawn (src/look/cast.ts). */
export type FolkLook = 'east-a' | 'east-b' | 'west-a' | 'west-b' | 'west-child';

export interface TroubleDef {
  id: TroubleId;
  /** The day they stand and wait. */
  day: 1 | 2 | 3;
  side: Side;
  name: string;
  look: FolkLook;
  /** What the quick way takes. */
  domain: Domain;
  /** What becomes of it if she does nothing. */
  without: 'worse' | 'better';
  /** What they say in passing, if she has gone the slow way with them: a clue to somebody in the rows. */
  tells?: RowId;
}

export const TROUBLES: readonly TroubleDef[] = [
  { id: 'roof', day: 1, side: 'east', name: 'Håkan', look: 'east-a', domain: 'craft', without: 'worse', tells: 'anders' },
  { id: 'ewe', day: 1, side: 'west', name: 'Siv', look: 'west-b', domain: 'kin', without: 'worse', tells: 'olof' },
  { id: 'sisters', day: 1, side: 'east', name: 'Kerstin', look: 'east-b', domain: 'thought', without: 'better', tells: 'jons' },
  { id: 'well', day: 2, side: 'west', name: 'Ivar', look: 'west-a', domain: 'craft', without: 'worse', tells: 'tore' },
  { id: 'cough', day: 2, side: 'east', name: 'Gry', look: 'east-b', domain: 'kin', without: 'worse' },
  { id: 'letter', day: 2, side: 'west', name: 'Per', look: 'west-a', domain: 'thought', without: 'worse', tells: 'germund' },
  { id: 'gate', day: 2, side: 'east', name: 'Unn', look: 'east-b', domain: 'craft', without: 'better' },
  { id: 'dream', day: 2, side: 'west', name: 'Lars', look: 'west-a', domain: 'thought', without: 'worse', tells: 'hemming' },
  { id: 'hand', day: 2, side: 'east', name: 'Tora', look: 'east-b', domain: 'kin', without: 'worse', tells: 'sigrid' },
  { id: 'beaten', day: 3, side: 'west', name: 'Joar', look: 'west-child', domain: 'kin', without: 'worse' },
  { id: 'scythe', day: 3, side: 'east', name: 'Arvid', look: 'east-a', domain: 'craft', without: 'worse' },
  { id: 'fear', day: 3, side: 'west', name: 'Ingrid', look: 'west-b', domain: 'thought', without: 'worse' },
  { id: 'coatless', day: 3, side: 'east', name: 'Mats', look: 'east-a', domain: 'craft', without: 'better', tells: 'halvard' },
  { id: 'old', day: 3, side: 'west', name: 'Sanna', look: 'west-b', domain: 'kin', without: 'worse', tells: 'truls' },
];

export function troubleDef(id: string): TroubleDef {
  const def = TROUBLES.find((t) => t.id === id);
  if (!def) throw new Error(`Nobody has the trouble "${id}"`);
  return def;
}
