import { describe, expect, it } from 'vitest';
import { playNight } from './bot';
import { GIVES, HOME_Y, ICE, Night, OPEN, SOLID, THIN, TUNE, W, rng } from './sim';

const DT = 1 / 60;
const still = { mx: 0, my: 0 };

/** A night with nothing on the lake but Signe, on solid ice, far from any fire. */
function flat(): Night {
  const n = new Night(1);
  n.ground.fill(ICE);
  n.ice.fill(SOLID);
  n.things.length = 0;
  n.wolves.length = 0;
  Object.assign(n.signe, { x: 20, y: 66, vx: 0, vy: 0 });
  return n;
}
function run(n: Night, seconds: number, input = still): void {
  for (let t = 0; t < seconds && !n.over; t += DT) n.step(DT, input);
}
function paint(n: Night, x: number, y: number, r: number, ice: number): void {
  for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) n.ice[j * W + i] = ice;
}
const crate = (x: number, y: number) => ({ id: 900, kind: 'crate' as const, x, y, vx: 0, vy: 0, broken: false, fire: 0, fish: 0 });

describe('the whole night', () => {
  it('can be won, and lost, by a careful bot', () => {
    const nights = [1, 2, 3, 4, 5, 6].map((s) => playNight(s, { dodges: true, patience: 300 }));
    const won = nights.filter((r) => r.won).length;
    expect(won).toBeGreaterThan(0);
    expect(won).toBeLessThan(6);
  }, 30_000);

  it('cannot be won without magic', () => {
    for (const s of [1, 2, 3, 4]) expect(playNight(s, { dodges: true, casts: false, patience: 300 }).won).toBe(false);
  }, 30_000);

  it('is the same night again for the same seed', () => {
    const o = { dodges: true, patience: 120 };
    expect(playNight(7, o)).toEqual(playNight(7, o));
  }, 30_000);

  it('is won when both of them are home', () => {
    const n = flat();
    Object.assign(n.signe, { x: 20, y: HOME_Y + 2 });
    Object.assign(n.lilja, { x: 21, y: HOME_Y + 1, found: true });
    run(n, 0.2);
    expect(n.over).toEqual({ won: true, cause: null });
  });
});

describe('ice', () => {
  it('bears someone who keeps running, once', () => {
    const n = flat();
    paint(n, 20, 62, 1, THIN);
    run(n, 2, { mx: 0, my: -1 });
    expect(n.signe.y).toBeLessThan(60);
    expect(Math.max(...n.stress)).toBeGreaterThan(0.2);
  });

  it('gives way under someone who stops', () => {
    const n = flat();
    paint(n, 20, 66, 1, THIN);
    run(n, TUNE.thinBears + 0.2);
    expect(n.inWater).toBe(true);
  });

  it('is strained when Lilja is found, but not so far that one step breaks it', () => {
    const n = new Night(3);
    Object.assign(n.signe, { x: n.lilja.x, y: n.lilja.y + 1 });
    run(n, 0.2);
    expect(n.lilja.found).toBe(true);
    expect(TUNE.strainMax).toBeLessThan(GIVES);
    // Time to run across one patch of it.
    expect((1 - TUNE.strainMax) * TUNE.thinBears).toBeGreaterThan(1 / TUNE.walk);
  });

  it('freezing in the water is its own ending', () => {
    const n = flat();
    paint(n, 20, 66, 3, OPEN);
    run(n, 7);
    expect(n.over).toEqual({ won: false, cause: 'icewater' });
  });

  it('has its edge where the picture has it: rounded, not in squares', () => {
    const n = flat();
    n.ice[60 * W + 20] = OPEN;
    expect(n.isOpen(20.5, 60.5)).toBe(true);
    expect(n.isOpen(20.95, 60.5)).toBe(true);
    // The corner of the square is drawn as ice.
    expect(n.isOpen(20.95, 60.95)).toBe(false);
    expect(n.isOpen(21.05, 60.5)).toBe(false);
  });

  it('closes over water when strengthened twice', () => {
    const n = flat();
    paint(n, 20, 62, 1, OPEN);
    n.cast('strengthen', 20.5, 62.5);
    expect(n.ice[62 * W + 20]).toBe(THIN);
    n.cast('strengthen', 20.5, 62.5);
    expect(n.ice[62 * W + 20]).toBe(SOLID);
  });
});

