// Generates assets/maps/kallsjo-near.json: Kallsjö for the new look, 68 x 96
// squares seen from above (docs/new-look.md, step 2). The same places, people
// and things as the old 256 x 256 map, pulled together so that something is
// always in sight. Things keep the ids they have on the old map, because saves
// refer to them by id.
//
// A normal Tiled JSON map (orthogonal). North is up.
import process from 'node:process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 68;
const H = 96;
const T = 16;
const maps = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'maps');
// What the first version's larger map held (docs/first-version.md).
const old = JSON.parse(readFileSync(join(maps, 'first-version.json'), 'utf8')).kallsjo;

// Order in assets/maps/tiles.png, which only Tiled looks at; firstgid 1.
const GID = { snow: 1, shore: 3, ice: 5, water: 7, blocked: 8, road: 9, iceRoad: 11, wood: 12, mountain: 13, thinIce: 14 };

function hash(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, scale, seed) {
  const x0 = Math.floor(x / scale), y0 = Math.floor(y / scale);
  const ease = (t) => t * t * (3 - 2 * t);
  const u = ease(x / scale - x0), v = ease(y / scale - y0);
  const mix = (a, b, t) => a + (b - a) * t;
  return mix(mix(hash(x0, y0, seed), hash(x0 + 1, y0, seed), u), mix(hash(x0, y0 + 1, seed), hash(x0 + 1, y0 + 1, seed), u), v);
}

// --- Ground --------------------------------------------------------------------

const idx = (x, y) => y * W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const kind = new Array(W * H).fill('snow');
const get = (x, y) => (inMap(x, y) ? kind[idx(x, y)] : 'mountain');
const set = (x, y, k) => inMap(x, y) && (kind[idx(x, y)] = k);
const fill = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, k); };
const LAKE_KINDS = new Set(['ice', 'thinIce', 'iceRoad', 'water', 'wood']);
const isLake = (x, y) => LAKE_KINDS.has(get(x, y));

const LAKE = { x: 35, y: 41, rx: 23, ry: 28.5 };
const ISLAND = { x: 24, y: 27, r: 5 };
const ROAD_X = 37;
const SHORE = 70; // the village's first row of land
const BAND = { y0: 38, y1: 40 };
const SAFE_ROUTE_X = 48;

for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const n = noise(x, y, 9, 11) - 0.5;
    const lake = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry) + n * 0.16;
    const island = Math.hypot(x - ISLAND.x, y - ISLAND.y) / ISLAND.r + n * 0.4;
    const headland = Math.hypot((x - 60) / 5.5, (y - 44) / 5);
    const edge = (Math.abs(x + 0.5 - W / 2) / 32.6) ** 5 + (Math.abs(y + 0.5 - H / 2) / 45.5) ** 5 + (noise(x, y, 5, 23) - 0.5) * 0.5;
    // Ice all the way round the island: she was born on it, not beside it.
    if ((lake < 1 || island < 1.6) && island >= 1 && headland >= 1 && y < SHORE) set(x, y, 'ice');
    // Closed all the way round, or she would walk into nothing at the edge of the map.
    else if ((edge > 1 && lake > 1.06) || x < 2 || y < 2 || x >= W - 2 || y >= H - 2) set(x, y, 'mountain');
  }
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (get(x, y) === 'snow' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => get(x + a, y + b) === 'ice')) set(x, y, 'shore');
}

