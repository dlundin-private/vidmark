import { describe, expect, it } from 'vitest';
import kronvall from '../../assets/maps/kronvall-near.json';
import { PLACES } from '../../content/data/places';
import { FLAG_QUARTERS, lampsOut, quarterAt, QUARTERS, quartersDark } from '../systems/quarters';
import type { TiledJson } from '../systems/tiledMap';
import { firesOf, lightOf } from './light';
import { footOf, hides, Place, WALK, wildHides } from './place';
import { game } from './play';

// Kronvall: the map, and its lamps (docs/chapter-5-kronvall.md, step 1).

const place = new Place(kronvall as unknown as TiledJson);
const n = place.map.numbers;
const STEP = 0.5;
const cols = place.w / STEP;
/** Seconds to walk from the road to everywhere, on a grid of half squares. */
const time = (() => {
  const best = new Float64Array(cols * (place.h / STEP)).fill(Infinity);
  const start = Math.round((place.map.spawn.y + 0.5) / STEP) * cols + Math.round((place.map.spawn.x + 0.5) / STEP);
  best[start] = 0;
  const queue = [start];
  for (const i of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    const x = (i % cols) + dx;
    const y = Math.floor(i / cols) + dy;
    if (x < 0 || y < 0 || x >= cols) continue;
    const j = y * cols + x;
    const t = best[i]! + (Math.hypot(dx, dy) * STEP) / WALK;
    if (j >= best.length || t >= best[j]! - 1e-9 || !place.isFree(x * STEP, y * STEP)) continue;
    best[j] = t;
    queue.push(j);
  }
  return best;
})();
function reach(x: number, y: number, within = 1.6): number {
  let t = Infinity;
  for (let i = 0; i < time.length; i++) if (time[i]! < t && Math.hypot((i % cols) * STEP - x, Math.floor(i / cols) * STEP - y) <= within) t = time[i]!;
  return t;
}
const LAMPS = new Set(['street-lamp', 'gate-pier', 'soup-kettle', 'bread-rack', 'ledger-stack', 'snow-child', 'long-bench', 'brooms', 'well']);
const worth = [
  ...place.map.places.map((p) => ({ what: p.name, x: p.tile.x + 0.5, y: p.tile.y + 0.5 })),
  ...place.map.objects.filter((o) => o.rest || o.inspect || LAMPS.has(o.type)).map((o) => ({ what: `${o.type} ${o.id}`, ...footOf(o) })),
];

/** In the city, at the end of chapter 4. */
const inCity = () => {
  const g = game((store) => {
    store.newGame();
    store.update((s) => {
      s.map = 'graslatten';
      s.chapter = 5;
      s.flags.intro_seen = true;
    });
  });
  g.life.travel('kronvall');
  return g;
};

describe('the city of Kronvall', () => {
  it('gives no two things the same id, and has a note for every place', () => {
    expect(new Set(place.map.objects.map((o) => o.id)).size).toBe(place.map.objects.length);
    for (const p of place.map.places) expect(PLACES[p.id as keyof typeof PLACES]?.found, p.id).toBeTruthy();
  });

  it('keeps the ids that saves know', () => {
    const at = (id: number) => place.map.objects.find((o) => o.id === id)?.type;
    expect([1, 2, 3, 4, 5, 6, 600, 640, 641, 642].map(at)).toEqual(['winter-hall', 'guest-house', 'soup-kettle', 'children-house', 'gate-pier', 'gate-pier', 'long-bench', 'sled', 'well', 'crate']);
  });

  it('can be walked to everything in it in 30 seconds or less', () => {
    expect(worth.map((p) => ({ ...p, t: reach(p.x, p.y) })).filter((p) => !(p.t <= 30))).toEqual([]);
  });

  it('hides nothing worth finding, and leaves no pocket to get stuck in', () => {
    expect(worth.flatMap((p) => place.things.filter((o) => hides(o, p.x, p.y - 0.01) && footOf(o).y - p.y > 0.6).map((o) => `${p.what} behind ${o.type} ${o.id}`))).toEqual([]);
    expect(worth.filter((p) => place.forest.some((t) => wildHides(t, p.x, p.y))).map((p) => p.what)).toEqual([]);
    const lost: string[] = [];
    for (let i = 0; i < time.length; i++) if (time[i] === Infinity && place.isFree((i % cols) * STEP, Math.floor(i / cols) * STEP)) lost.push(`${(i % cols) * STEP},${Math.floor(i / cols) * STEP}`);
    expect(lost).toEqual([]);
  });

  it('can only be left by the road south', () => {
    for (let y = 0; y < place.h; y++) for (let x = 0; x < place.w; x++) {
      if ((x === 0 || y === 0 || x === place.w - 1 || y === place.h - 1) && place.ground[y * place.w + x] !== 2) expect(y === place.h - 1 && Math.abs(x - 28) < 4, `${x},${y}`).toBe(true);
    }
  });

  it('has every house and every lamp in one of the four quarters, and the hall in none', () => {
    for (const o of place.map.objects) {
      const q = quarterAt(n, { x: footOf(o).x, y: footOf(o).y - 0.2 });
      if (o.type.endsWith('-house')) expect(q, `${o.type} ${o.id}`).not.toBeNull();
      if (o.type === 'winter-hall') expect(q).toBeNull();
    }
    const kinds = (type: string) => new Set(place.map.objects.filter((o) => o.type === type).map((o) => quarterAt(n, { x: footOf(o).x, y: footOf(o).y - 0.2 })));
    expect([kinds('guest-house'), kinds('bake-house'), kinds('ledger-house'), kinds('children-house')]).toEqual([new Set(['lower']), new Set(['bread']), new Set(['ledger']), new Set(['children'])]);
  });
});

