// Where things stood on the first version's larger map of Järnfors, for carrying
// its saves over to the map of today, as kallsjo-was.ts does for Kallsjö. That map
// is gone (docs/first-version.md), so these numbers must never change.

type At = readonly [x: number, y: number];

export const JF_WAS_SIZE = 128;

/** By place id. */
export const JF_WAS_PLACES: Readonly<Record<string, At>> = {
  'south-gate': [45, 122], 'dam-crest': [64, 31], 'dam-statue': [56, 30], 'gallery': [46, 37], 'hollow-house': [32, 45], 'apprentices-hall': [48, 47],
  'inn': [48, 60], 'tithe-house': [90, 45], 'mason-yard': [93, 63], 'lower-quarter': [44, 106], 'relief-cut': [22, 37],
};

/** By the id of the thing, but not the people. */
export const JF_WAS_THINGS: Readonly<Record<number, At>> = {
  1: [56, 30], 2: [46, 36], 3: [22, 33], 4: [31, 43], 5: [47, 44], 6: [31, 50], 7: [36, 54], 8: [47, 58], 9: [31, 70], 10: [47, 70], 11: [36, 76],
  12: [50, 80], 13: [89, 43], 14: [89, 50], 15: [80, 52], 16: [89, 70], 17: [80, 74], 18: [92, 60], 19: [94, 61], 20: [95, 58], 21: [32, 100],
  22: [36, 104], 23: [32, 110], 24: [38, 112], 25: [48, 100], 26: [52, 106], 27: [58, 112], 28: [48, 114], 29: [56, 100], 350: [51, 45], 351: [46, 47],
  352: [45, 37], 353: [47, 37], 354: [93, 46], 355: [63, 31], 356: [22, 60], 357: [23, 80], 358: [27, 101], 359: [27, 106], 360: [76, 30],
  361: [84, 30], 362: [88, 32], 363: [75, 32], 364: [82, 31], 365: [86, 31],
};