// Trodden ways: drawn as tracks, and kept free of trees.
const PATHS = [
  ['street', [[14, 79], [22, 77.4], [31, 78.6], [37, 77], [43, 79]]],
  ['to-home', [[31, 78.6], [30, 82], [25.6, 82.6]]],
  ['to-jetty', [[31, 78.6], [30.4, 74.6], [29, 70.6]]],
  ['to-ice-road', [[37, 77], [37.4, 73], [37.4, 70]]],
  ['road-south', [[31, 78.6], [32.4, 85], [31, 90], [31.5, 96]]],
  ['east-track', [[43, 79], [52, 76.4], [58, 68], [61.6, 58], [61, 48], [58.6, 45.4]]],
  ['west-track', [[14, 79], [9.6, 72], [7, 62], [6.6, 52], [7.4, 43.4]]],
  ['north-road', [[37.5, 12], [37.2, 7], [37.5, 0]]],
];
for (const [, pts] of PATHS) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
    for (let s = 0; s <= steps; s++) {
      const x = ax + ((bx - ax) * s) / steps, y = ay + ((by - ay) * s) / steps;
      for (const [ox, oy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const cx = Math.floor(x) + ox, cy = Math.floor(y) + oy;
        if (inMap(cx, cy) && !isLake(cx, cy)) set(cx, cy, ox || oy ? (get(cx, cy) === 'mountain' ? 'snow' : get(cx, cy)) : 'road');
      }
    }
  }
}
for (let y = 0; y < SHORE; y++) for (let x = ROAD_X - 1; x <= ROAD_X + 1; x++) if (get(x, y) === 'ice') set(x, y, 'iceRoad');
fill(28, SHORE - 7, 29, SHORE - 1, 'wood'); // the jetty
const hole = { x: 32, y: 60 };
fill(hole.x, hole.y, hole.x + 1, hole.y + 1, 'water');
for (const [dx, dy] of [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [1, 3], [2, 3]]) set(47 + dx, 25 + dy, 'water');
for (let y = BAND.y0; y <= BAND.y1; y++) for (let x = 0; x < W; x++) if (get(x, y) === 'ice' || get(x, y) === 'iceRoad') set(x, y, 'thinIce');
// Its edges are ragged, except where the road and the hermit's way cross it.
for (let x = 0; x < W; x++) {
  if (Math.abs(x - ROAD_X) <= 4 || Math.abs(x - SAFE_ROUTE_X) <= 1) continue;
  for (let i = 1; i <= Math.round(noise(x, 0, 4, 51) * 3); i++) if (get(x, BAND.y0 - i) === 'ice') set(x, BAND.y0 - i, 'thinIce');
  for (let i = 1; i <= Math.round(noise(x, 9, 5, 52) * 3); i++) if (get(x, BAND.y1 + i) === 'ice') set(x, BAND.y1 + i, 'thinIce');
}

// --- Things ---------------------------------------------------------------------

// Things of one kind keep the old map's ids, in the old map's order.
const oldIds = {};
const kindOf = (name, show) => `${name}|${show ?? ''}`;
for (const o of old.objects) {
  (oldIds[kindOf(o.name, o.properties?.find((p) => p.name === 'show')?.value)] ??= []).push(o.id);
}
const objects = [];
const taken = new Uint8Array(W * H);
let fresh = 9000;
function place(name, x, y, w = 1, h = 1, extra = {}) {
  for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
    if (!inMap(tx, ty) || taken[idx(tx, ty)]) throw new Error(`Can't place ${name} at ${x},${y}`);
    taken[idx(tx, ty)] = 1;
  }
  const id = name.startsWith('tree-') ? fresh++ : oldIds[kindOf(name, extra.show)]?.shift();
  if (!id) throw new Error(`The old map has no ${name} left to match`);
  objects.push({ id, name, x, y, w, h, ...extra });
}

// Placed in the old map's order within each kind.
place('house', 24, 79, 5, 2, { rest: true }); // Signe's home
place('house-small', 43, 76, 4, 2); // Old Gerda
place('hut', 11, 76, 4, 2); // Ebbe
place('net-rack', 12, 71, 2, 1, { broken: true });
place('net-rack', 17, 72, 2, 1, { broken: true });
place('boathouse', 21, 71, 4, 2); // where the Hollow sits
place('boathouse', 46, 71, 4, 2);
place('statue', 41, 71, 1, 1, { inspect: 'place_statue' });
place('sled', 34, 78, 2, 1);
place('boat', 25, 70, 2, 1, { broken: true });
place('crate', 26, 74);
place('crate', 31, 72);
place('crate', 44, 72);
place('house-small', 16, 81, 4, 2);
place('house-small', 37, 82, 4, 2);
for (const [x, y] of [[26, 68], [26, 66], [27, 65], [31, 68], [31, 66], [32, 67]]) place('reeds', x, y);
place('hut', 60, 41, 4, 2); // the hermit
place('ruin', 21, 24, 2, 2, { inspect: 'place_maren_home' });
place('ruin', 25, 25, 2, 2);
place('ruin', 22, 29, 2, 2);
place('ruin', 3, 38, 2, 2);
place('ruin', 8, 46, 2, 2);
place('ruin', 3, 46, 2, 2);
place('shelter', 6, 40, 4, 2, { broken: true, rest: true, inspect: 'place_shelter' });
place('tithe-sled', 33, 88, 2, 1, { broken: true, inspect: 'place_tithe_sled' });
place('cairn', 40, 7, 1, 1, { inspect: 'place_cairn' });
place('firepit', 31, 76);
place('net-ice', hole.x - 2, hole.y - 1, 1, 1, { show: 'quest_nets=mended|offering' });
place('net-ice', hole.x - 1, hole.y + 3, 1, 1, { show: 'quest_nets=mended|offering' });
place('torch-burnt', 40, 71, 1, 1, { show: 'played_maren' });
place('torch-burnt', 42, 71, 1, 1, { show: 'played_maren' });
// The supply sled that never made it across, its load spilled.
place('sled', ROAD_X - 5, BAND.y0 - 5, 2, 1, { inspect: 'place_stranded_sled' });
for (const [dx, dy] of [[1, -6], [-1, -8], [3, -4], [-3, -3]]) place('crate', ROAD_X + dx, BAND.y0 + dy);

