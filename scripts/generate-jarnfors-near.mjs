// Generates assets/maps/jarnfors-near.json: Järnfors for the new look, 64 x 88
// squares seen from above (docs/new-look.md, step 6). The same district as the
// old 128 x 128 map, pulled together: the frozen lake, Maren's Dam across the
// gorge, the river from its spillway, the city on both banks, the lower quarter,
// and Halvar's cut hidden along the west wall. Things keep the ids, and
// everything else, they have on the old map, because saves refer to them by id.
//
// A normal Tiled JSON map (orthogonal). North is up.
import process from 'node:process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 64;
const H = 88;
const T = 16;
const maps = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'maps');
// What the first version's larger map held (docs/first-version.md).
const old = JSON.parse(readFileSync(join(maps, 'first-version.json'), 'utf8')).jarnfors;

// Order in assets/maps/tiles.png, which only Tiled looks at; firstgid 1.
const GID = { snow: 1, ice: 5, water: 7, blocked: 8, wood: 12, mountain: 13, stone: 15, dam: 16, river: 17, face: 18 };

function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// --- Ground --------------------------------------------------------------------

const idx = (x, y) => y * W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const kind = new Array(W * H).fill('snow');
const get = (x, y) => (inMap(x, y) ? kind[idx(x, y)] : 'mountain');
const set = (x, y, k) => inMap(x, y) && (kind[idx(x, y)] = k);
const fill = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, k); };

const CREST = { y0: 12, y1: 15 };
const FOOT = 20; // the last row of the dam's face
const LOWER = 63; // where the lower quarter begins

// The gorge: wide under the dam, narrow where the river leaves it.
const west = (y) => (y < CREST.y0 ? 4 : 7) + Math.round(hash(0, y >> 1, 3));
const east = (y) => (y < 66 ? 58 : 58 - Math.min(16, (y - 65) * 3)) - Math.round(hash(1, y >> 1, 4));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < west(y) || x > east(y)) set(x, y, 'mountain');
for (let y = 0; y < CREST.y0; y++) fill(west(y), y, east(y), y, 'ice');

// The spillway pulls the lake open, and runs under timber. East of it, an older
// opening is planked over: the masons were at work there.
const SPILL = { x0: 30, x1: 35 };
const OLD_GAP = { x0: 42, x1: 44 };
fill(SPILL.x0, 9, SPILL.x1, CREST.y0 - 1, 'water');
fill(3, CREST.y0, 60, CREST.y1, 'dam');
fill(3, CREST.y1 + 1, 60, FOOT, 'face');
for (const g of [SPILL, OLD_GAP]) fill(g.x0, CREST.y0, g.x1, CREST.y1, 'wood');
for (const x of [8, 54]) fill(x, CREST.y1 + 1, x + 2, FOOT, 'stone'); // the stairs

const riverX = (y) => 31 + Math.round(Math.sin(y / 9) * 1.4);
for (let y = FOOT + 1; y < H; y++) fill(riverX(y), y, riverX(y) + 2, y, 'river');

/** A paved street; a bridge where it meets the river. */
function street(x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, ['river', 'wood'].includes(get(x, y)) ? 'wood' : 'stone');
}
street(8, 21, 9, H - 1); // the west bank, from the stairs down to the south gate
street(55, 21, 56, 62);
street(28, 24, 29, 60);
street(36, 24, 37, 60);
street(8, 22, 56, 23); // under the dam
street(8, 43, 56, 44); // the middle bridge
street(8, 61, 56, 62); // the lower bridge
street(8, 70, 27, 71); // through the lower quarter
street(10, 21, 10, 21);
street(54, 21, 54, 21);

// Halvar's cut: his old channel, sealed, inside the west wall. Its mouth is a
// gap in the rock by the lower quarter: easy to miss.
const CUT = { x: 3, y0: 17, y1: 66 };
fill(0, CUT.y0, 6, CUT.y1 + 1, 'mountain');
fill(CUT.x, CUT.y0, CUT.x + 1, CUT.y1, 'dam');
fill(CUT.x + 2, CUT.y1 - 1, 7, CUT.y1, 'stone');
fill(3, CREST.y1 + 1, 7, CREST.y1 + 1, 'face');

// --- Things ---------------------------------------------------------------------

const objects = [];
const taken = new Uint8Array(W * H);
const was = new Map(old.objects.map((o) => [o.id, o]));
function put(o, x, y, w, h) {
  for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
    if (!inMap(tx, ty) || taken[idx(tx, ty)]) throw new Error(`Can't place ${o.name} (${o.id}) at ${x},${y}`);
    taken[idx(tx, ty)] = 1;
  }
  objects.push({ ...o, x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0, visible: true });
}
/** A thing from the old map, under its own id, in its new place. */
function place(id, x, y, w = 1, h = 1) {
  const o = was.get(id);
  if (!o) throw new Error(`The old map has no ${id}`);
  was.delete(id);
  put(o, x, y, w, h);
}

