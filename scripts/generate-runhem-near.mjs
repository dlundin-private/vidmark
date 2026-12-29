// Generates assets/maps/runhem-near.json: Runhem and its moor, 72 x 88 squares
// seen from above (docs/chapter-3-runhem.md, "What to build", step 1). The long
// hall and a dozen turf houses in the south; the north gate; and two roads of
// poles over the moor that part there and meet again under the north mark.
//
// Saves refer to things by id: never give a thing another id once this is
// published. New things get new ones.
//
// A normal Tiled JSON map (orthogonal). North is up.
import process from 'node:process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 72;
const H = 88;
const T = 16;
const maps = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'maps');

// Order in assets/maps/tiles.png, which only Tiled looks at; firstgid 1.
const GID = { snow: 1, ice: 5, blocked: 8, road: 9, drift: 13 };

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

// The roads, from where one sets out. Each has its poles; together there are forty-one of them (Eskil has counted).
const ROADS = [
  { name: 'south-road', poles: 7, from: 1.2, line: [[36.5, 64.6], [36.6, 69], [35.4, 75], [36.8, 81], [36.5, H]] },
  { name: 'moor-road', poles: 18, from: 2.4, line: [[36, 47], [38, 41], [43.4, 37], [45, 29], [39.4, 22.6], [35.6, 15.6], [37, 9.6]] },
  { name: 'old-road', poles: 16, from: 4.6, line: [[36, 46.4], [28.6, 42], [23.6, 36.6], [22.6, 29], [26, 22], [31.4, 17.4], [35.2, 15]] },
];
// Trodden, but with no poles: inside the town, and out past the mark.
const PATHS = [
  ['past-the-hall', [[36.5, 64.6], [43, 64.8], [44.6, 60], [42, 56.4], [36.6, 53], [36, 47]]],
  ['west-houses', [[36.5, 65], [29, 65.4], [24.4, 67], [17.6, 63.6], [13, 63.4]]],
  ['east-houses', [[43, 65.4], [47.4, 68.6], [53.4, 68.4], [55, 65.4]]],
  ['well', [[44.6, 60], [48.4, 59.4], [52.6, 58]]],
  ['north', [[37, 9.6], [37, 0]]],
];
const smooth = (pts) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let s = 0; s < 8; s++) {
      const t = s / 8;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)));
    }
  }
  return [...out, pts.at(-1)];
};
for (const r of ROADS) r.line = smooth(r.line);

// The tarn, frozen to the bottom at its edges.
const TARN = { x: 55, y: 33, rx: 6.6, ry: 4.3 };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const a = Math.atan2(y - TARN.y, x - TARN.x);
  if (Math.hypot((x - TARN.x) / TARN.rx, (y - TARN.y) / TARN.ry) < 1 + 0.12 * Math.sin(a * 3 + 1)) set(x, y, 'ice');
}
for (const line of [...ROADS.map((r) => r.line), ...PATHS.map(([, l]) => l)]) for (let i = 1; i < line.length; i++) {
  const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
  for (let s = 0; s <= n; s++) set(Math.floor(ax + ((bx - ax) * s) / n), Math.floor(ay + ((by - ay) * s) / n), 'road');
}