for (let y = SHORE - 3; y > 12; y -= 6) {
  if (y >= BAND.y0 - 1 && y <= BAND.y1 + 1) continue;
  for (const x of [ROAD_X - 2, ROAD_X + 2]) if (get(x, y) === 'ice' && !taken[idx(x, y)]) place('ice-marker', x, y);
}
for (const y of [BAND.y0 - 1, BAND.y0 + 1, BAND.y1 + 1]) for (const x of [ROAD_X - 2, ROAD_X + 2]) place('ice-marker', x, y, 1, 1, { show: 'ice_road_open' });

for (const [name, npc, x, y] of [
  ['Torvald', 'torvald', hole.x + 2, hole.y + 1],
  ['Lilja', 'lilja', 29, 61],
  ['Ebbe', 'ebbe', 16, 73],
  ['The Hollow', 'hollow', 23, 73],
  ['Old Gerda', 'gerda', 41, 73],
  ['Reeve Olle', 'olle', 34, 77],
  ['The hermit', 'hermit', 59, 44],
]) place(name, x, y, 1, 1, { npc });

const spawn = { x: 25, y: 82 };
const PLACES = [
  ['home', 'Home', spawn.x, spawn.y],
  ['jetty', 'The jetty', 28, 66],
  ['boathouse', 'The boathouse', 23, 73],
  ['statue', 'Saint Maren', 41, 72],
  ['ebbe', "Ebbe's nets", 15, 73],
  ['fishing', "Father's fishing hole", hole.x, hole.y],
  ['ice-road', 'The ice road', ROAD_X, 53],
  ['cracked-ice', 'The cracked ice', ROAD_X, BAND.y0 + 1],
  ['open-water', 'Open water', 48, 27],
  ['island', "Maren's village", ISLAND.x, ISLAND.y],
  ['hermit', "The hermit's hut", 60, 43],
  ['abandoned', 'The empty village', 7, 43],
  ['tithe-sled', 'The Tithe sled', 34, 89],
  ['cairn', 'The cairn', 40, 8],
  ['pass-south', 'The pass south', 31, 93],
  ['pass-north', 'The pass north', ROAD_X, 3],
];

// Birch and spruce, never where they would hide or block something: a tree
// covers what stands up to four squares behind it.
const wanted = [...objects.map((o) => [o.x, o.y, o.w, o.h]), ...PLACES.map(([, , x, y]) => [x, y, 1, 1])];
const covers = (x, y) => wanted.some(([ox, oy, w, h]) => x >= ox - 2 && x <= ox + w + 1 && y >= oy - 2 && y <= oy + h + 4);
const nearWay = (x, y) => {
  for (let dy = -1; dy <= 4; dy++) for (let dx = -1; dx <= 1; dx++) if (get(x + dx, y - dy) === 'road') return true;
  return false;
};
for (let y = 1; y < H; y++) {
  for (let x = 1; x < W - 1; x++) {
    if (get(x, y) !== 'snow' || covers(x, y) || nearWay(x, y)) continue;
    let crowded = false;
    for (let dy = -2; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) if (inMap(x + dx, y + dy) && taken[idx(x + dx, y + dy)]) crowded = true;
    if (!crowded && hash(x, y, 7) < (noise(x, y, 7, 31) > 0.5 ? 0.42 : 0.16)) place(hash(x, y, 8) < 0.3 ? 'tree-spruce' : 'tree-birch', x, y);
  }
}

