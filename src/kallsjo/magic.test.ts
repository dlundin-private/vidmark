import { describe, expect, it } from 'vitest';
import { INTRO } from '../../content/data/cinematics';
import * as A from '../state/actions';
import { plainSpell, type Spell } from '../systems/craft';
import type { Foe } from './foes';
import { DT, game } from './play';

const surface = (action: Spell['action']): Spell => plainSpell(action, 'object');
type Game = ReturnType<typeof game>;

/** Signe standing somewhere, with this much Power. */
function at(x: number, y: number, power = 6): Game {
  const g = game((store) => store.update((s) => {
    s.power = 2;
    s.reserve = power - 2;
  }));
  Object.assign(g.life.signe, { x, y });
  g.wait(0.1);
  return g;
}
const power = (g: Game) => A.availablePower(g.store.state);

describe('Craft, aimed by hand', () => {
  it('makes the cracked ice hold, one spell for the whole way over', () => {
    const g = at(37.5, 43);
    expect(g.life.cast(surface('strengthen'), 37.5, 39.5)).toBe('done');
    expect(power(g)).toBe(5);
    for (let i = 0; i < 90 && g.life.signe.y > 37; i++) g.life.update(DT, 0, -1);
    expect(g.life.signe.y).toBeLessThan(37.5);
    expect(g.store.state.wounds).toBe(0);
    expect(g.store.state.flags.strengthened_cracked_ice).toBe(true);
    expect(g.store.state.flags.crossed_cracked_ice).toBe(true);
    expect(g.life.foes?.all.length).toBe(3);
  });

  it('costs nothing when nothing would come of it, and says why', () => {
    const g = at(37.5, 45);
    for (const [spell, x, y] of [['mend', 37.5, 47], ['push', 30, 45]] as const) {
      const told = g.told.length;
      expect(g.life.cast(surface(spell), x, y), spell).toBe('nothing');
      expect(g.told.length, spell).toBe(told + 1);
    }
    expect(power(g)).toBe(6);
    expect(at(31.5, 80).life.cast(surface('strengthen'), 31.5, 82)).toBe('nothing'); // snow
  });

  it('says so when she has too little Power, and changes nothing', () => {
    const g = at(37.5, 45, 2);
    g.store.update((s) => { s.power = 0; });
    const before = JSON.stringify(g.store.state.world);
    expect(g.life.cast(surface('weaken'), 37.5, 48)).toBe('short');
    expect(JSON.stringify(g.store.state.world)).toBe(before);
  });

  it('opens the ice, never under her own feet, and mends it again', () => {
    const g = at(33.5, 50);
    expect(g.life.cast(surface('weaken'), 33.5, 52)).toBe('done');
    expect(g.place.isWater(33.5, 52.5)).toBe(true);
    expect(g.life.cast(surface('weaken'), 33.5, 50)).toBe('nothing');
    expect(g.life.cast(surface('mend'), 33.5, 52)).toBe('done');
    expect(g.place.isWater(33.5, 52.5)).toBe(false);
    expect(power(g)).toBe(4);
  });

  it("mends Ebbe's nets, which ends his quest", () => {
    const g = at(14.5, 73.6);
    expect(g.life.cast(surface('mend'), 13, 71.5)).toBe('done');
    expect(g.life.cast(surface('mend'), 18, 72.5)).toBe('done');
    expect(g.outcome('nets')).toBe('mended');
  });

  it('sends a crate sliding away from her, further on ice than on land, and it stays there', () => {
    const g = at(38.5, 35);
    expect(g.life.cast(surface('push'), 38.5, 32.5)).toBe('done');
    g.wait(2);
    const crate = () => g.place.things.find((o) => o.id === 8136)!.footprint;
    expect(crate().y).toBeLessThanOrEqual(28);
    expect(g.place.drift.size).toBe(0);
    const y = crate().y;
    g.reload();
    expect(crate().y).toBe(y);
    const land = at(26.5, 76);
    land.life.cast(surface('push'), 26.5, 74.5);
    expect(land.place.things.find((o) => o.id === 11)!.footprint.y).toBeGreaterThanOrEqual(71);
  });
});

