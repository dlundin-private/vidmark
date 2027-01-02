// Generates assets/maps/kronvall-near.json: Kronvall, 57 x 84 squares seen from
// above (docs/chapter-5-kronvall.md, "What to build", step 1). A hill of tall
// houses, in terraces: the open gate and the lower town in the south, then the
// bread quarter (west) and the ledger houses (east), the children's house, and
// the winter hall at the top. One straight street climbs through all of it.
//
// Saves refer to things by id: never give a thing another id once this is
// published. New things get new ones.
//
// A normal Tiled JSON map (orthogonal). North is up.
import process from 'node:process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 57;
const H = 84;
const T = 16;
const maps = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'maps');
// Order in assets/maps/tiles.png, which only Tiled looks at; firstgid 1.
const GID = { snow: 1, blocked: 8, road: 9, drift: 13, stone: 15 };

// --- Ground --------------------------------------------------------------------

const idx = (x, y) => y * W + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const kind = new Array(W * H).fill('snow');
const get = (x, y) => (inMap(x, y) ? kind[idx(x, y)] : 'drift');
const fill = (x0, y0, x1, y1, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inMap(x, y)) kind[idx(x, y)] = k; };

/** The city lies between these columns. Its street is three wide, up the middle. */
const CITY = { x0: 5, x1: 51 };
const STREET = { x0: 27, x1: 29 };
const ALLEYS = [[17, 18], [38, 39]];
/** Where each row of houses stands: the first row of the street in front of it. */
const ROW = { gate: 71, soup: 62, low: 52, mid: 43, high: 34, children: 24 };
/** The walls that hold the hill up, and how far they reach. */
const WALLS = [{ y: 55, x0: 5, x1: 51 }, { y: 27, x0: 5, x1: 51 }, { y: 17, x0: 12, x1: 44 }];
const GATE_Y = 75;

const wave = (v, seed) => 2.4 + 1.3 * Math.sin(v / 5.3 + seed) + 0.7 * Math.sin(v / 2.1 + seed * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const out = y < GATE_Y - 1
    ? x < CITY.x0 || x > CITY.x1 || y < 5 || (y <= 17 && (x < 12 || x > 44))
    : Math.abs(x - 28) > 2.5 && (x < wave(y, 1) || W - 1 - x < wave(y, 4) || H - 1 - y < wave(x, 2));
  if (out) kind[idx(x, y)] = 'drift';
}
fill(STREET.x0, GATE_Y, STREET.x1, H - 1, 'road');
fill(STREET.x0, 9, STREET.x1, GATE_Y - 1, 'stone');
for (const y of Object.values(ROW)) fill(CITY.x0, y, CITY.x1, y + 2, 'stone');
for (const [x0, x1] of [...ALLEYS, [5, 6], [50, 51]]) fill(x0, ROW.children, x1, ROW.gate + 2, 'stone');
fill(23, ROW.soup, 33, ROW.soup + 3, 'stone'); // the square with the kettle
fill(15, 9, 41, 16, 'stone'); // before the hall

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

put(1, 'winter-hall', 21, 5, 15, 4, { inspect: 'place_winter_hall' });
put(2, 'guest-house', 22, ROW.soup - 2, 4, 2, { rest: true });
put(3, 'soup-kettle', 31, ROW.soup + 1);
put(4, 'children-house', 10, ROW.children - 2, 7, 2);
put(5, 'gate-pier', 25, GATE_Y);
put(6, 'gate-pier', 31, GATE_Y);