describe('its lamps', () => {
  it('go out quarter by quarter, the third as she starts up the last steps, and stay out after a reload', () => {
    const g = inCity();
    expect(quartersDark(g.store.state)).toBe(0);
    const unlit = () => firesOf(place.map).filter((f) => lampsOut(g.store.state, n, { x: f.x, y: f.y - 0.5 })).length;
    const counts = [unlit()];
    for (let i = 0; i < 2; i++) {
      g.life.rest();
      counts.push(unlit());
    }
    expect(g.walkTo(28.5, 26, 0.5)).toBe(true);
    counts.push(unlit());
    expect(quartersDark(g.store.state)).toBe(3);
    expect(counts[0]).toBe(0);
    expect(counts[1]).toBeGreaterThan(0);
    expect(counts[2]).toBeGreaterThan(counts[1]!);
    expect(counts[3]).toBeGreaterThan(counts[2]!);
    g.reload();
    expect(quartersDark(g.store.state)).toBe(3);
  });

  it('go out in the order that is decided, and it is darker to stand there', () => {
    const g = inCity();
    const at = { lower: [28, 64], bread: [12, 44], ledger: [44, 44], children: [13, 25] } as const;
    QUARTERS.forEach((_, i) => {
      g.store.update((s) => (s.flags[FLAG_QUARTERS] = i + 1));
      expect(QUARTERS.filter((o) => lampsOut(g.store.state, n, { x: at[o][0], y: at[o][1] }))).toEqual(QUARTERS.slice(0, i + 1));
    });
    expect(lightOf(g.store.state, true).sight).toBeLessThan(lightOf(g.store.state).sight);
  });

  it('are nothing to do with anywhere else: a rest on the plain puts none out', () => {
    const g = inCity();
    g.life.travel('graslatten');
    g.store.update((s) => (s.flags.gras_day = 5));
    g.life.rest();
    g.life.travel('kronvall');
    expect(quartersDark(g.store.state)).toBe(0);
  });
});

describe('the road there and back', () => {
  it('goes north from the plain once chapter 4 is over, and south again, and she can walk all the way up', () => {
    const g = game((store) => {
      store.newGame();
      store.update((s) => {
        s.map = 'graslatten';
        s.chapter = 5;
        s.flags.intro_seen = true;
      });
    });
    const push = (my: number, map: string) => {
      for (let i = 0; i < 90 && g.store.state.map !== map; i++) g.life.update(1 / 30, 0, my);
      expect(g.store.state.map).toBe(map);
    };
    g.answers.push('Go on');
    expect(g.walkTo(40.5, 1.6, 0.6)).toBe(true);
    push(-1, 'kronvall');
    expect(g.walkTo(28.5, 10.5, 0.8)).toBe(true);
    expect(g.walkTo(24, 61.9, 0.8)).toBe(true);
    g.wait(0.5);
    expect(g.life.subject()).toMatchObject({ kind: 'rest' });
    expect(g.walkTo(28.5, 82, 0.6)).toBe(true);
    g.answers.push('Go back');
    push(1, 'graslatten');
  });
});