/** The pack is out, and she stands on the road north of the cracks. */
function hunted(have = 6): Game {
  const g = game((store) => store.update((s) => {
    s.reserve = have - 2;
    A.setFlag(s, 'heard_ice_road', true);
    A.setFlag(s, 'wolves_hunting', true);
    A.setFlag(s, 'crossed_cracked_ice', true);
  }));
  Object.assign(g.life.signe, { x: 37.5, y: 35 });
  g.life.update(DT, 0, 0);
  return g;
}
const place = (f: Foe, x: number, y: number, state: Foe['state'] = 'prowl', t = 9) => Object.assign(f, { x, y, vx: 0, vy: 0, state, t });

describe('the wolves on the ice road', () => {
  it('come at her: they circle, crouch and leap, and someone who stands still is bitten', () => {
    const g = hunted();
    const seen = new Set<string>();
    for (let t = 0; t < 60 && !g.told.includes('died'); t += DT) {
      g.life.update(DT, 0, 0);
      g.life.foes?.all.forEach((f) => seen.add(f.state));
    }
    expect([...seen]).toEqual(expect.arrayContaining(['prowl', 'tell', 'lunge', 'rest']));
    expect(g.told, `${g.store.state.wounds} ${g.told.join('|')}`).toContain('died');
  });

  it('go through ice she opens under them; with two of three gone the last one runs, and the road is open', () => {
    const g = hunted();
    const [a, b, c] = g.life.foes!.all as [Foe, Foe, Foe];
    for (const f of [a, b]) {
      place(f, 37.5, 31.5, 'stunned');
      place(c, 30, 30, 'stunned');
      expect(g.life.cast(surface('weaken'), 37.5, 31.5)).toBe('done');
      g.wait(0.1);
      expect(f.state).toBe('drown');
      g.life.cast(surface('mend'), 37.5, 31.5);
    }
    expect(g.store.state.flags.wolves_gone).toBe(true);
    expect(g.store.state.flags.wolves_hunting).toBe(false);
    expect(c.state).toBe('flee');
    expect(g.outcome('ice-road')).toBe('strengthened');
    expect(String(g.store.state.flags.wolf_tracks)).toMatch(/^\d+,\d+$/);
  });

  it('are thrown by a crate pushed into them, and run from the second', () => {
    const g = hunted();
    const [a, b, c] = g.life.foes!.all as [Foe, Foe, Foe];
    place(b, 28, 30, 'stunned', 99);
    place(c, 46, 30, 'stunned', 99);
    place(a, 38.5, 29.5, 'stunned', 99);
    Object.assign(g.life.signe, { x: 38.5, y: 35 });
    g.life.cast(surface('push'), 38.5, 32.5);
    g.wait(0.6);
    expect(a.hurt).toBe(1);
    expect(a.state).toBe('stunned');
    g.life.foes!.strike(a, 0, -1);
    expect(a.state).toBe('flee');
  });

  it('leap where she was going to be, onto thin ice if that is where it leads', () => {
    const g = hunted();
    const [a, b, c] = g.life.foes!.all as [Foe, Foe, Foe];
    place(b, 28, 30, 'stunned', 99);
    place(c, 46, 30, 'stunned', 99);
    Object.assign(g.life.signe, { x: 33.5, y: 42.5 });
    place(a, 33.5, 36.8, 'tell', 0.1);
    Object.assign(a, { aimX: 33.5, aimY: 42.5 });
    g.wait(0.6);
    expect(a.down).toBe(true);
  });

  it('can have everything taken from them when they cannot get away: +2 Power once, and an Echo', () => {
    const g = hunted(2);
    const a = g.life.foes!.all[0]!;
    place(a, 37.5, 34, 'prowl');
    expect(g.life.subject()?.kind).not.toBe('take');
    place(a, 37.5, 34, 'stunned');
    expect(g.life.subject()).toMatchObject({ kind: 'take', foe: a });
    g.life.takeFrom(a);
    expect(a.state).toBe('blank');
    expect(power(g)).toBe(4);
    expect(A.wolfEchoes(g.store.state)).toBe(1);
    expect(g.life.subject()?.kind).not.toBe('take');
  });

  it('can be frozen fast while they struggle in the water', () => {
    const g = hunted();
    const a = g.life.foes!.all[0]!;
    place(a, 37.5, 31.5, 'stunned');
    g.life.cast(surface('weaken'), 37.5, 31.5);
    g.wait(0.2);
    g.life.cast(surface('strengthen'), a.x, a.y);
    expect(a.state).toBe('frozen');
    Object.assign(g.life.signe, { x: a.x, y: a.y + 1.4 });
    expect(g.life.subject()?.kind).toBe('take');
  });

  it('are fewer after a reload if some were already out of it', () => {
    const g = hunted();
    expect(g.life.foes!.all.length).toBe(3);
    g.life.foes!.empty(g.life.foes!.all[0]!);
    g.store.update((s) => A.setFlag(s, 'wolves_down', 1));
    g.life.save();
    g.reload();
    expect(g.life.foes!.all.length).toBe(2);
    expect(g.life.foes!.downCount).toBe(1);
  });

  it("never come to someone who takes the hermit's way", () => {
    const g = at(48.5, 43);
    g.store.update((s) => A.setFlag(s, 'knows_safe_route', true));
    expect(g.walkTo(48.5, 34)).toBe(true);
    expect(g.life.foes).toBe(null);
  });

  /** How a careful player with little Power does: keeps away from the leap, and drops the ice under what circles. */
  function fight(seed: number, start: number): { won: boolean; wounds: number } {
    const g = hunted(start);
    for (let i = 0; i < seed; i++) g.life.update(DT, 0, 0);
    const s = g.life.signe;
    for (let t = 0; t < 120; t += DT) {
      if (g.store.state.flags.wolves_gone) return { won: true, wounds: g.store.state.wounds };
      if (g.told.includes('died')) return { won: false, wounds: 3 };
      const foes = g.life.foes!.all.filter((f) => !f.down);
      const leaps = foes.find((f) => f.state === 'tell' || f.state === 'lunge');
      const still = foes.find((f) => (f.state === 'rest' || f.state === 'stunned' || f.state === 'tell') && Math.hypot(f.x - s.x, f.y - s.y) > 1.9 && Math.hypot(f.x - s.x, f.y - s.y) < 5.5);
      if (still && power(g) > 0) g.life.cast(surface('weaken'), still.x, still.y);
      // Sideways out of the leap, back toward the middle of the road when there is none.
      if (leaps) {
        const a = Math.atan2(s.y - leaps.y, s.x - leaps.x) + Math.PI / 2;
        g.life.update(DT, Math.cos(a), Math.sin(a));
      } else g.life.update(DT, 37.5 - s.x, 33 - s.y);
    }
    return { won: false, wounds: g.store.state.wounds };
  }

  it('can be driven off by someone careful, even with very little Power', () => {
    const runs = [0, 3, 7, 12, 18, 25].map((seed) => fight(seed, 2));
    expect(runs.filter((r) => r.won).length, JSON.stringify(runs)).toBeGreaterThanOrEqual(4);
  });
});

describe('the films', () => {
  it('open a new game once, and not a carried one', () => {
    const g = at(37.5, 45);
    g.life.open();
    expect(g.films.length).toBe(INTRO.length);
    g.reload();
    g.life.open();
    expect(g.films.length).toBe(INTRO.length);
  });

  it('end chapter 1 on the first rest after the road is open: Lilja and the Reeve are gone, and it is remembered', () => {
    const g = game((store) => store.update((s) => {
      A.setFlag(s, 'intro_seen', true);
      A.setFlag(s, 'ice_road_open', true);
    }));
    expect(g.life.people.length).toBeGreaterThan(5);
    g.life.rest();
    expect(g.films.at(-1)?.title).toBe('Chapter 2: Järnfors');
    expect(g.told).toContain('Chapter over');
    g.reload();
    expect(g.store.state.chapter).toBe(2);
    expect(A.hasKeepsake(g.store.state, 'whyYouLeft')).toBe(true);
    const here = (g.place.people as unknown as { id: string }[]).map((p) => p.id);
    expect(here).toContain('torvald');
    expect(here).not.toContain('lilja');
    expect(here).not.toContain('olle');
  });
});