// --- Checks -----------------------------------------------------------------------

const ON_ICE = new Set(['ice-marker', 'reeds', 'net-ice', 'Lilja', 'Torvald']);
const problems = [];
for (const o of objects) {
  const stranded = (o.name === 'sled' || o.name === 'crate') && o.y < BAND.y0;
  for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
    const k = get(x, y);
    if (k === 'water' || k === 'mountain') problems.push(`${o.name} at ${x},${y} stands in ${k}`);
    else if (isLake(x, y) !== (ON_ICE.has(o.name) || stranded)) problems.push(`${o.name} at ${x},${y} is on the wrong side of the shore`);
  }
}
const left = Object.entries(oldIds).filter(([k, v]) => v.length && !/^(mountain|birch|ice-marker\|$)/.test(k));
for (const [k, v] of left) problems.push(`left behind from the old map: ${k} (${v.join(', ')})`);
if (problems.length) {
  console.error('The map is not right:\n  ' + problems.join('\n  '));
  process.exit(1);
}

// --- Output -----------------------------------------------------------------------

const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'int' : typeof value === 'boolean' ? 'bool' : 'string', value });
const tiles = (id, name, data, visible = true) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible, data });
const group = (id, name, list) => ({ id, name, type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown', objects: list });
const map = {
  type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
  infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 6, nextobjectid: 9999,
  properties: Object.entries({
    spawnX: spawn.x, spawnY: spawn.y, bandY0: BAND.y0, bandY1: BAND.y1, safeRouteX: SAFE_ROUTE_X,
    iceRoadX0: ROAD_X - 1, iceRoadX1: ROAD_X + 1, hermitVillageX: 30, hermitVillageY: 77,
  }).map(([k, v]) => prop(k, v)),
  tilesets: [{ firstgid: 1, name: 'tiles', image: 'tiles.png', imagewidth: 448, imageheight: 16, tilewidth: 32, tileheight: 16, tilecount: 14, columns: 14, margin: 0, spacing: 0 }],
  layers: [
    tiles(1, 'ground', kind.map((k) => GID[k])),
    group(2, 'objects', objects.map((o) => ({
      id: o.id, name: o.name, type: o.npc ? 'npc' : o.name, x: o.x * T, y: o.y * T, width: o.w * T, height: o.h * T, rotation: 0, visible: true,
      properties: ['npc', 'broken', 'rest', 'inspect', 'show'].filter((k) => o[k]).map((k) => prop(k, o[k])),
    }))),
    group(4, 'places', PLACES.map(([id, name, x, y], i) => ({ id: 9900 + i, name, type: 'place', point: true, x: x * T + T / 2, y: y * T + T / 2, width: 0, height: 0, rotation: 0, visible: true, properties: [prop('place', id)] }))),
    group(5, 'paths', PATHS.map(([name, pts], i) => ({ id: 9950 + i, name, type: 'path', x: 0, y: 0, width: 0, height: 0, rotation: 0, visible: true, polyline: pts.map(([x, y]) => ({ x: x * T, y: y * T })) }))),
    tiles(3, 'collision', kind.map((k, i) => (k === 'water' || k === 'mountain' || taken[i] ? GID.blocked : 0)), false),
  ],
};
writeFileSync(join(maps, 'kallsjo-near.json'), JSON.stringify(map) + '\n');
console.log(`wrote assets/maps/kallsjo-near.json (${W}x${H}, ${objects.length} things)`);
if (process.argv.includes('--show')) {
  const C = { snow: '.', shore: ',', ice: ' ', iceRoad: 'I', water: 'O', road: '=', wood: '#', mountain: '^', thinIce: 'x' };
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => C[get(x, y)]));
  for (const o of objects) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) rows[y][x] = o.name === 'tree-birch' ? 'b' : o.name === 'tree-spruce' ? 's' : o.npc ? '@' : o.name[0].toUpperCase();
  console.log(rows.map((r) => r.join('')).join('\n'));
}
