// Where things stood on the old, larger map of Kallsjö (assets/maps/kallsjo.json),
// for carrying old saves over to the new one (src/kallsjo/carry.ts) without
// loading all of the old map. A test checks it against that map.

type At = readonly [x: number, y: number];

export const WAS = {
  size: 256,
  /** The rows of cracked ice across the lake. */
  bandY0: 122,
  bandY1: 124,
  safeRouteX: 144,
  iceRoadX: 132,
} as const;

/** By place id. */
export const WAS_PLACES: Readonly<Record<string, At>> = {
  home: [125, 200], jetty: [124, 185], boathouse: [120, 190], statue: [136, 189], ebbe: [114, 190], fishing: [129, 180], 'ice-road': [132, 169],
  'cracked-ice': [132, 123], 'open-water': [159, 105], island: [108, 106], hermit: [200, 119], abandoned: [53, 124], 'tithe-sled': [131, 222],
  cairn: [135, 14], 'pass-south': [128, 248], 'pass-north': [132, 6],
};

/** By the id of the thing: only those that are on the new map too. */
export const WAS_THINGS: Readonly<Record<number, At>> = {
  1: [124, 198], 2: [138, 198], 3: [114, 198], 4: [113, 190], 5: [117, 191], 6: [119, 189], 7: [142, 189], 8: [136, 189], 9: [131, 196],
  10: [122, 189], 11: [123, 191], 12: [126, 190], 13: [140, 191], 14: [119, 201], 15: [132, 202], 16: [121, 188], 17: [122, 187], 18: [121, 186],
  19: [127, 188], 20: [127, 186], 21: [128, 187], 22: [200, 119], 23: [106, 104], 24: [110, 105], 25: [107, 108], 26: [130, 59], 27: [134, 59],
  28: [130, 65], 29: [134, 65], 30: [130, 71], 31: [134, 71], 32: [130, 77], 33: [134, 77], 34: [130, 83], 35: [134, 83], 36: [130, 89], 37: [134, 89],
  38: [130, 95], 39: [134, 95], 40: [130, 101], 41: [134, 101], 42: [130, 107], 43: [134, 107], 75: [49, 121], 76: [56, 127], 77: [50, 128],
  78: [54, 122], 79: [131, 222], 80: [135, 14], 8124: [127, 196], 8125: [127, 179], 8126: [128, 182], 8127: [135, 189], 8128: [137, 189],
  8129: [130, 121], 8130: [134, 121], 8131: [130, 123], 8132: [134, 123], 8133: [130, 125], 8134: [134, 125], 8135: [128, 118], 8136: [133, 117],
  8137: [131, 115], 8138: [135, 119], 8139: [129, 120],
};
