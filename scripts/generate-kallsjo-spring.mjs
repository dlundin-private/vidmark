// Generates assets/maps/kallsjo-spring.json: Kallsjö after the end of the story
// (docs/chapter-5-kronvall.md, "Then it is spring"). It is the winter's map
// (kallsjo-near.json; run that script first) with the ice turned to water, and
// without everything that lay on the ice. Things keep their ids, so that what
// Signe mended in the winter is whole here too.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const T = 16;
const maps = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'maps');
const map = JSON.parse(readFileSync(join(maps, 'kallsjo-near.json'), 'utf8'));
const W = map.width;
const H = map.height;
const layer = (name) => map.layers.find((l) => l.name === name);

// The same order as in generate-kallsjo-near.mjs.
const WATER = 7;
const ICE = new Set([5, 6, 11, 14]);
const ground = layer('ground').data.map((gid) => (ICE.has(gid) ? WATER : gid));
const wet = (x, y) => ground[Math.floor(y) * W + Math.floor(x)] === WATER;
const wasWet = (o) => wet(o.x / T, o.y / T);

// --- Things ------------------------------------------------------------------------

/** What belongs to the winter, or to a story that is over. */
const GONE = new Set(['ice-marker', 'net-ice', 'torch-burnt', 'npc']);
/** There is nowhere to rest, and only what has something new to say is looked at. */
const INSPECT = { place_statue: 'spring_statue', place_maren_home: 'place_maren_home', place_cairn: 'place_cairn' };
const objects = layer('objects').objects.flatMap((o) => {
  const npc = (o.properties ?? []).some((p) => p.name === 'npc');
  if (npc || GONE.has(o.type) || GONE.has(o.name) || (wasWet(o) && o.name !== 'reeds')) return [];
  const properties = (o.properties ?? []).flatMap((p) => {
    if (p.name === 'rest' || p.name === 'show') return [];
    if (p.name !== 'inspect') return [p];
    return INSPECT[p.value] ? [{ ...p, value: INSPECT[p.value] }] : [];
  });
  return [{ ...o, properties }];
});
const thing = (id, name, x, y, properties) => ({ id, name, type: name, x: x * T, y: y * T, width: T, height: T, rotation: 0, visible: true, properties: Object.entries(properties).map(([k, value]) => ({ name: k, type: 'string', value })) });
// New things, with ids of their own.
objects.push(
  thing(9001, 'rope', 28, 63, { inspect: 'spring_jetty' }),
  thing(9002, 'letter-box', 29, 81, { inspect: 'spring_letter', show: 'lilja_choice=stays' }),
);

// --- What one walks on ---------------------------------------------------------------

const collision = layer('collision').data.map((gid, i) => (ground[i] === WATER ? 1 : gid));
// Where a thing of the winter stood on land, there is room again.
for (const o of layer('objects').objects) {
  if (objects.some((q) => q.id === o.id)) continue;
  for (let y = o.y / T; y < (o.y + o.height) / T; y++) for (let x = o.x / T; x < (o.x + o.width) / T; x++) if (!wet(x, y)) collision[y * W + x] = 0;
}

const places = layer('places').objects.filter((p) => !wet(p.x / T, p.y / T) && !(p.properties ?? []).some((q) => q.value === 'island'));
/** Footprints only where there is ground all the way. */
const dry = (p) => {
  const at = (p.polyline ?? []).map((q) => [(p.x + q.x) / T, (p.y + q.y) / T]);
  return at.slice(1).every(([bx, by], i) => {
    const [ax, ay] = at[i];
    for (let k = 0; k <= 40; k++) {
      const [x, y] = [ax + ((bx - ax) * k) / 40, ay + ((by - ay) * k) / 40];
      if (x >= 0 && y >= 0 && x < W && y < H && wet(x, y)) return false;
    }
    return true;
  });
};

Object.assign(layer('ground'), { data: ground });
Object.assign(layer('objects'), { objects });
Object.assign(layer('places'), { objects: places });
Object.assign(layer('paths'), { objects: layer('paths').objects.filter(dry) });
Object.assign(layer('collision'), { data: collision });
map.properties = [...map.properties.filter((p) => p.name.startsWith('spawn')), { name: 'spring', type: 'int', value: 1 }];
map.nextobjectid = 9003;

writeFileSync(join(maps, 'kallsjo-spring.json'), JSON.stringify(map) + '\n');
console.log(`wrote assets/maps/kallsjo-spring.json (${W}x${H}, ${objects.length} things)`);