// The houses, in rows: three, four, three, an alley, three, four, and the street. The same on the other side.
const WEST = [[7, 3], [10, 4], [14, 3], [19, 3], [22, 4]];
const SPECIAL = {
  'low,22': 'bake-house', 'mid,10': 'bake-house', 'high,10': 'bake-house',
  'low,31': 'ledger-house', 'low,43': 'ledger-house', 'mid,43': 'ledger-house', 'high,31': 'ledger-house', 'high,43': 'ledger-house',
};
Object.entries(ROW).forEach(([row, y], r) => {
  const plots = [...WEST, ...WEST.map(([x, w]) => [W - x - w, w])];
  plots.forEach(([x, w], i) => {
    if (taken[idx(x, y - 2)]) return;
    const id = 100 + r * 20 + i;
    const special = SPECIAL[`${row},${x}`];
    // Those who only live there have narrow houses: two on the wider plots.
    const wide = special || w < 4 ? w : 2;
    put(id, special ?? 'town-house', x, y - 2, wide, 2);
    if (wide < w) put(id + 10, 'town-house', x + wide, y - 2, w - wide, 2);
  });
  // A lamp for every other house, on the far side of the street.
  [8, 14, 20, 25, 31, 36, 42, 48].forEach((x, i) => put(300 + r * 20 + i, 'street-lamp', r < 2 && x === 25 ? 23 : r < 2 && x === 31 ? 33 : x, y + 2));
});
// Up the street, between the rows, and before the hall.
[67, 58, 48, 39, 30, 20].forEach((y, i) => {
  put(420 + i * 2, 'street-lamp', 26, y);
  put(421 + i * 2, 'street-lamp', 30, y);
});
[[17, 10], [39, 10], [17, 15], [39, 15]].forEach(([x, y], i) => put(440 + i, 'street-lamp', x, y));

// The hill is held up by walls, and there are steps where a street meets one.
WALLS.forEach(({ y, x0, x1 }, i) => {
  const steps = [[STREET.x0, STREET.x1], ...(i < 2 ? ALLEYS : [])].sort((a, b) => a[0] - b[0]);
  let from = x0;
  steps.forEach(([a, b], k) => {
    put(500 + i * 10 + k, 'hill-wall', from, y, a - from, 1);
    put(530 + i * 10 + k, 'steps', a, y, b - a + 1, 1);
    from = b + 1;
  });
  put(500 + i * 10 + steps.length, 'hill-wall', from, y, x1 - from + 1, 1);
});

// What they do all day.
put(600, 'long-bench', 24, ROW.soup + 2, 2, 1);
put(601, 'long-bench', 33, ROW.soup, 2, 1);
put(602, 'brooms', 24, ROW.gate, 1, 1);
put(603, 'brooms', 32, ROW.gate, 1, 1);
[[19, ROW.low], [14, ROW.mid], [7, ROW.mid], [14, ROW.high], [20, ROW.high]].forEach(([x, y], i) => put(610 + i, 'bread-rack', x, y, 2, 1));
[[35, ROW.low], [41, ROW.mid], [48, ROW.mid], [35, ROW.high], [41, ROW.high]].forEach(([x, y], i) => put(620 + i, 'ledger-stack', x, y));
[9, 11, 13, 15].forEach((x, i) => put(630 + i, 'snow-child', x, ROW.children + 2));
put(640, 'sled', 20, ROW.children, 2, 1);
put(641, 'well', 36, ROW.children);
put(642, 'crate', 43, ROW.low);
put(643, 'crate', 24, ROW.mid);
put(644, 'sled', 21, 79, 2, 1);

const spawn = { x: 28, y: 79 };
const PLACES = [
  ['kron-road', 'The road from the plain', 28, 81],
  ['kron-gate', 'The gate', 28, 74],
  ['lower-town', 'The lower town', 28, 64],
  ['bread-quarter', 'The bread quarter', 12, 44],
  ['ledger-houses', 'The ledger houses', 44, 44],
  ['childrens-house', "The children's house", 13, 25],
  ['winter-hall', 'The winter hall', 28, 11],
];
// What goes dark together (src/systems/quarters.ts). The hall is in none of them.
const QUARTERS = { lower: [5, 56, 51, 75], bread: [5, 28, 28, 55], ledger: [29, 28, 51, 55], children: [5, 18, 51, 27] };
// Nobody leaves a track: it has just been swept. Only the road outside has any.
const PATHS = [['kron-road', [[28.5, 76], [28.3, 80], [28.5, H]]]];

