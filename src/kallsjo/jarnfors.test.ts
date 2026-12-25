import { describe, expect, it } from 'vitest';
import old from '../../assets/maps/jarnfors.json';
import type { NpcId } from '../../content/data/npcs';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { startChapterTwo } from '../systems/chapters';
import { plainSpell } from '../systems/craft';
import { parseTiledMap, type TiledJson } from '../systems/tiledMap';
import type { Foe } from './foes';
import { footOf, hides, makePlaces, WALK } from './place';
import { DT, game } from './play';

// Järnfors in the new look, played without a screen: the district, and chapter 2
// to its end with each way to save the city, or lose it.

const place = makePlaces().jarnfors!;
const was = parseTiledMap(old as unknown as TiledJson);

/** In Järnfors, by the south gate, with chapter 1 behind her. */
const there = (prepare: (s: GameState) => void = () => undefined) => game((store) => store.update((s) => {
  startChapterTwo(s);
  s.layout = 'both';
  prepare(s);
}));
const ringing = (rests = 3) => (s: GameState) => {
  s.flags.flood_bell = true;
  s.flags.dam_rests_left = rests;
  s.flags.masons_posted = true; // no thieves, unless the test is about them
};
type Game = ReturnType<typeof game>;
const cast = (g: Game, action: 'strengthen' | 'weaken' | 'push' | 'mend', id: number) => {
  const f = g.place.things.find((o) => o.id === id)!.footprint;
  return g.life.cast(plainSpell(action, 'object'), f.x + f.w / 2, f.y + f.h / 2);
};
const rich = (g: Game, n = 30) => g.store.update((s) => { s.reserve = n; });
const thing = (id: number) => place.map.objects.find((o) => o.id === id)!.footprint;

describe('the district of Järnfors', () => {
  it('has every person, place and thing of the old map, under the same ids', () => {
    expect(place.map.places.map((p) => p.id).sort()).toEqual(was.places.map((p) => p.id).sort());
    const now = new Map(place.map.objects.map((o) => [o.id, o]));
    for (const o of was.objects.filter((q) => !/^(mountain|birch)/.test(q.type))) {
      const n = now.get(o.id);
      expect([n?.type, n?.npc, n?.inspect, n?.rest, n?.broken, n?.show], `${o.name} ${o.id}`).toEqual([o.type, o.npc, o.inspect, o.rest, o.broken, o.show]);
    }
    expect(now.size).toBe(place.map.objects.length);
  });

  const STEP = 0.5;
  const cols = place.w / STEP;
  /** Seconds to walk from the south gate, on a grid of half squares. */
  const time = new Float64Array(cols * (place.h / STEP)).fill(Infinity);
  const start = Math.round((place.map.spawn.y + 0.5) / STEP) * cols + Math.round((place.map.spawn.x + 0.5) / STEP);
  time[start] = 0;
  const queue = [start];
  for (const i of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const x = (i % cols) + dx;
    const y = Math.floor(i / cols) + dy;
    const j = y * cols + x;
    if (x < 0 || y < 0 || x >= cols || j >= time.length || time[j] !== Infinity || !place.isFree(x * STEP, y * STEP)) continue;
    time[j] = time[i]! + STEP / WALK;
    queue.push(j);
  }
  const worth = [
    ...place.map.places.map((p) => ({ what: p.name, x: p.tile.x + 0.5, y: p.tile.y + 0.5 })),
    ...place.map.objects.filter((o) => o.npc || o.inspect || o.rest || o.type === 'cramp').map((o) => ({ what: `${o.name} ${o.id}`, ...footOf(o) })),
  ];

  it('can be walked to every person, place and thing worth finding, in 35 seconds or less', () => {
    const far = worth.filter((p) => {
      for (let i = 0; i < time.length; i++) if (time[i]! <= 35 && Math.hypot((i % cols) * STEP - p.x, Math.floor(i / cols) * STEP - p.y) <= 1.7) return false;
      return true;
    });
    expect(far).toEqual([]);
  });

  it('hides nothing worth finding, and leaves no pocket to get stuck in', () => {
    expect(worth.flatMap((p) => place.things.filter((o) => hides(o, p.x, p.y - 0.01) && footOf(o).y - p.y > 0.6).map((o) => `${p.what} behind ${o.type} ${o.id}`))).toEqual([]);
    const lost: string[] = [];
    for (let i = 0; i < time.length; i++) {
      const [x, y] = [(i % cols) * STEP, Math.floor(i / cols) * STEP];
      if (time[i] === Infinity && place.isFree(x, y)) lost.push(`${x},${y}`);
    }
    expect(lost).toEqual([]);
  });

  it('greets her with its film, once, and lets her talk to everyone who lives there', () => {
    const g = there();
    g.life.open();
    expect(g.films.map((b) => b.title)).toEqual(['Järnfors']);
    g.reload();
    g.life.open();
    expect(g.films.length).toBe(1);
    expect(g.life.people.length).toBe(7);
    for (const p of g.life.people) g.talk(p.id);
  });
});