// The moor has no walls: drifts, too deep to wade, and then only white.
const wave = (v, seed) => 2.6 + 1.5 * Math.sin(v / 5.3 + seed) + 0.9 * Math.sin(v / 2.1 + seed * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (get(x, y) === 'road' || Math.abs(x - 36.5) < 2.2) continue;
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

put(1, 'longhall', 30, 60, 13, 3, { rest: true });
put(2, 'hall-bell', 45, 63, 1, 1, { broken: true, inspect: 'hall_bell' });
put(3, 'well', 49, 57);
put(4, 'gatepost', 33, 47, 1, 1, { inspect: 'north_gate' });
put(5, 'gatepost', 38, 47, 1, 1, { inspect: 'north_gate' });
put(6, 'cairn', 18, 24, 1, 1, { broken: true, inspect: 'moor_cairn' });
put(7, 'mark-stone', 40, 7);
put(8, 'sled', 32, 8, 2, 1);
[[34, 10], [40, 10], [31, 7]].forEach(([x, y], i) => put(9 + i, 'lantern', x, y)); // 9-11
// A dozen houses.
[[23, 70, 4], [28, 75, 5], [42, 75, 4], [50, 71, 5], [18, 66, 4], [15, 60, 4], [20, 55, 4], [26, 51, 4], [42, 51, 4], [53, 54, 5], [55, 62, 4], [48, 65, 4]].forEach(([x, y, w], i) => put(20 + i, 'turf-house', x, y, w, 2, i === 4 ? { changes: 'quest_boy=truth' } : {})); // 20-31; 24 is Nils's, until they share one
// The goats, at the edge of town.
put(40, 'fence', 8, 60, 5, 1);
put(41, 'fence', 8, 66, 5, 1);
put(42, 'goat-shed', 8, 62, 2, 1);
[[11, 62], [12, 64], [9, 64], [14, 62]].forEach(([x, y], i) => put(43 + i, 'goat', x, y)); // 43-46
// The dyke, against the wind.
[[17, 5], [22, 6], [28, 5], [39, 5], [44, 6], [50, 5]].forEach(([x, w], i) => put(50 + i, 'dyke', x, 47, w, 1)); // 50-55
// The graves: no names on them. The last lies by itself.
[[13, 34], [16, 34], [19, 34], [12, 37], [15, 37], [18, 37], [13, 40], [16, 40], [19, 40], [10, 40], [9, 35]].forEach(([x, y], i) => put(60 + i, 'grave', x, y, 1, 1, i === 10 ? { inspect: 'last_grave', changes: 'grave_marked' } : {})); // 60-70
[[49, 30], [50, 36], [52, 38], [49, 34], [60, 29], [48, 32], [61, 36]].forEach(([x, y], i) => put(80 + i, 'reeds', x, y)); // 80-86

// The poles: on the east side of the road, evenly along it.
let pole = 101; // 101-141
for (const { line, poles, from } of ROADS) {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const step = (at.at(-1) - from - 1.6) / (poles - 1);
  for (let n = 0; n < poles; n++) {
    const d = from + n * step;
    const i = Math.min(line.length - 1, Math.max(1, at.findIndex((a) => a >= d)));
    const k = (d - at[i - 1]) / (at[i] - at[i - 1]);
    const [dx, dy] = [line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]];
    const l = Math.hypot(dx, dy);
    const side = dy < 0 ? 1.3 : -1.3;
    put(pole++, 'road-pole', Math.floor(line[i - 1][0] + dx * k - (dy / l) * side), Math.floor(line[i - 1][1] + dy * k + (dx / l) * side));
  }
}

const spawn = { x: 36, y: 84 };
const PLACES = [
  ['runhem-road', 'The road south', 36, 82],
  ['long-hall', 'The long hall', 36, 64],
  ['hall-bell', 'The hall-bell', 45, 64],
  ['runhem-well', 'The well', 49, 58],
  ['goat-pen', 'The goats', 13, 63],
  ['north-gate', 'The north gate', 36, 47],
  ['graves', 'The graves', 16, 38],
  ['tarn', 'The tarn', 50, 33],
  ['moor-cairn', 'The cairn on the moor', 18, 25],
  ['north-mark', 'The north mark', 38, 8],
];

// Heather sticking up through the snow, and stones: something to see oneself move by.
const lines = [...ROADS.map((r) => r.line), ...PATHS.map(([, l]) => l)].flat();
const clear = (x, y) => lines.every(([lx, ly]) => Math.hypot(lx - x - 0.5, ly - y - 0.5) > 1.6)
  && PLACES.every(([, , px, py]) => Math.hypot(px - x, py - y) > 2.4)
  && objects.every((o) => x < o.x / T - 1 || x > (o.x + o.width) / T || y < o.y / T - 1 || y > (o.y + o.height) / T + 1);
let fresh = 9000;
for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
  if (get(x, y) !== 'snow' || !clear(x, y)) continue;
  const town = y > 47 && x > 14 && x < 60;
  const k = hash(x, y, 7);
  if (k < (town ? 0.012 : 0.035)) put(fresh++, 'boulder', x, y);
  else if (k < (town ? 0.03 : 0.15)) put(fresh++, 'heather', x, y);
}

