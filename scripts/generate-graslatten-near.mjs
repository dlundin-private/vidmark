// Generates assets/maps/graslatten-near.json: Gråslätten, 80 x 84 squares seen
// from above (docs/chapter-4-graslatten.md, "What to build", step 1). The road
// from Runhem in the south, the rows of standing Hollows in the middle with
// Ansgar's hut among them, a village on each side, and the road north.
//
// Saves refer to things by id: never give a thing another id once this is
// published. New things get new ones.
//
// A normal Tiled JSON map (orthogonal). North is up.
import process from 'node:process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 80;
const H = 84;
const T = 16;
const maps = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'maps');
// Order in assets/maps/tiles.png, which only Tiled looks at; firstgid 1.
const GID = { snow: 1, blocked: 8, road: 9, drift: 13 };

function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// --- Ground --------------------------------------------------------------------

const idx = (x, y) => y * W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const kind = new Array(W * H).fill('snow');
const get = (x, y) => (inMap(x, y) ? kind[idx(x, y)] : 'drift');
const set = (x, y, k) => inMap(x, y) && (kind[idx(x, y)] = k);

/** The field: no Hollows here. It is where the two lines would have met. */
const FIELD = { x0: 31, y0: 34, x1: 49, y1: 43 };
const PATHS = [
  ['south-road', [[40.5, 44], [40.3, 56], [40.8, 68], [40.5, H]]],
  ['north-road', [[40.5, 44], [40.7, 30], [40.3, 16], [40.5, 0]]],
  ['to-ostanrad', [[41, 39], [52, 38.6], [60, 39.4], [66, 39]]],
  ['to-vastanrad', [[40, 39], [28, 39.4], [20, 38.6], [14, 39]]],
  ['ostanrad', [[66, 20], [66.6, 30], [66, 39], [66.4, 50], [66, 60]]],
  ['vastanrad', [[14, 20], [13.4, 30], [14, 39], [13.6, 50], [14, 60]]],
  ['hut', [[41, 48.8], [44, 48.8]]],
];
for (const [, line] of PATHS) for (let i = 1; i < line.length; i++) {
  const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
  for (let s = 0; s <= n; s++) set(Math.floor(ax + ((bx - ax) * s) / n), Math.floor(ay + ((by - ay) * s) / n), 'road');
}
// It has no walls: drifts, too deep to wade, and then only grey.
const wave = (v, seed) => 2.4 + 1.3 * Math.sin(v / 5.3 + seed) + 0.7 * Math.sin(v / 2.1 + seed * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (get(x, y) === 'road' || Math.abs(x - 40.5) < 2.2) continue;
  if (x < wave(y, 1) || W - 1 - x < wave(y, 4) || y < wave(x, 7) || H - 1 - y < wave(x, 2)) set(x, y, 'drift');
}

// --- Things ---------------------------------------------------------------------

const objects = [];
const taken = new Uint8Array(W * H);
function put(id, type, x, y, w = 1, h = 1, more = {}) {
  for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
    if (!inMap(tx, ty) || taken[idx(tx, ty)]) throw new Error(`Can't place ${type} (${id}) at ${x},${y}`);
    taken[idx(tx, ty)] = 1;
  }
  const properties = Object.entries(more).map(([name, value]) => ({ name, type: typeof value === 'boolean' ? 'bool' : 'string', value }));
  objects.push({ id, name: type, type, x: x * T, y: y * T, width: w * T, height: h * T, rotation: 0, visible: true, ...(properties.length ? { properties } : {}) });
}
const n = {};
const spot = (name, x, y) => { n[`${name}X`] = x; n[`${name}Y`] = y; };

put(1, 'hut', 43, 46, 4, 2, { rest: true });
put(2, 'firepit', 45, 50);
spot('hutDoor', 44, 49);