describe("Järnfors' side quests", () => {
  it("Brita's bowl: the truth, from the crest to his table, and she has herself carried up there with him", () => {
    const g = there((s) => { s.reserve = 9; });
    g.talk('brita', ['Ask about Halvar', 'Leave']);
    g.look('place_dam_statue');
    g.look('place_apprentices_hall');
    const table = thing(350);
    g.walkTo(table.x + 0.5, table.y + 0.5, 1.6);
    expect(cast(g, 'mend', 350)).toBe('done');
    g.look('place_drawing_table');
    g.talk('brita', ['Tell her what you found', 'The truth', 'Leave']);
    expect(g.outcome('britas-bowl')).toBe('truth');
    g.walkTo(9, 40); // nobody walks off while she stands there waiting to talk
    g.wait(90);
    for (const id of ['brita', 'halvar'] as const) expect(g.life.people.find((p) => p.id === id)!.y, id).toBeLessThan(16);
  });

  it('The keeping: the tally-sticks teach Gudmund to read the dam, and lanterns hang at the gallery', () => {
    const g = there();
    g.talk('gudmund', ['Ask if the dam is safe', 'Leave']);
    g.look('place_gallery');
    g.look('place_tally_sticks');
    g.talk('gudmund', ['Tell him what the dam is saying', 'Leave']);
    expect(g.outcome('keeping')).toBe('tally');
    expect(g.place.things.filter((o) => o.type === 'lantern').length).toBe(2);
  });

  it('The Tithe-house: the cot mended, and Arn carried to where it is warm', () => {
    const g = there((s) => { s.reserve = 9; });
    g.talk('arn', ["Ask why he's out here", 'Leave']);
    const cot = thing(354);
    g.walkTo(cot.x + 0.5, cot.y + 0.5, 1.6);
    expect(cast(g, 'mend', 354)).toBe('done');
    g.talk('arn', ['Carry him to the Hollow-house']);
    expect(g.store.state.flags.arn_safe).toBe('carried');
    g.walkTo(55, 40);
    g.wait(60);
    const arn = g.life.people.find((p) => p.id === 'arn')!;
    expect(Math.hypot(arn.x - 10.5, arn.y - 30.5)).toBeLessThan(4);
  });
});

