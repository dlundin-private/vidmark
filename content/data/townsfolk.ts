import type { NpcId } from './npcs';

// The people of Kronvall, and where they stand (docs/chapter-5-kronvall.md,
// steps 2 to 5). What they say is in content/ink/kronvall/. Nothing can be taken
// from them, for they have nothing left, so they are not in npcs.ts.
// Where someone stands is in squares on the map.

export type TownLook = 'sweeper' | 'soup' | 'baker' | 'books' | 'matron' | 'basin' | 'tove' | 'alma' | 'kron-a' | 'kron-b' | 'kron-c' | 'kron-d' | 'kron-child';

export interface Townsperson {
  id: string;
  name: string;
  look: TownLook;
  /** Somebody in particular: their own knot. */
  knot?: string;
  /** One of the others: which words they have (`kron_passer`). */
  words?: number;
  at: readonly [number, number];
}

export const TOWNSFOLK: readonly Townsperson[] = [
  { id: 'sweeper', name: 'The sweeper', look: 'sweeper', knot: 'kron_sweeper', at: [29.6, 73] },
  { id: 'soup', name: 'The soup-woman', look: 'soup', knot: 'kron_soup', at: [30.2, 64.2] },
  { id: 'baker', name: 'The baker', look: 'baker', knot: 'kron_baker', at: [22.6, 53.4] },
  { id: 'tove', name: 'Tove', look: 'tove', knot: 'kron_tove', at: [12.5, 44.2] },
  { id: 'books', name: 'The bookkeeper', look: 'books', knot: 'kron_books', at: [44.2, 44.2] },
  { id: 'matron', name: 'The housemother', look: 'matron', knot: 'kron_matron', at: [17.6, 25] },
  { id: 'basin', name: 'The washerwoman', look: 'basin', knot: 'kron_basin', at: [24.5, 10] },
  { id: 'p0', name: 'The man by the bench', look: 'kron-a', words: 0, at: [34, 63.5] },
  { id: 'p1', name: 'The lamplighter', look: 'kron-b', words: 1, at: [33.4, 53.4] },
  { id: 'p2', name: 'The porter', look: 'kron-d', words: 2, at: [20, 72.4] },
  { id: 'p3', name: 'The old man', look: 'kron-c', words: 3, at: [9, 53.4] },
  { id: 'p4', name: 'The woman by the well', look: 'kron-a', words: 4, at: [38, 25] },
  { id: 'p5', name: 'The girl with the basket', look: 'kron-b', words: 5, at: [17.5, 44.4] },
  { id: 'p6', name: 'The man with the books', look: 'kron-d', words: 6, at: [38.6, 44.3] },
  { id: 'p7', name: 'The woman by the lamp', look: 'kron-c', words: 7, at: [24, 35.4] },
  { id: 'p8', name: 'The reader', look: 'kron-a', words: 8, at: [47, 35.3] },
  { id: 'p9', name: 'The woman with the cup', look: 'kron-b', words: 9, at: [38.5, 62.8] },
  { id: 'p10', name: 'The boy', look: 'kron-child', words: 10, at: [11.4, 25] },
  { id: 'p11', name: 'The man on the stairs', look: 'kron-d', words: 11, at: [30.8, 18.6] },
];

export const LILJA_AT = [13.5, 25.2] as const;
export const ARN_AT = [8.3, 24.8] as const;
/** The one who hasn't given yet. */
export const LATE_AT = [34, 35.4] as const;
/** Where those who walked from Runhem have got to. */
export const WALKED_AT: readonly (readonly [number, number])[] = [[18, 63], [20, 63.6], [36, 63.4], [40.5, 63], [16, 72.5], [40, 72.5], [34.5, 72.3]];
/** Those who have come for her sake: by the gate at first, and on the third day where they can be of use. */
export const CAME_AT: readonly (readonly [number, number])[] = [[26.4, 76.8], [30.6, 77], [25, 78.5], [31.6, 78.6], [27, 79.2], [30, 80]];
export const HELPS_AT: Partial<Record<NpcId, readonly [number, number]>> = {
  ebbe: [18.6, 26.7], hermit: [10, 20.5], gudmund: [46.5, 20.5], knut: [45, 20.5], vidar: [24.5, 19], ragna: [32.5, 19],
  gunnel: [23, 19.4], birger: [34, 19.4], tyra: [22, 19], ansgar: [35.5, 19],
};
/** Ebbe has somebody to talk to up by the children's house from the first. */
export const EBBE_AT = HELPS_AT.ebbe!;
/** Those she has emptied, along the sides of the square. */
export const EMPTIED_AT: readonly (readonly [number, number])[] = [[18.5, 11.5], [38.5, 11.5], [18.5, 13], [38.5, 13], [20, 12.2], [37, 12.2], [20, 13.8], [37, 13.8], [21.5, 11.5], [35.5, 11.5]];
/** Those she has reached into, by the foot of the last steps. */
export const WANTING_AT: readonly (readonly [number, number])[] = [[20, 21], [37, 21], [18.4, 20.6], [38.6, 20.6], [16.8, 21], [40.2, 21]];
/** Where she gets to after a night: outside the guest house. */
export const DOORSTEP = [24, 63] as const;
/** What the hands at the doors look like. */
export const HANDS: readonly TownLook[] = ['kron-a', 'kron-b', 'kron-c', 'kron-d'];

/** Everybody who can speak and isn't in npcs.ts. */
export const TOWN_SPEAKERS: readonly string[] = TOWNSFOLK.map((p) => p.name);