place(1, 24, 12); // Saint Maren on the crest
place(2, 20, FOOT); // the gallery door, in the dam's face
place(3, CUT.x, CUT.y0, 2, 2); // the plug at the head of the cut
place(4, 11, 27, 5, 2); // the Hollow-house
place(5, 21, 27, 5, 2); // the apprentices' hall
place(6, 11, 35, 4, 2);
place(7, 17, 34, 4, 2);
place(8, 21, 39, 5, 2); // the inn
place(9, 11, 48, 5, 2);
place(10, 20, 49, 4, 2);
place(11, 12, 55, 4, 2);
place(12, 21, 56, 4, 2);
place(13, 43, 27, 5, 2); // the Tithe-house
place(14, 40, 35, 5, 2);
place(15, 39, 51, 4, 2);
place(16, 48, 49, 4, 2);
place(17, 45, 56, 5, 2);
place(18, 49, 37); // Gudmund's yard
place(19, 52, 39);
place(20, 51, 35, 2, 1);
for (const [id, x, y] of [[21, 12, 65], [22, 17, 66], [25, 23, 65], [23, 12, 75], [24, 17, 76], [26, 12, 82], [27, 17, 83], [28, 23, 82]]) place(id, x, y, 4, 2);
place(29, 23, 75, 4, 2); // the forge Knut works at
place(343, 12, 30); // Edda
place(344, 17, 29); // Brita, with the bowl
place(345, 19, 29); // Halvar beside her
place(346, 50, 41); // Gudmund
place(347, 45, 30); // the clerk
place(348, 49, 30); // Arn
place(349, 22, 78); // Knut
place(350, 26, 30); // the drawing table
place(351, 20, 30); // the tally-sticks
place(352, 19, 21);
place(353, 21, 21);
place(354, 51, 30); // the cot
place(355, 27, 13); // the crack
place(356, CUT.x, 34);
place(357, CUT.x + 1, 50);
place(358, 11, 63);
place(359, 11, 68);
place(360, 39, 12); // the cramps
place(361, 46, 12);
place(362, 50, 15);
place(363, 37, 14);
place(364, 41, 13);
place(365, 48, 13);

const spawn = { x: 9, y: 84 };
const PLACES = [
  ['south-gate', 'The south gate', 9, 82],
  ['dam-crest', "Maren's Dam", 26, 14],
  ['dam-statue', 'Saint Maren on the dam', 24, 13],
  ['gallery', 'The gallery door', 20, 21],
  ['hollow-house', 'The Hollow-house', 13, 30],
  ['apprentices-hall', "The apprentices' hall", 23, 30],
  ['inn', 'The inn', 23, 42],
  ['tithe-house', 'The Tithe-house', 45, 31],
  ['mason-yard', "Gudmund's yard", 51, 41],
  ['lower-quarter', 'The lower quarter', 20, 72],
  ['relief-cut', "Halvar's cut", CUT.x, CUT.y0 + 2],
];

// Trodden ways over the snow, from the streets to where people go. The cut is
// here too, so that no tree hides it, but nobody has walked there.
const PATHS = [
  ['to-hollow-house', [[13, 24], [10, 26], [10.4, 30], [13, 30.6]]],
  ['to-hall', [[27.6, 30.6], [23, 31], [18, 31.4], [13, 31]]],
  ['to-inn', [[23.5, 43], [23, 41.6]]],
  ['to-tithe-house', [[37.6, 31.6], [45, 31.6], [54.6, 31.6]]],
  ['to-yard', [[54.6, 41], [50, 41.6], [47, 38.4], [47, 34]]],
  ['lower', [[14, 72], [14.6, 74.6], [16.4, 79], [22, 79.4], [27, 79]]],
  ['cut', [[CUT.x + 1, CUT.y0 + 2], [CUT.x + 1, CUT.y1 - 0.5], [8, CUT.y1 - 0.5]]],
  ['tithe-road', [[9.4, 82], [9.4, H]]],
];