describe('the end of chapter 2', () => {
  const end = (g: Game, outcome: string) => {
    expect(g.store.state.flags.dam_outcome).toBe(outcome);
    expect(g.outcome('flood-bell')).toBe(outcome);
    expect(g.life.beforeRest).toContain('Whatever the dam is now');
    const films = g.films.length;
    g.rest();
    expect(g.store.state.chapter).toBe(3);
    expect(g.store.state.chapters.at(-1)).toMatchObject({ chapter: 2, dam: outcome });
    expect(g.films.length).toBeGreaterThan(films);
    expect(g.told.at(-1)).toBe('Chapter over');
    // And there is a way out of the city, whatever became of it.
    expect(g.walkTo(9.5, 86.5)).toBe(true);
  };

  it('asked for: Edda gives her Kin, and she knits the stone like bone', () => {
    const g = there((s) => {
      s.flags.helped_edda = true;
      s.flags['quest_tithe-house'] = 'carried';
      s.flags.keeping_restored = true;
      s.flags.masons_posted = true;
    });
    g.talk('edda', ['Ask what she holds', 'Take her memory']);
    expect(g.store.state.domains).toContain('kin');
    g.rest();
    expect(g.told).toContain('The flood-bell');
    rich(g);
    g.look('place_dam_crack', ['Knit the stone', 'what Edda gave you']);
    end(g, 'knit');
  });

  it("taken: Gudmund's keeping, the way Maren did it", () => {
    const g = there(ringing());
    g.talk('gudmund', ['Take everything', 'Take everything']);
    rich(g);
    g.look('place_dam_crack', ['what you took from Gudmund']);
    end(g, 'taken');
  });

  it('spent: everything she has, raw', () => {
    const g = there(ringing());
    rich(g);
    g.look('place_dam_crack', ['Hold it with everything']);
    end(g, 'held');
  });

  it("prepared: Halvar's cut opened, and the lower quarter under water", () => {
    const g = there(ringing());
    rich(g);
    const beside = (id: number, dy = 0) => {
      const f = thing(id);
      expect(g.walkTo(f.x + f.w / 2, f.y + f.h / 2 + dy, 1.4), `to ${id}`).toBe(true);
    };
    for (const id of [358, 359]) {
      beside(id);
      expect(cast(g, 'strengthen', id)).toBe('done');
    }
    for (const id of [357, 356]) {
      beside(id, 1.5);
      expect(cast(g, 'push', id)).toBe('done');
      g.wait(1);
    }
    g.walkTo(4, 20, 0.8);
    expect(cast(g, 'weaken', 3)).toBe('done');
    g.look('place_relief_cut', ['Open the cut']);
    // She isn't left standing in it.
    expect(g.place.isFree(g.life.signe.x, g.life.signe.y)).toBe(true);
    expect(g.place.isWater(4, 40)).toBe(true);
    expect(g.place.isWater(20.5, 72.5)).toBe(true);
    expect(g.place.isWater(20.5, 45)).toBe(false);
    g.wait(5);
    expect(g.life.people.find((p) => p.id === 'knut')!.y).toBeLessThan(60);
    end(g, 'relief');
  });

  it('lost: three nights, and the dam goes at dawn', () => {
    const g = there(ringing());
    for (let i = 0; i < 3; i++) g.rest();
    expect(g.told).toContain('The dam went at dawn');
    expect(g.place.isWater(32.5, 13.5)).toBe(true);
    expect(g.place.isWater(20.5, 72.5)).toBe(true);
    g.wait(2);
    for (const p of g.life.people) expect(g.place.isWater(p.x, p.y), p.id).toBe(false);
    g.reload();
    expect(g.place.isWater(20.5, 72.5)).toBe(true);
    end(g, 'broken');
  });

  it('is brought on by resting, if by nothing else', () => {
    const g = there();
    for (let i = 0; i < 3; i++) g.rest();
    expect(g.store.state.flags.flood_bell).toBe(true);
  });
});

