import { describe, expect, it } from 'vitest';
import { WAS_PLACES } from '../../content/data/kallsjo-was';
import { FIRST_KALLSJO } from './first-version';
import { footOf, hides, Place, WALK, wildHides } from './place';

const place = new Place();
const spawn = { x: place.map.spawn.x + 0.5, y: place.map.spawn.y + 0.5 };

/** Seconds to walk from her door to everywhere, on a grid of half squares. */
const STEP = 0.5;
const cols = place.w / STEP;
const time = (() => {
  const best = new Float64Array(cols * (place.h / STEP)).fill(Infinity);
  const start = Math.round(spawn.y / STEP) * cols + Math.round(spawn.x / STEP);
  best[start] = 0;
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const x = (i % cols) + dx;
      const y = Math.floor(i / cols) + dy;
      if (x < 0 || y < 0 || x >= cols) continue;
      const j = y * cols + x;
      const t = best[i]! + (Math.hypot(dx, dy) * STEP) / WALK;
      if (j >= best.length || t >= best[j]! - 1e-9 || !place.isFree(x * STEP, y * STEP)) continue;
      best[j] = t;
      queue.push(j);
    }
  }
  return best;
})();
/** The soonest she can stand within `reach` of a point. */
function reach(x: number, y: number, within = 1.6): number {
  let t = Infinity;
  for (let i = 0; i < time.length; i++) if (time[i]! < t && Math.hypot((i % cols) * STEP - x, Math.floor(i / cols) * STEP - y) <= within) t = time[i]!;
  return t;
}
const worth = [
  ...place.map.places.map((p) => ({ what: p.name, x: p.tile.x + 0.5, y: p.tile.y + 0.5 })),
  ...place.map.objects.filter((o) => o.npc || o.inspect || o.rest).map((o) => ({ what: o.name, ...footOf(o) })),
];

describe('Kallsjö', () => {
  it('has every person, place and thing of the old map, under the same ids', () => {
    expect(place.map.places.map((p) => p.id).sort()).toEqual(Object.keys(WAS_PLACES).sort());
    const things = FIRST_KALLSJO.things.filter((o) => !/^(mountain|birch|ice-marker)/.test(o.type));
    const now = new Map(place.map.objects.map((o) => [o.id, o]));
    for (const o of things) {
      const n = now.get(o.id);
      expect([n?.type, n?.npc, n?.inspect, n?.rest, n?.broken, n?.show], `${o.name} ${o.id}`).toEqual([o.type, o.npc, o.inspect, o.rest, o.broken, o.show]);
    }
    expect(now.size).toBe(place.map.objects.length);
  });

  it('has people where their words put them: Lilja out on the ice, Torvald fishing by open water', () => {
    const at = (npc: string) => place.map.objects.find((o) => o.npc === npc)!.footprint;
    const frame = (x: number, y: number) => place.map.ground[y * place.w + x]!;
    const [lilja, torvald] = [at('lilja'), at('torvald')];
    expect([4, 5, 10]).toContain(frame(lilja.x, lilja.y));
    const near = [-2, -1, 0, 1, 2].flatMap((dy) => [-2, -1, 0, 1, 2].map((dx) => frame(torvald.x + dx, torvald.y + dy)));
    expect(near).toContain(6);
  });

  it('can be walked to every person, place and thing worth finding, in 25 seconds or less', () => {
    const far = worth.map((p) => ({ ...p, t: reach(p.x, p.y) })).filter((p) => !(p.t <= 25));
    expect(far).toEqual([]);
  });

  it('hides nothing worth finding behind a tree or a house', () => {
    const hidden = worth.flatMap((p) => place.things.filter((o) => hides(o, p.x, p.y - 0.01) && footOf(o).y - p.y > 0.6).map((o) => `${p.what} behind ${o.type} ${o.id}`));
    expect(hidden).toEqual([]);
  });

  it('is ringed by forest that shows where the valley ends, and hides nothing worth finding', () => {
    const hidden = worth.filter((p) => place.forest.some((t) => wildHides(t, p.x, p.y))).map((p) => p.what);
    expect(hidden).toEqual([]);
    // Wherever the ground stops her at the edge, there is a tree to see.
    const bare: string[] = [];
    for (let y = 0; y < place.h; y++) for (let x = 0; x < place.w; x++) {
      if (place.ground[y * place.w + x] === 2 && !place.forest.some((t) => Math.hypot(t.x - x - 0.5, t.y - y - 0.5) < 1.5)) bare.push(`${x},${y}`);
    }
    expect(bare).toEqual([]);
    // And the only ways out are the two passes.
    const out = new Set<string>();
    for (let y = 0; y < place.h; y++) for (let x = 0; x < place.w; x++) {
      if ((x === 0 || y === 0 || x === place.w - 1 || y === place.h - 1) && place.ground[y * place.w + x] !== 2) out.add(y === 0 && Math.abs(x - 37) < 3 ? 'north' : y === place.h - 1 && Math.abs(x - 31) < 3 ? 'south' : `${x},${y}`);
    }
    expect([...out].sort()).toEqual(['north', 'south']);
  });

  it("keeps Maren's village an island: only the ice leads there", () => {
    const start = place.map.places.find((p) => p.id === 'island')!.tile;
    const seen = new Set([start.y * place.w + start.x]);
    for (const i of seen) for (const j of [i + 1, i - 1, i + place.w, i - place.w]) if (place.ground[j] === 1) seen.add(j);
    expect(seen.size).toBeGreaterThan(40);
    expect(seen.size).toBeLessThan(140);
  });

  it('leaves no pocket to get stuck in: from anywhere she can stand, she can get home', () => {
    const lost: string[] = [];
    for (let i = 0; i < time.length; i++) {
      const x = (i % cols) * STEP;
      const y = Math.floor(i / cols) * STEP;
      if (time[i] === Infinity && place.isFree(x, y)) lost.push(`${x},${y}`);
    }
    expect(lost).toEqual([]);
  });

  it('keeps her out of water, rock and walls however she runs about', () => {
    let seed = 5;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const b = { ...spawn, vx: 0, vy: 0 };
    let a = 0;
    for (let i = 0; i < 40000; i++) {
      if (i % 45 === 0) a = random() * Math.PI * 2;
      if (i % 4000 === 0) {
        const p = worth[Math.floor(random() * worth.length)]!;
        if (place.isFree(p.x, p.y)) Object.assign(b, { x: p.x, y: p.y });
      }
      place.move(b, Math.cos(a), Math.sin(a), 1 / 30);
      if (place.isWater(b.x, b.y) || place.map.ground[Math.floor(b.y) * place.w + Math.floor(b.x)] === 12) throw new Error(`stands wrong at ${b.x},${b.y}`);
    }
  });

  it('lets her slip past a tree she walks straight into', () => {
    const tree = place.things.find((o) => o.type === 'tree-birch' && [-2, -1, 0, 1, 2].every((d) => place.isFree(footOf(o).x + 0.6, footOf(o).y + d)))!;
    const foot = footOf(tree);
    const b = { x: foot.x + 0.05, y: foot.y + 2, vx: 0, vy: 0 };
    for (let i = 0; i < 90; i++) place.move(b, 0, -1, 1 / 60);
    expect(b.y).toBeLessThan(foot.y - 0.5);
  });
});