describe('Lilja', () => {
  /** Water between them, with a way round at one end if there is `gap`. */
  function apart(gap: boolean): Night {
    const n = flat();
    for (let x = 0; x < W; x++) if (!(gap && x === 27)) for (const y of [62, 63, 64]) n.ice[y * W + x] = OPEN;
    Object.assign(n.lilja, { x: 20.5, y: 60.5, found: true });
    return n;
  }

  it('walks round the water to her sister, whatever way Signe came', () => {
    const n = apart(true);
    run(n, 7);
    expect(Math.hypot(n.lilja.x - n.signe.x, n.lilja.y - n.signe.y)).toBeLessThan(2);
  });

  it('gets to her sister past rocks, crates and corners on real lakes', () => {
    const lost: string[] = [];
    let tried = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const roll = rng(seed * 77);
      for (let go = 0; go < 12; go++) {
        const n = new Night(seed);
        // After the ice has gone, and then left as it is.
        for (let i = 0; i < n.ice.length; i++) if (n.ice[i] === THIN) n.ice[i] = roll() < 0.35 ? OPEN : SOLID;
        const dry = (x: number, y: number) => x > 0 && y > 0 && x < W && y < HOME_Y - 2 && !n.isOpen(x, y) && !n.isRock(x, y);
        const free = (x: number, y: number) => dry(x, y) && n.things.every((t) => Math.hypot(t.x - x, t.y - y) > 0.8);
        const from = { x: Math.floor(roll() * W) + 0.5, y: Math.floor(10 + roll() * (HOME_Y - 14)) + 0.5 };
        if (!free(from.x, from.y)) continue;
        // Everywhere she could walk to from there, nearest first.
        const seen = new Set([n.at(from.x, from.y)]);
        const queue = [from];
        for (let q = 0; q < queue.length && q < 260; q++) {
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const p = { x: queue[q]!.x + dx, y: queue[q]!.y + dy };
            if (seen.has(n.at(p.x, p.y)) || !free(p.x, p.y)) continue;
            seen.add(n.at(p.x, p.y));
            queue.push(p);
          }
        }
        const to = queue[Math.floor(queue.length * (0.5 + roll() * 0.5))]!;
        if (!to || queue.length < 40) continue;
        tried++;
        Object.assign(n.lilja, { ...from, found: true });
        let there = false;
        for (let t = 0; t < 14 && !there; t += DT * 2) {
          Object.assign(n.signe, { ...to, vx: 0, vy: 0 });
          n.warmth = 100;
          n.wolves.length = 0;
          n.step(DT * 2, still);
          there = Math.hypot(n.lilja.x - to.x, n.lilja.y - to.y) < 2;
        }
        if (!there) lost.push(`${seed}: ${from.x},${from.y} to ${to.x},${to.y}, stopped at ${n.lilja.x.toFixed(1)},${n.lilja.y.toFixed(1)}`);
      }
    }
    expect(tried).toBeGreaterThan(60);
    expect(lost).toEqual([]);
  }, 30_000);

  it('waits at the edge when there is no way, and comes when there is one', () => {
    const n = apart(false);
    run(n, 3);
    expect(n.lilja.y).toBeLessThan(62);
    expect(n.lilja.stuck).toBeGreaterThan(0.8);
    paint(n, 20.5, 63.5, 1.6, THIN);
    run(n, 3);
    expect(n.lilja.y).toBeGreaterThan(64);
    expect(n.lilja.stuck).toBe(0);
  });
});

describe('a spell with nothing to work on', () => {
  it('costs nothing, and says so', () => {
    const n = flat();
    const before = n.power;
    for (const spell of ['strengthen', 'mend', 'push'] as const) {
      expect(n.cast(spell, 20, 63)).toBe(false);
      expect(n.events.at(-1)).toEqual({ k: 'wasted', spell, water: false });
    }
    expect(n.power).toBe(before);
  });

  it('Mend is not charged for water, even with cracks beside it', () => {
    const n = flat();
    paint(n, 20, 62, 3, THIN);
    n.stress.fill(0.5);
    paint(n, 20, 62, 1, OPEN);
    const before = n.power;
    expect(n.cast('mend', 20.5, 62.5)).toBe(false);
    expect(n.power).toBe(before);
    expect(n.cast('mend', 20.5, 65.5)).toBe(true);
    expect(n.power).toBe(before - 1);
  });

  it('Strengthen always makes ice of water it is aimed at', () => {
    const n = flat();
    paint(n, 20, 62, 1, OPEN);
    expect(n.cast('strengthen', 20.5, 62.5)).toBe(true);
    expect(n.isOpen(20.5, 62.5)).toBe(false);
    run(n, 3);
    expect(n.glow[62 * W + 20]).toBeGreaterThan(0.3);
  });
});

describe('what a Keepsake is for', () => {
  it('the swim: she stays up in the water; without it she drowns', () => {
    const knows = flat();
    paint(knows, 20, 66, 3, OPEN);
    run(knows, 2);
    expect(knows.over).toBeNull();
    const forgot = flat();
    paint(forgot, 20, 66, 3, OPEN);
    forgot.burn('swim');
    run(forgot, 2);
    expect(forgot.over).toEqual({ won: false, cause: 'water' });
  });

  it('the coat: the cold is far worse without it', () => {
    const withCoat = flat();
    const without = flat();
    without.burn('coat');
    run(withCoat, 10);
    run(without, 10);
    expect(100 - without.warmth).toBeGreaterThan((100 - withCoat.warmth) * 2);
  });

  it('gives its Power once', () => {
    const n = flat();
    const before = n.power;
    expect(n.burn('story')).toBe(true);
    expect(n.burn('story')).toBe(false);
    expect(n.power).toBe(before + TUNE.burn.story);
  });
});

describe('wolves', () => {
  it('are knocked down by a pushed crate, never by the push itself', () => {
    const n = flat();
    const w = n.addWolf(20, 60);
    n.cast('push', 20, 60);
    expect([w.x, w.y, w.vx, w.vy]).toEqual([20, 60, 0, 0]);
    n.things.push(crate(20, 64));
    n.cast('push', 20, 60);
    for (let t = 0; t < 1.5 && w.state !== 'stunned'; t += DT) {
      Object.assign(w, { x: 20, y: 60 });
      n.step(DT, still);
    }
    expect(w.state).toBe('stunned');
  });

  it('can be frozen in where they went through', () => {
    const n = flat();
    paint(n, 20, 62, 2, OPEN);
    const w = n.addWolf(20.5, 62.5);
    w.state = 'drown';
    w.t = 2;
    n.cast('strengthen', 20.5, 62.5);
    expect(w.state).toBe('frozen');
  });

  it('would rather have fish', () => {
    const n = flat();
    n.things.push(crate(23, 62));
    const w = n.addWolf(25, 60);
    n.cast('weaken', 23, 62);
    run(n, 4);
    expect(w.state).toBe('eat');
  });
});