describe('the cramp-thieves', () => {
  /** The bell rings, and the first night of it brings them. */
  function night(answer: string): Game {
    const g = there((s) => {
      ringing()(s);
      delete s.flags.masons_posted;
    });
    g.answers.push(answer);
    g.rest();
    return g;
  }
  const put = (f: Foe, x: number, y: number, state: Foe['state'], t = 9) => Object.assign(f, { x, y, vx: 0, vy: 0, state, t });
  const win = (g: Game) => {
    const [knut, a, b] = g.life.foes!.all as [Foe, Foe, Foe];
    put(knut, 50.5, 14.5, 'stunned', 99);
    rich(g);
    Object.assign(g.life.signe, { x: 39.5, y: 14.5 });
    put(b, 48.5, 14.5, 'stunned', 99);
    // A plank out from under one, and a crate into another, twice.
    put(a, 43.5, 14.5, 'stunned', 99);
    expect(g.life.cast(plainSpell('weaken', 'object'), 43.5, 14.5)).toBe('done');
    g.wait(0.2);
    expect(a.down).toBe(true);
    g.life.foes!.strike(b, 0, 1);
    g.life.foes!.strike(b, 0, 1);
    g.wait(0.2);
    return knut;
  };

  it('can be let: they take the iron, and a night with it', () => {
    const g = night('Let them');
    expect(g.store.state.flags.thieves).toBe('let');
    expect(g.store.state.flags.dam_rests_left).toBe(1);
    expect(g.store.state.npcs.knut.gone).toBe(true);
    expect(g.life.foes).toBeNull();
  });

  it('are fought on the crest as it happens, and swing at someone who stands still', () => {
    const g = night('Go up');
    expect(g.life.foes?.kind).toBe('thief');
    expect(g.life.signe.y).toBeLessThan(16);
    for (let t = 0; t < 60 && !g.told.includes('died'); t += DT) g.life.update(DT, 0, 0);
    expect(g.told).toContain('died');
    // She wakes at the inn, before it.
    g.store.returnToLastRest();
    expect(g.life.foes).toBeNull();
    expect(g.life.signe.y).toBeGreaterThan(30);
  });

  it('are still up there after a reload, and sleeping through it is letting them', () => {
    const g = night('Go up');
    g.reload();
    expect(g.life.foes?.all.length).toBe(3);
    g.life.rest();
    expect(g.store.state.flags.thieves).toBe('let');
  });

  for (const [answer, knuts] of [['Spare him', 'spared'], ['Ask him', 'gave'], ['Take everything', 'hollowed']] as const) {
    it(`stopped, with the crack a night slower; then Knut on his knees: ${answer}`, () => {
      const g = night('Go up');
      g.answers.push(answer);
      const knut = win(g);
      expect(g.store.state.flags.thieves).toBe('stopped');
      expect(g.store.state.flags.dam_rests_left).toBe(3);
      expect(g.store.state.npcs.knut.offered).toBe(answer === 'Ask him');
      expect(g.store.state.npcs.knut.hollowed).toBe(answer === 'Take everything');
      expect(knut.state).toBe(answer === 'Take everything' ? 'blank' : 'flee');
      g.wait(14);
      expect(g.life.foes).toBeNull();
      g.store.update((s) => { s.flags.dam_outcome = 'held'; });
      g.rest();
      expect(g.store.state.chapters.at(-1)).toMatchObject({ knut: knuts });
    });
  }

  it('stay away from cramps that are strengthened', () => {
    const g = there((s) => {
      ringing()(s);
      delete s.flags.masons_posted;
    });
    rich(g);
    for (const id of [360, 361, 362]) {
      const f = thing(id);
      expect(g.walkTo(f.x + 0.5, f.y + 0.5, 1.4), `to ${id}`).toBe(true);
      expect(cast(g, 'strengthen', id)).toBe('done');
    }
    g.rest();
    expect(g.life.foes).toBeNull();
    expect(g.store.state.flags.thieves).toBeUndefined();
  });
});

describe('Kin, aimed by hand', () => {
  const kin = (prepare: (s: GameState) => void = () => undefined) => there((s) => {
    s.domains = ['craft', 'kin'];
    s.reserve = 9;
    prepare(s);
  });
  const beside = (g: Game, id: NpcId) => {
    const p = g.life.people.find((q) => q.id === id)!;
    g.walkTo(p.x, p.y, 1.4);
    return p;
  };

  it('closes her own wounds, and makes her body hold', () => {
    const g = kin((s) => { s.wounds = 1; });
    const { x, y } = g.life.signe;
    expect(g.life.cast({ kin: 'heal' }, x, y)).toBe('done');
    expect(g.store.state.wounds).toBe(0);
    expect(g.life.cast({ kin: 'heal' }, x, y)).toBe('nothing');
    expect(g.life.cast({ kin: 'bolster' }, x, y)).toBe('done');
    g.store.update(A.addWound);
    expect(g.store.state.wounds).toBe(0);
  });

  it('eases Arn, and feels what someone holds closest, from close by', () => {
    const g = kin();
    let arn = beside(g, 'arn');
    expect(g.life.cast({ kin: 'heal' }, arn.x, arn.y - 1)).toBe('done');
    expect(g.store.state.flags.eased_arn).toBe(true);
    arn = beside(g, 'arn');
    const said = g.told.length;
    expect(g.life.cast({ kin: 'sense' }, arn.x, arn.y)).toBe('done');
    expect(g.told[said]!.length).toBeGreaterThan(20);
    const edda = g.life.people.find((p) => p.id === 'edda')!;
    expect(g.life.cast({ kin: 'sense' }, edda.x, edda.y)).toBe('nothing');
  });

  it('calms a thief for a while', () => {
    const g = kin((s) => { s.flags.thieves_fighting = true; ringing(2)(s); });
    const [knut] = g.life.foes!.all as [Foe];
    Object.assign(g.life.signe, { x: 40.5, y: 13 });
    Object.assign(knut, { x: 41, y: 14.5 });
    expect(g.life.cast({ kin: 'calm' }, 41, 14.5)).toBe('done');
    expect(knut.state).toBe('calm');
    g.wait(DEFAULT_TUNING.kinCalmSeconds + 0.5);
    expect(knut.state).not.toBe('calm');
  });
});