// --- Checks -----------------------------------------------------------------------

const problems = [];
for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) {
  if (get(x, y) === 'drift') problems.push(`${o.name} (${o.id}) at ${x},${y} stands in a drift`);
}
if (new Set(objects.map((o) => o.id)).size !== objects.length) problems.push('Two things have the same id');
for (const [id, , x, y] of PLACES) if (taken[idx(x, y)] || get(x, y) === 'drift') problems.push(`${id} at ${x},${y} is taken`);
if (problems.length) {
  console.error('The map is not right:\n  ' + problems.join('\n  '));
  process.exit(1);
}

// --- Output -----------------------------------------------------------------------

const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'int' : 'string', value });
const tiles = (tid, name, data, visible = true) => ({ id: tid, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible, data });
const group = (gid, name, list) => ({ id: gid, name, type: 'objectgroup', x: 0, y: 0, opacity: 1, visible: true, draworder: 'topdown', objects: list });
const corners = Object.entries(QUARTERS).flatMap(([q, [x0, y0, x1, y1]]) => [[`${q}X0`, x0], [`${q}Y0`, y0], [`${q}X1`, x1], [`${q}Y1`, y1]]);
const walkable = new Set(['steps']);
const blocked = new Uint8Array(W * H);
for (const o of objects) if (!walkable.has(o.type)) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) blocked[idx(x, y)] = 1;
const map = {
  type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
  infinite: false, width: W, height: H, tilewidth: T, tileheight: T, nextlayerid: 6, nextobjectid: 9999,
  // moor: the plain goes on round it, and no mountains. city: its streets are paved, and swept.
  properties: Object.entries({ spawnX: spawn.x, spawnY: spawn.y, moor: 1, city: 1, ...Object.fromEntries(corners) }).map(([k, v]) => prop(k, v)),
  tilesets: [{ firstgid: 1, name: 'tiles', image: 'tiles.png', imagewidth: 576, imageheight: 16, tilewidth: 32, tileheight: 16, tilecount: 18, columns: 18, margin: 0, spacing: 0 }],
  layers: [
    tiles(1, 'ground', kind.map((k) => GID[k])),
    group(2, 'objects', objects),
    group(4, 'places', PLACES.map(([pid, name, x, y], i) => ({ id: 9900 + i, name, type: 'place', point: true, x: x * T + T / 2, y: y * T + T / 2, width: 0, height: 0, rotation: 0, visible: true, properties: [prop('place', pid)] }))),
    group(5, 'paths', PATHS.map(([name, pts], i) => ({ id: 9950 + i, name, type: 'path', x: 0, y: 0, width: 0, height: 0, rotation: 0, visible: true, polyline: pts.map(([x, y]) => ({ x: Math.round(x * T * 10) / 10, y: Math.round(y * T * 10) / 10 })) }))),
    tiles(3, 'collision', kind.map((k, i) => (k === 'drift' || blocked[i] ? GID.blocked : 0)), false),
  ],
};
writeFileSync(join(maps, 'kronvall-near.json'), JSON.stringify(map) + '\n');
console.log(`wrote assets/maps/kronvall-near.json (${W}x${H}, ${objects.length} things)`);
if (process.argv.includes('--show')) {
  const C = { snow: '.', road: ':', stone: ' ', drift: '^' };
  const rows = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => C[get(x, y)]));
  const L = { 'street-lamp': 'i', 'town-house': 'T', 'hill-wall': '#', steps: '=' };
  for (const o of objects) for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) rows[y][x] = L[o.type] ?? o.name[0].toUpperCase();
  console.log(rows.map((r) => r.join('')).join('\n'));
}