// Birch where there is room: a tree covers what stands up to four squares behind it.
const wanted = [...objects.map((o) => [o.x / T, o.y / T, o.width / T, o.height / T]), ...PLACES.map(([, , x, y]) => [x, y, 1, 1])];
const covers = (x, y) => wanted.some(([ox, oy, w, h]) => x >= ox - 2 && x <= ox + w + 1 && y >= oy - 2 && y <= oy + h + 4);
let fresh = 9000;
for (let y = FOOT + 2; y < H; y++) for (let x = 1; x < W - 1; x++) {
  if (get(x, y) !== 'snow' || covers(x, y)) continue;
  let near = false;
  for (let dy = -4; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (['stone', 'wood'].includes(get(x + dx, y + dy)) || (inMap(x + dx, y + dy) && taken[idx(x + dx, y + dy)])) near = true;
  if (!near && hash(x, y, 7) < 0.3) {
    const name = hash(x, y, 8) < 0.45 ? 'tree-spruce' : 'tree-birch';
    put({ id: fresh++, name, type: name, rotation: 0, visible: true }, x, y, 1, 1);
  }
}

// --- Checks -----------------------------------------------------------------------

const problems = [];
for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) {
  const k = get(x, y);
  if (o.id === 2 ? k !== 'face' : !['snow', 'stone', 'dam'].includes(k)) problems.push(`${o.name} at ${x},${y} stands on ${k}`);
}
for (const o of was.values()) if (!/^(mountain|birch)/.test(o.name)) problems.push(`left behind from the old map: ${o.name} (${o.id})`);
if (problems.length) {
  console.error('The map is not right:\n  ' + problems.join('\n  '));
  process.exit(1);
}

// --- Output -----------------------------------------------------------------------

const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'int' : 'string', value });
const tiles = (id, name, data, visible = true) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible, data });
const group = (id, name, list) => ({ id, name, type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown', objects: list });
const BLOCKED = new Set(['water', 'river', 'mountain', 'face']);
const map = {
  type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
  infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 6, nextobjectid: 9999,
  properties: Object.entries({
    spawnX: spawn.x, spawnY: spawn.y, crestY0: CREST.y0, crestY1: CREST.y1, faceY1: FOOT,
    spillX0: SPILL.x0, spillX1: SPILL.x1, stairWX: 8, stairEX: 54,
    britaCrestX: 23, britaCrestY: CREST.y0 + 1, halvarCrestX: 22, halvarCrestY: CREST.y0 + 1,
    arnSafeX: 10, arnSafeY: 30, refugeesX: 14, refugeesY: 40,
    // The cramp-thieves: where she comes up onto the crest, and where they are prying. The first is Knut.
    thievesSigneX: 28, thievesSigneY: CREST.y0 + 2,
    thief0X: 40, thief0Y: CREST.y0 + 2, thief1X: 45, thief1Y: CREST.y0 + 1, thief2X: 47, thief2Y: CREST.y0 + 3,
    // Where she gets out of the cut when the water comes down it.
    cutOutX: 9, cutOutY: 22,
    // What floods: the cut and the lower quarter when the plug goes; the gap in the crest and most of the city
    // if the dam breaks. The street along the west wall lies higher: there is always a way home.
    floodCutX0: CUT.x, floodCutY0: CUT.y0, floodCutX1: 7, floodCutY1: CUT.y1,
    floodBreachX0: 28, floodBreachY0: CREST.y0, floodBreachX1: 36, floodBreachY1: CREST.y1,
    floodLowerX0: 11, floodLowerY0: LOWER, floodLowerX1: 30, floodLowerY1: H - 1,
    floodCityX0: 11, floodCityY0: 46, floodCityX1: 58, floodCityY1: H - 1,
  }).map(([k, v]) => prop(k, v)),
  tilesets: [{ firstgid: 1, name: 'tiles', image: 'tiles.png', imagewidth: 576, imageheight: 16, tilewidth: 32, tileheight: 16, tilecount: 18, columns: 18, margin: 0, spacing: 0 }],
  layers: [
    tiles(1, 'ground', kind.map((k) => GID[k])),
    group(2, 'objects', objects),
    group(4, 'places', PLACES.map(([id, name, x, y], i) => ({ id: 9900 + i, name, type: 'place', point: true, x: x * T + T / 2, y: y * T + T / 2, width: 0, height: 0, rotation: 0, visible: true, properties: [prop('place', id)] }))),
    group(5, 'paths', PATHS.map(([name, pts], i) => ({ id: 9950 + i, name, type: 'path', x: 0, y: 0, width: 0, height: 0, rotation: 0, visible: true, polyline: pts.map(([x, y]) => ({ x: x * T, y: y * T })) }))),
    tiles(3, 'collision', kind.map((k, i) => (BLOCKED.has(k) || taken[i] ? GID.blocked : 0)), false),
  ],
};
writeFileSync(join(maps, 'jarnfors-near.json'), JSON.stringify(map) + '\n');
console.log(`wrote assets/maps/jarnfors-near.json (${W}x${H}, ${objects.length} things)`);
if (process.argv.includes('--show')) {
  const C = { snow: '.', ice: ' ', water: 'O', river: '~', wood: '#', mountain: '^', stone: '=', dam: 'D', face: '|' };
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => C[get(x, y)]));
  for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) rows[y][x] = o.id >= 9000 ? 't' : o.type === 'npc' ? '@' : o.name[0].toUpperCase();
  console.log(rows.map((r) => r.join('')).join('\n'));
}