// The villages. Each house is somebody's: whoever asks Signe for help stands outside their own.
const EAST = [[68, 21], [62, 25], [68, 29], [62, 33], [69, 36], [62, 43], [69, 46], [62, 50], [68, 54]];
const WEST = [[8, 21], [15, 25], [8, 29], [15, 33], [7, 36], [15, 43], [7, 46], [15, 50], [8, 54]];
EAST.forEach(([x, y], i) => put(10 + i, 'turf-house', x, y, 4, 2)); // 10-18
WEST.forEach(([x, y], i) => put(20 + i, 'turf-house', x, y, 4, 2)); // 20-28
const EASTERN = ['roof', 'sisters', 'cough', 'gate', 'hand', 'scythe', 'coatless'];
const WESTERN = ['ewe', 'well', 'letter', 'dream', 'beaten', 'fear', 'old'];
EASTERN.forEach((id, i) => spot(`${id}Home`, EAST[i][0] + 1, EAST[i][1] + 2));
WESTERN.forEach((id, i) => spot(`${id}Home`, WEST[i][0] + 1, WEST[i][1] + 2));
put(30, 'firepit', 64, 41);
put(31, 'firepit', 16, 41);
put(32, 'well', 70, 41);
put(33, 'well', 11, 41);
put(34, 'goat-shed', 57, 57, 2, 1);
put(35, 'fence', 56, 55, 5, 1);
put(36, 'goat-shed', 20, 57, 2, 1);
put(37, 'fence', 19, 55, 5, 1);
[[59, 58], [60, 57], [56, 59], [22, 59], [19, 58], [23, 57]].forEach(([x, y], i) => put(40 + i, 'goat', x, y)); // 40-45
// What the days bring. The numbers are the day (src/systems/days.ts).
put(50, 'weapons', 60, 40, 2, 1, { inspect: 'weapons_east', show: 'gras_day=2|3|4|5' });
put(51, 'weapons', 18, 40, 2, 1, { inspect: 'weapons_west', show: 'gras_day=2|3|4|5' });
put(52, 'burnt-coat', 38, 33, 1, 1, { inspect: 'burnt_coat', show: 'gras_day=2|3|4|5' });
// Drawn up across the paths, on the third day. One walks round them.
put(53, 'fence', 56, 41, 3, 1, { show: 'gras_day=3|4|5' });
put(54, 'fence', 21, 41, 3, 1, { show: 'gras_day=3|4|5' });
put(55, 'sled', 57, 36, 2, 1);
put(56, 'sled', 22, 36, 2, 1);
// Hay and turf out by the field: something to push.
put(57, 'crate', 33, 41);
put(58, 'crate', 47, 35);
put(59, 'crate', 46, 42);

// Those who can be told apart, if one looks. Their ids and their names: content/data/rows.ts.
const KNOWN = [
  [100, 37, 30, 'rank_erik'], [101, 43, 32, 'rank_anders'], [102, 35, 48, 'rank_olof'], [103, 45, 26, 'rank_jons'],
  [104, 33, 24, 'rank_tore'], [105, 37, 20, 'rank_germund'], [106, 29, 46, 'rank_hemming'], [107, 51, 32, 'rank_sigrid'],
  [108, 49, 48, 'rank_halvard'], [109, 31, 52, 'rank_truls'], [110, 27, 30, 'rank_rasmus'], [111, 45, 54, 'rank_bjorn'],
];
for (const [id, x, y, inspect] of KNOWN) put(id, 'ranked', x, y, 1, 1, { inspect });
// Tyra's: a child, who beat the drum.
put(120, 'rank-child', 25, 40, 1, 1, { inspect: 'tyras_hollow', changes: 'why_you_left_for=hollow' });
// From Runhem, if nobody was left there: they got off the sleds here.
[[39, 63], [42, 63], [38, 65], [43, 65], [39, 67], [42, 67]].forEach(([x, y], i) => put(121 + i, 'ranked', x, y, 1, 1, { show: 'runhem_stands_here', ...(i === 0 ? { inspect: 'runhem_rows' } : {}) })); // 121-126
// Where the days' own Hollows are given a place.
[[37, 46], [37, 50], [37, 52], [37, 54], [35, 44], [43, 44], [43, 54]].forEach(([x, y], i) => spot(`row${i}`, x, y));
const keep = Object.keys(n).filter((k) => k.startsWith('row') && k.endsWith('X')).map((k) => [n[k], n[k.replace(/X$/, 'Y')]]);

// The rows: two armies, facing each other over the road.
let id = 1000;
const nearHut = (x, y) => x > 41 && x < 50 && y > 44 && y < 53;
for (let y = 14; y <= 60; y += 2) for (const x of [23, 25, 27, 29, 31, 33, 35, 37, 43, 45, 47, 49, 51, 53, 55, 57]) {
  const me = id++; // counted even where nobody stands, so that a change here moves no other
  if (x >= FIELD.x0 && x <= FIELD.x1 && y >= FIELD.y0 && y <= FIELD.y1) continue;
  if (nearHut(x, y) || taken[idx(x, y)] || keep.some(([kx, ky]) => kx === x && ky === y)) continue;
  if (get(x, y) !== 'snow' || (y >= 38 && y <= 40)) continue; // the paths
  if ((x < 25 || x > 55) && y > 53) continue; // the sheep
  if (hash(x, y, 3) < 0.06) continue; // somebody is missing here and there
  put(me, 'ranked', x, y);
}
const standing = objects.filter((o) => o.type === 'ranked' || o.type === 'rank-child').length;

const spawn = { x: 40, y: 79 };
const PLACES = [
  ['gras-road', 'The road to Runhem', 40, 77],
  ['the-rows', 'The rows', 40, 60],
  ['the-field', 'The field between them', 40, 38],
  ['ansgars-hut', "The hut among the rows", 44, 48],
  ['ostanrad', 'Östanrad', 66, 38],
  ['vastanrad', 'Västanrad', 13, 38],
  ['gras-north', 'The road to Kronvall', 40, 4],
];

