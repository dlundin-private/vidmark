import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import { Foes } from '../kallsjo/foes';
import { makePlaces } from '../kallsjo/place';
import * as A from '../state/actions';
import { createNewGame } from '../state/GameState';
import { castThought, frightenedFlag, planThought, readFlag, type ThoughtTarget } from './thought';

const t = DEFAULT_TUNING;
const mind = () => {
  const s = createNewGame(t.basePower);
  s.domains.push('thought');
  s.power = 6;
  return s;
};
const nils: ThoughtTarget = { kind: 'person', id: 'nils' };

describe('Thought', () => {
  it('needs Thought, and somebody else', () => {
    expect(planThought(createNewGame(2), t, 'read', nils)).toMatchObject({ ok: false });
    expect(planThought(mind(), t, 'read', { kind: 'self' })).toMatchObject({ ok: false });
    expect(planThought(mind(), t, 'read', nils)).toMatchObject({ ok: true, cost: 1 });
  });

  it('never works on a Hollow', () => {
    const s = mind();
    A.recordHollowing(s, 'nils', t);
    for (const a of ['send', 'frighten', 'read', 'remind'] as const) {
      expect(planThought(s, t, a, nils)).toMatchObject({ ok: false });
      expect(planThought(s, t, a, { kind: 'person', id: 'halvar' })).toMatchObject({ ok: false });
    }
  });

  it('reads and frightens someone once; the fright wears off when she rests, the knowing does not', () => {
    const s = mind();
    for (const a of ['read', 'frighten'] as const) {
      const p = planThought(s, t, a, nils);
      if (!p.ok) throw new Error(p.reason);
      castThought(s, p);
      expect(planThought(s, t, a, nils)).toMatchObject({ ok: false });
    }
    expect(s.power).toBe(6 - t.thoughtReadCost - t.thoughtFrightenCost);
    A.restAtHome(s, t);
    expect(s.flags[frightenedFlag('nils')]).toBeUndefined();
    expect(s.flags[readFlag('nils')]).toBe(true);
  });

  it('reminds only those who have lost something, and turns them round if they walk', () => {
    const s = mind();
    expect(planThought(s, t, 'remind', { kind: 'person', id: 'ragna' })).toMatchObject({ ok: false });
    s.flags.walk_ragna = 12;
    expect(planThought(s, t, 'remind', { kind: 'walker', id: 'ragna' })).toMatchObject({ ok: false });
    A.recordOffering(s, 'ragna', t);
    const p = planThought(s, t, 'remind', { kind: 'walker', id: 'ragna' });
    if (!p.ok) throw new Error(p.reason);
    castThought(s, p);
    expect(s.flags.walk_ragna).toBe('home');
    expect(planThought(s, t, 'remind', { kind: 'walker', id: 'neighbour1' })).toMatchObject({ ok: false });
    expect(planThought(s, t, 'frighten', { kind: 'walker', id: 'nils' })).toMatchObject({ ok: false });
  });
});

describe('Thought in a fight', () => {
  const fight = () => {
    const place = makePlaces().runhem!;
    let bites = 0;
    const quiet = () => undefined;
    const signe = { x: 36, y: 50, vx: 0, vy: 0 };
    let seed = 5;
    const foes = new Foes('wolf', [{ x: 36, y: 47 }], place, { bite: () => void bites++, thud: quiet, through: quiet, fled: quiet, breaks: () => false, over: quiet }, () => t, () => (seed = (seed * 16807) % 2147483647) / 2147483647, 3);
    const until = (state: string, max = 20) => {
      for (let s = 0; s < max; s += 1 / 30) {
        foes.update(1 / 30, signe, false);
        if (foes.all[0]!.state === state) return s;
      }
      return Infinity;
    };
    return { foes, signe, until, wolf: foes.all[0]!, bites: () => bites };
  };

  it('Send makes one leap for where she is not, once', () => {
    const g = fight();
    g.foes.fool(g.wolf, g.signe);
    g.until('lunge');
    const away = (g.wolf.x - g.signe.x) * g.wolf.vx + (g.wolf.y - g.signe.y) * g.wolf.vy;
    expect(away).toBeGreaterThan(0);
    g.until('prowl');
    expect(g.bites()).toBe(0);
    g.until('lunge');
    expect((g.wolf.x - g.signe.x) * g.wolf.vx + (g.wolf.y - g.signe.y) * g.wolf.vy).toBeLessThan(0);
  });

  it('Frighten keeps those close to her off for its seconds', () => {
    const g = fight();
    g.until('tell');
    g.foes.frighten(g.signe, t.frightenReach, t.frightenSeconds);
    expect(g.wolf.state).toBe('prowl');
    expect(g.until('tell')).toBeGreaterThan(t.frightenSeconds - 0.1);
  });

  it('Read shows where the next one will leap, for a while', () => {
    const g = fight();
    expect(g.foes.foresee(g.signe)).toEqual([]);
    g.foes.read(t.readSeconds);
    expect(g.foes.foresee(g.signe)).toMatchObject([{ x: 36, y: 50 }]);
    g.foes.fool(g.wolf, g.signe);
    expect(g.foes.foresee(g.signe)[0]!.y).toBeLessThan(47.1);
    for (let s = 0; s < t.readSeconds + 0.1; s += 1 / 30) g.foes.update(1 / 30, g.signe, true);
    expect(g.foes.foresee(g.signe)).toEqual([]);
  });
});