// The people, by day. Last, so that nothing above gets another id because of them.
[['ylva', 33, 64], ['ragna', 47, 58], ['eskil', 39, 50], ['sten', 14, 39], ['hedda', 15, 64], ['nils', 21, 63], ['vidar', 35, 9]].forEach(([npc, x, y], i) => put(200 + i, 'npc', x, y, 1, 1, { npc })); // 200-206

// The quests (step 6). After everything else, for the same reason.
put(210, 'milk-pail', 47, 38, 1, 1, { inspect: 'tarn_pail' });
put(211, 'goat-bell', 62, 32, 1, 1, { inspect: 'goat_bell', show: '!found_goat_bell' });
put(212, 'fence', 47, 61, 6, 1, { show: 'quest_law=east' });
// What the sled has brought, up at the mark (step 7): something to push.
put(213, 'crate', 34, 12);
put(214, 'crate', 39, 12);

// --- Checks -----------------------------------------------------------------------

const problems = [];
for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) {
  const k = get(x, y);
  if (o.type === 'reeds' ? !['snow', 'ice'].includes(k) : k !== 'snow') problems.push(`${o.name} (${o.id}) at ${x},${y} stands on ${k}`);
}
if (pole !== 142) problems.push(`${pole - 101} poles, and Eskil has counted forty-one`);
if (problems.length) {
  console.error('The map is not right:\n  ' + problems.join('\n  '));
  process.exitCode = 1;
}

// --- Output -----------------------------------------------------------------------

const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'int' : 'string', value });
const tiles = (id, name, data, visible = true) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible, data });
const group = (id, name, list) => ({ id, name, type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown', objects: list });
const map = {
  type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
  infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 6, nextobjectid: 9999,
  // moor: no forest and no mountains round it, only drifts and distance.
  properties: Object.entries({ spawnX: spawn.x, spawnY: spawn.y, moor: 1, gateX0: 34, gateX1: 37, gateY: 47, markX: 37, markY: 9, warden1X: 39, warden1Y: 9, warden2X: 33, warden2Y: 10, hallDoorX: 38, hallDoorY: 64 }).map(([k, v]) => prop(k, v)),
  tilesets: [{ firstgid: 1, name: 'tiles', image: 'tiles.png', imagewidth: 576, imageheight: 16, tilewidth: 32, tileheight: 16, tilecount: 18, columns: 18, margin: 0, spacing: 0 }],
  layers: [
    tiles(1, 'ground', kind.map((k) => GID[k])),
    group(2, 'objects', objects),
    group(4, 'places', PLACES.map(([id, name, x, y], i) => ({ id: 9900 + i, name, type: 'place', point: true, x: x * T + T / 2, y: y * T + T / 2, width: 0, height: 0, rotation: 0, visible: true, properties: [prop('place', id)] }))),
    group(5, 'paths', [...ROADS.map((r) => [r.name, r.line]), ...PATHS].map(([name, pts], i) => ({ id: 9950 + i, name, type: 'path', x: 0, y: 0, width: 0, height: 0, rotation: 0, visible: true, polyline: pts.map(([x, y]) => ({ x: Math.round(x * T * 10) / 10, y: Math.round(y * T * 10) / 10 })) }))),
    tiles(3, 'collision', kind.map((k, i) => (k === 'drift' || taken[i] ? GID.blocked : 0)), false),
  ],
};
if (!problems.length) {
  writeFileSync(join(maps, 'runhem-near.json'), JSON.stringify(map) + '\n');
  console.log(`wrote assets/maps/runhem-near.json (${W}x${H}, ${objects.length} things)`);
}
if (process.argv.includes('--show')) {
  const C = { snow: '.', ice: ' ', road: ':', drift: '^' };
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => C[get(x, y)]));
  const L = { 'road-pole': '!', heather: ',', boulder: 'o', 'turf-house': 'T', longhall: 'H', grave: '+', dyke: '=', gatepost: 'G', fence: '#', goat: 'g' };
  for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) rows[y][x] = L[o.type] ?? o.name[0].toUpperCase();
  console.log(rows.map((r) => r.join('')).join('\n'));
}