const lines = PATHS.flatMap(([, l]) => l.slice(1).flatMap(([bx, by], i) => Array.from({ length: 30 }, (_, k) => [l[i][0] + ((bx - l[i][0]) * k) / 29, l[i][1] + ((by - l[i][1]) * k) / 29])));
const homes = Object.keys(n).filter((k) => k.endsWith('X')).map((k) => [n[k], n[k.replace(/X$/, 'Y')]]);
const clear = (x, y) => lines.every(([lx, ly]) => Math.hypot(lx - x - 0.5, ly - y - 0.5) > 1.6)
  && PLACES.every(([, , px, py]) => Math.hypot(px - x, py - y) > 2.4)
  && homes.every(([hx, hy]) => Math.hypot(hx - x, hy - y) > 1.8)
  && !(x >= 22 && x <= 58 && y >= 13 && y <= 61)
  && objects.every((o) => x < o.x / T - 1 || x > (o.x + o.width) / T || y < o.y / T - 1 || y > (o.y + o.height) / T + 1);
let fresh = 9000;
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  if (get(x, y) !== 'snow' || !clear(x, y)) continue;
  const k = hash(x, y, 7);
  if (k < 0.012) put(fresh++, 'boulder', x, y);
  else if (k < 0.07) put(fresh++, 'heather', x, y);
}

// The people. Last, so that nothing above gets another id because of them.
[['ansgar', 47, 50], ['jon', 48, 50], ['marta', 65, 53], ['elof', 17, 46], ['gunnel', 63, 38], ['birger', 17, 38], ['tyra', 23, 39]].forEach(([npc, x, y], i) => put(200 + i, 'npc', x, y, 1, 1, { npc })); // 200-206
spot('gunnelField', 42, 39);
spot('birgerField', 38, 39);
spot('wardenHome', 70, 25);
Object.assign(n, { fieldX: 40, fieldY: 38 });
// The queue: down the road from the hut, one behind the other.
for (let i = 0; i < 6; i++) spot(`queue${i}`, 41, 50 + i * 2);
// Those she has helped the quick way stand here on the last days, and wait to be told something.
for (let i = 0; i < 14; i++) spot(`waits${i}`, i % 2 ? 36 : 38, (i % 2 ? 49 : 48) + Math.floor(i / 2) * 2);

// --- Checks -----------------------------------------------------------------------

const problems = [];
for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) {
  const k = get(x, y);
  if (k === 'drift' || (k === 'road' && !['npc', 'weapons', 'fence'].includes(o.type))) problems.push(`${o.name} (${o.id}) at ${x},${y} stands on ${k}`);
}
for (const [name, x] of Object.entries(n)) if (name.endsWith('X') && name !== 'fieldX') {
  const y = n[name.replace(/X$/, 'Y')];
  if (get(x, y) === 'drift' || taken[idx(x, y)]) problems.push(`${name} at ${x},${y} is taken`);
}
if (standing < 250) problems.push(`Only ${standing} stand in the rows`);
if (problems.length) {
  console.error('The map is not right:\n  ' + problems.join('\n  '));
  process.exitCode = 1;
}

// --- Output -----------------------------------------------------------------------

const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'int' : 'string', value });
const tiles = (tid, name, data, visible = true) => ({ id: tid, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible, data });
const group = (gid, name, list) => ({ id: gid, name, type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown', objects: list });
const map = {
  type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
  infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 6, nextobjectid: 9999,
  // moor: no forest and no mountains round it, only drifts and distance.
  properties: Object.entries({ spawnX: spawn.x, spawnY: spawn.y, moor: 1, ...n }).map(([k, v]) => prop(k, v)),
  tilesets: [{ firstgid: 1, name: 'tiles', image: 'tiles.png', imagewidth: 576, imageheight: 16, tilewidth: 32, tileheight: 16, tilecount: 18, columns: 18, margin: 0, spacing: 0 }],
  layers: [
    tiles(1, 'ground', kind.map((k) => GID[k])),
    group(2, 'objects', objects),
    group(4, 'places', PLACES.map(([pid, name, x, y], i) => ({ id: 9900 + i, name, type: 'place', point: true, x: x * T + T / 2, y: y * T + T / 2, width: 0, height: 0, rotation: 0, visible: true, properties: [prop('place', pid)] }))),
    group(5, 'paths', PATHS.map(([name, pts], i) => ({ id: 9950 + i, name, type: 'path', x: 0, y: 0, width: 0, height: 0, rotation: 0, visible: true, polyline: pts.map(([x, y]) => ({ x: Math.round(x * T * 10) / 10, y: Math.round(y * T * 10) / 10 })) }))),
    tiles(3, 'collision', kind.map((k, i) => (k === 'drift' || taken[i] ? GID.blocked : 0)), false),
  ],
};
if (!problems.length) {
  writeFileSync(join(maps, 'graslatten-near.json'), JSON.stringify(map) + '\n');
  console.log(`wrote assets/maps/graslatten-near.json (${W}x${H}, ${objects.length} things, ${standing} in the rows)`);
}
if (process.argv.includes('--show')) {
  const C = { snow: '.', road: ':', drift: '^' };
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => C[get(x, y)]));
  const L = { ranked: 'i', heather: ',', boulder: 'o', 'turf-house': 'T', fence: '#', goat: 'g', hut: 'H' };
  for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) rows[y][x] = L[o.type] ?? o.name[0].toUpperCase();
  console.log(rows.map((r) => r.join('')).join('\n'));
}
