import { describe, expect, it } from 'vitest';
import { PLACES } from '../../content/data/places';
import type { GameState } from '../state/GameState';
import { Camera } from '../look/camera';
import { HEARD } from '../../content/data/heard';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import * as A from '../state/actions';
import { plainSpell } from '../systems/craft';
import { startChapterTwo } from '../systems/chapters';
import { fateOf, nightDue, turned, walking } from '../systems/night';
import { eveningsSat, heard, seenInRunhem, tellingsLeft } from '../systems/evening';
import { isNight, lightOf } from './light';
import { footOf, hides, makePlaces, WALK, wildHides } from './place';
import { DT, game } from './play';

// Runhem and its moor, walked without a screen, by day and by night
// (docs/chapter-3-runhem.md, step 1).

const place = makePlaces().runhem!;
const poles = place.map.objects.filter((o) => o.type === 'road-pole');
/** The three roads, by the ids of their poles, in the order one walks them away from the hall. */
const ROADS = { south: [101, 107], moor: [108, 125], old: [126, 141] } as const;
const along = ([a, b]: readonly [number, number]) => poles.filter((o) => o.id >= a && o.id <= b).sort((p, q) => p.id - q.id).map(footOf);

const order = (id: string) => HEARD.findIndex((h) => h.id === id);
const there = (prepare: (s: GameState) => void = () => undefined) => {
  const g = game((store) => store.update((s) => {
    startChapterTwo(s);
    s.layout = 'both';
    s.chapter = 3;
    prepare(s);
  }));
  g.life.travel('runhem');
  return g;
};

describe('the district of Runhem', () => {
  const STEP = 0.5;
  const cols = place.w / STEP;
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
    ...place.map.objects.filter((o) => (o.id < 100 || o.npc) && o.type !== 'turf-house').map((o) => ({ what: `${o.name} ${o.id}`, ...footOf(o) })),
    ...poles.map((o) => ({ what: `pole ${o.id}`, ...footOf(o) })),
  ];

  it('has forty-one poles, as Eskil has counted, a dozen houses, and a note for every place', () => {
    expect(poles.map((o) => o.id).sort((a, b) => a - b)).toEqual(Array.from({ length: 41 }, (_, i) => 101 + i));
    expect(place.map.objects.filter((o) => o.type === 'turf-house').length).toBe(12);
    expect(place.map.places.filter((p) => !PLACES[p.id]).map((p) => p.id)).toEqual([]);
  });

  it('gives no two things the same id, and keeps the ids that saves know', () => {
    expect(new Set(place.map.objects.map((o) => o.id)).size).toBe(place.map.objects.length);
    const type = (id: number) => place.map.objects.find((o) => o.id === id)?.type;
    const kept: Record<string, readonly number[]> = {
      longhall: [1], 'hall-bell': [2], well: [3], gatepost: [4, 5], cairn: [6], 'mark-stone': [7], sled: [8], lantern: [9, 10, 11],
      'turf-house': [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31], fence: [40, 41], 'goat-shed': [42], goat: [43, 44, 45, 46],
      dyke: [50, 51, 52, 53, 54, 55], grave: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70], reeds: [80, 81, 82, 83, 84, 85, 86],
      npc: [200, 201, 202, 203, 204, 205, 206],
    };
    for (const [what, ids] of Object.entries(kept)) for (const id of ids) expect(type(id), String(id)).toBe(what);
  });

  it('can be walked to every place and thing worth finding, in 35 seconds or less', () => {
    const far = worth.filter((p) => {
      for (let i = 0; i < time.length; i++) if (time[i]! <= 35 && Math.hypot((i % cols) * STEP - p.x, Math.floor(i / cols) * STEP - p.y) <= 1.7) return false;
      return true;
    });
    expect(far).toEqual([]);
  });

  it('hides nothing worth finding, and leaves no pocket to get stuck in', () => {
    expect(worth.flatMap((p) => place.things.filter((o) => hides(o, p.x, p.y - 0.01) && footOf(o).y - p.y > 0.6).map((o) => `${p.what} behind ${o.type} ${o.id}`))).toEqual([]);
    expect(worth.filter((p) => place.forest.some((t) => wildHides(t, p.x, p.y))).map((p) => p.what)).toEqual([]);
    const lost: string[] = [];
    for (let i = 0; i < time.length; i++) {
      const [x, y] = [(i % cols) * STEP, Math.floor(i / cols) * STEP];
      if (time[i] === Infinity && place.isFree(x, y)) lost.push(`${x},${y}`);
    }
    expect(lost).toEqual([]);
  });

  it('ends in drifts that can be seen, and only the road leads out, south and north', () => {
    expect(place.forest.every((t) => t.drift)).toBe(true);
    const bare: string[] = [];
    const out = new Set<string>();
    for (let y = 0; y < place.h; y++) for (let x = 0; x < place.w; x++) {
      const wall = place.ground[y * place.w + x] === 2;
      // Where the ground stops her there is a drift to see; further in there is only white.
      const edge = wall && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => x + dx! >= 0 && x + dx! < place.w && place.ground[(y + dy!) * place.w + x + dx!] === 1);
      if (edge && !place.forest.some((t) => Math.hypot(t.x - x - 0.5, t.y - y - 0.5) < 1.6)) bare.push(`${x},${y}`);
      if (!wall && (x === 0 || y === 0 || x === place.w - 1 || y === place.h - 1)) out.add(Math.abs(x - 36.5) > 3 ? `${x},${y}` : y ? 'south' : 'north');
    }
    expect(bare).toEqual([]);
    expect([...out].sort()).toEqual(['north', 'south']);
  });

  it('shows the next pole from each one, in the dark, on a phone', () => {
    const night = lightOf({ map: 'runhem', flags: { runhem_night: true } });
    expect(night.sky[3]).toBe(0);
    const [w, h] = [375, 667]; // a small one
    const { s, ys } = new Camera().view(w, h);
    for (const [name, ids] of Object.entries(ROADS)) {
      const row = along(ids);
      row.slice(1).forEach((p, i) => {
        const from = row[i]!;
        const [dx, dy] = [Math.abs(p.x - from.x), Math.abs(p.y - from.y)];
        expect(Math.hypot(dx, dy), `${name} ${i}`).toBeLessThan(night.sight * 0.5); // well inside what the moon lights round her
        expect(dx * s, `${name} ${i}`).toBeLessThan(w / 2 - 20);
        expect(dy * s * ys, `${name} ${i}`).toBeLessThan(h / 2 - 100); // clear of the buttons
      });
    }
    // From the gate both roads begin in sight, and both end by the mark.
    const { gateX0, gateX1, gateY, markX, markY } = place.map.numbers;
    const near = (p: { x: number; y: number }, x: number, y: number) => Math.hypot(p.x - x, p.y - y);
    for (const ids of [ROADS.moor, ROADS.old]) {
      const row = along(ids);
      expect(near(row[0]!, (gateX0! + gateX1! + 1) / 2, gateY!)).toBeLessThan(7);
      expect(near(row.at(-1)!, markX!, markY!)).toBeLessThan(8);
    }
  });

  it('can be followed pole by pole from the gate to the mark, by either road, in the dark', () => {
    for (const ids of [ROADS.moor, ROADS.old]) {
      const b = { x: 36.5, y: 48, vx: 0, vy: 0 };
      for (const p of [...along(ids), { x: 37, y: 9 }]) {
        let t = 0;
        // Straight at the next rag, as one would.
        while (Math.hypot(p.x - b.x, p.y - b.y) > 0.9 && t < 6) {
          place.move(b, p.x - b.x, p.y - b.y, DT);
          t += DT;
        }
        expect(t, `to ${p.x},${p.y}`).toBeLessThan(6);
      }
    }
  });
});

describe('days and nights in Runhem', () => {
  it('greets her with its film, once', () => {
    const g = there();
    expect(g.films.map((b) => b.title)).toEqual(['Runhem']);
    g.reload();
    g.life.open();
    expect(g.films.length).toBe(1);
  });

  it('lets her up in the night, and sleep again until morning; a reload keeps the hour', () => {
    const g = there();
    expect(isNight(g.store.state)).toBe(false);
    g.rest();
    expect(isNight(g.store.state)).toBe(false);
    expect(g.life.subject()).toMatchObject({ kind: 'rest', name: 'Rest in the hall' });
    g.life.rest('night');
    expect(isNight(g.store.state)).toBe(true);
    g.reload();
    expect(isNight(g.store.state)).toBe(true);
    expect(g.walkTo(37, 9)).toBe(true);
    g.rest();
    expect(isNight(g.store.state)).toBe(false);
  });

  it('takes her back down to Järnfors and up again, by daylight, with the moor as she left it', () => {
    const g = there();
    g.rest();
    g.life.rest('night');
    g.store.update((s) => { s.world.objects[6] = { broken: false }; });
    g.answers.push('Go back to Järnfors');
    g.walkTo(36.5, 86.2, 0.5);
    for (let t = 0; t < 4 && g.store.state.map === 'runhem'; t += DT) g.life.update(DT, 0, 1);
    expect(g.store.state.map).toBe('jarnfors');
    expect(isNight(g.store.state)).toBe(false);
    g.life.travel('runhem');
    expect(isNight(g.store.state)).toBe(false);
    expect(g.store.state.world.objects[6]?.broken).toBe(false);
    expect(g.films.filter((b) => b.title === 'Runhem').length).toBe(1);
  });

  it('has its people out by day, each of them within reach and ready to talk', () => {
    const g = there();
    expect(g.life.people.length).toBe(7);
    for (const p of g.life.people) g.talk(p.id);
    for (const p of g.life.people) expect(g.store.state.impressions[p.id], p.id).toContain('met');
  });

  it('has them indoors at night, all but Vidar, and out again in the morning', () => {
    const g = there();
    const about = () => g.life.people.filter((p) => g.place.people.includes(p)).map((p) => p.id);
    g.rest();
    g.life.rest('night');
    g.wait(1);
    expect(about()).toEqual(['vidar']);
    // Nobody is in the way where they used to stand, and nobody sees what is done there.
    for (const o of g.place.map.objects.filter((q) => q.npc && q.npc !== 'vidar')) expect(g.life.world.isBlockedForPeople(o.footprint.x, o.footprint.y), o.npc!).toBe(false);
    g.talk('vidar');
    g.reload();
    g.wait(1);
    expect(about()).toEqual(['vidar']);
    g.rest();
    g.wait(1);
    expect(g.place.people.length).toBe(7);
    for (const p of g.life.people) {
      const home = g.place.map.objects.find((o) => o.npc === p.id)!.footprint;
      expect(Math.hypot(p.x - home.x, p.y - home.y), p.id).toBeLessThan(6);
    }
    g.talk('ylva');
  });

  it('lets her sit with them for three evenings, and remembers what she was told', () => {
    const g = there();
    expect(g.life.canSit).toBe(true);
    for (const picks of [['Nils', 'Eskil', 'Ylva'], ['Ylva', 'Ragna', 'Hedda'], ['Ragna', 'Sten', 'Sten']]) {
      if (picks[2] === 'Sten') expect(() => g.evening(picks)).toThrow('No "Sten"'); // one telling each, an evening
      else g.evening(picks);
      // Not about the nights: they all come home.
      if (nightDue(g.store.state)) g.life.rest('night');
      g.store.update((s) => walking(s).forEach((w) => turned(s, w.id)));
      g.life.rest();
      g.reload();
    }
    expect(heard(g.store.state).map((h) => h.id)).toEqual(['saint', 'tove', 'line', 'mother', 'count', 'names', 'goat_call', 'feet'].sort((a, b) => order(a) - order(b)));
    expect(g.life.canSit).toBe(false);
    expect(g.life.beforeRest).toContain('the road north is open');
  });

  it('cannot be sat down in at night, and a reload in the middle of an evening begins the evening again', () => {
    const g = there();
    g.rest();
    g.life.sitDown();
    g.reload();
    expect(eveningsSat(g.store.state)).toBe(0);
    g.life.rest('night');
    expect(g.life.canSit).toBe(false);
  });

  it('has no secrets: what she takes in the hall is seen, and she hears one of them from the door after that', () => {
    const g = there();
    g.evening(['Nils', 'Take everything from someone', 'Nobody', 'Take everything from someone', 'Ylva', 'Let it be', 'Take everything from someone', 'Ylva', 'Take everything']);
    const s = g.store.state;
    expect(s.npcs.ylva.hollowed).toBe(true);
    expect(s.domains).toContain('thought');
    expect(tellingsLeft(s)).toBe(0);
    expect(seenInRunhem(s)).toBe(true);
    g.life.rest();
    g.evening(['Eskil']);
    expect(heard(g.store.state).map((h) => h.id).sort()).toEqual(['count', 'disa', 'feet']); // Ylva knew about Disa
  });

  it('is only on the way once chapter 2 is over', () => {
    const edge = (chapter: number) => {
      const g = game((store) => store.update((s) => {
        startChapterTwo(s);
        s.layout = 'both';
        s.chapter = chapter;
        s.position = { x: 20, y: 1 };
      }));
      for (let t = 0; t < 2 && g.store.state.map === 'jarnfors'; t += DT) g.life.update(DT, 0, -1);
      return g.store.state.map;
    };
    expect(edge(2)).toBe('jarnfors');
    expect(edge(3)).toBe('runhem');
  });
});

describe('the nights on the moor', () => {
  /** An evening, and then up in the night. */
  const wake = (picks: string[], prepare?: (s: GameState) => void, answer = 'Go out') => {
    const g = there(prepare);
    g.evening(picks);
    g.answers.push(answer);
    g.life.rest('night');
    return g;
  };
  const fates = (g: ReturnType<typeof there>, ...ids: Parameters<typeof fateOf>[1][]) => ids.map((id) => fateOf(g.store.state, id));
  const ringIt = (g: ReturnType<typeof there>) => {
    g.walkTo(45.5, 64.6, 0.5);
    expect(g.life.subject()).toMatchObject({ kind: 'look', name: 'Look at the bell' });
    expect(g.life.cast(plainSpell('mend', 'object'), 45.5, 63.5)).toBe('done');
    expect(g.life.subject()).toMatchObject({ kind: 'ring' });
    g.life.ring();
  };

  it('is lost by going back to sleep, and the morning shows who is not there', () => {
    const g = wake(['Nils'], undefined, 'Go back to sleep');
    expect(isNight(g.store.state)).toBe(false);
    expect(fates(g, 'nils', 'neighbour1', 'neighbour2')).toEqual(['gone', 'gone', 'gone']);
    expect(g.store.state.npcs.nils.gone).toBe(true);
    g.wait(1);
    expect(g.place.people.length).toBe(6);
    g.reload();
    expect(() => g.evening(['Nils'])).toThrow('No "Nils"');
  });

  it('is lost by standing still, too: they walk all the way, and are not hurried', () => {
    const g = wake(['Nils']);
    g.answers.push('Stay out');
    let t = 0;
    for (; walking(g.store.state).length > 0 && t < 90; t += 1) g.wait(1);
    expect(t).toBeGreaterThan(25);
    expect(t).toBeLessThan(60);
    expect(fates(g, 'nils', 'neighbour1', 'neighbour2')).toEqual(['gone', 'gone', 'gone']);
  });

  it('can be won on the first night, with the bell and with what Nils told her', () => {
    const g = wake(['Nils']);
    ringIt(g);
    expect(fates(g, 'nils', 'neighbour1', 'neighbour2')).toEqual([null, 'home', 'home']);
    g.call('nils', ['his feet were cold']);
    expect(fates(g, 'nils')).toEqual(['home']);
    g.answers.push('sleep until morning');
    g.wait(5);
    expect(isNight(g.store.state)).toBe(false);
    expect(g.store.state.npcs.nils.gone).toBeUndefined();
    g.wait(1);
    expect(g.place.people.length).toBe(7);
  });

  it('can be won on the second night by asking, for Ragna and Eskil; Sten has no name to come home to', () => {
    const g = wake(['Ragna', 'Eskil', 'Nils'], undefined, 'Go back');
    g.evening(['Ragna', 'Sten']);
    g.life.rest('night');
    // Ragna first: she is the nearest to the mark, and from there on the wardens are in the way.
    g.call('ragna', ['stands where it stood']);
    g.call('eskil', ['comes after seven']);
    g.call('sten', ['And one more']);
    expect(fates(g, 'ragna', 'eskil', 'sten')).toEqual(['home', 'home', null]);
    g.answers.push('sleep until morning');
    g.wait(60);
    expect(fates(g, 'sten')).toEqual(['gone']);
    expect(isNight(g.store.state)).toBe(false);
  });

  it('makes them walk faster for each wrong thing said, and never offers the same one twice', () => {
    const g = wake(['Hedda', 'Ylva', 'Eskil']);
    const nils = () => g.life.walkers!.all.find((w) => w.id === 'nils')!;
    g.wait(0.2);
    const slow = Math.hypot(nils().vx, nils().vy);
    g.call('nils', ['goat-call']);
    expect(() => g.call('nils', ['goat-call'])).toThrow('No "goat-call"');
    g.call('nils', ['It ends there']);
    g.wait(0.2);
    expect(Math.hypot(nils().vx, nils().vy)).toBeCloseTo(slow * (1 + 2 * DEFAULT_TUNING.walkerHurry), 1);
  });

  it('gives back everyone in earshot for a Keepsake told aloud, and no Power for it', () => {
    const g = wake(['Ylva', 'Ylva'].slice(0, 1));
    const { reserve } = g.store.state;
    g.call('nils', ['memory of your own', 'The coat']);
    expect(fates(g, 'nils')).toEqual(['home']);
    expect(g.store.state.keepsakes.coat.status).toBe('burned');
    expect(g.store.state.reserve).toBe(reserve);
    expect(g.store.state.flags.told_aloud).toBeUndefined();
  });

  it('leaves a Hollow where she takes everything, and one who is hollow already walks nowhere', () => {
    const g = wake(['Nils']);
    g.call('nils', ['Take everything', 'Take everything']);
    expect(fates(g, 'nils')).toEqual(['hollow']);
    expect(g.store.state.reserve).toBe(DEFAULT_TUNING.hollowingReserve);
    const { x } = g.life.walkers!.all.find((w) => w.id === 'nils')!;
    g.wait(3);
    expect(g.life.walkers!.all.find((w) => w.id === 'nils')).toMatchObject({ x, hollow: true });
    g.life.rest('morning');
    g.wait(1);
    expect(g.place.people.length).toBe(7);
    const h = wake(['Ylva'], (s) => A.recordHollowing(s, 'nils', DEFAULT_TUNING));
    expect(h.life.walkers!.all.map((w) => w.id)).toEqual(['neighbour1', 'neighbour2']);
  });

  it('finds them where they were after a reload, and lets nobody be saved by leaving', () => {
    const g = wake(['Nils']);
    g.wait(8);
    g.life.save();
    const at = () => g.life.walkers!.all.map((w) => [w.id, Math.round(w.x), Math.round(w.y)]);
    const before = at();
    g.reload();
    expect(at()).toEqual(before);
    expect(isNight(g.store.state)).toBe(true);
    g.life.travel('jarnfors');
    expect(g.store.state.npcs.nils.gone).toBe(true);
    expect(walking(g.store.state)).toEqual([]);
  });

  it('holds them further back if she strengthened the gate, and still for a while with Kin', () => {
    const g = there((s) => { s.domains.push('kin'); });
    g.walkTo(36, 48.5, 0.6);
    expect(g.life.cast(plainSpell('strengthen', 'object'), 33.5, 47.5)).toBe('done');
    g.evening(['Nils']);
    g.life.rest('night');
    expect(g.told.at(-1)).toContain('trodden round and round');
    const free = wake(['Nils']);
    const nils = (q: typeof g) => q.life.walkers!.all.find((w) => w.id === 'nils')!;
    expect(nils(free).d - nils(g).d).toBeCloseTo(DEFAULT_TUNING.gateHolds, 5);
    // They don't wait for her: she has to catch up.
    g.walkTo(36, 46, 0.8);
    for (let i = 0; i < 900 && Math.hypot(nils(g).x - g.life.signe.x, nils(g).y - g.life.signe.y) > 2; i++) g.life.update(DT, nils(g).x - g.life.signe.x, nils(g).y - g.life.signe.y);
    expect(g.life.cast({ kin: 'calm' }, nils(g).x, nils(g).y)).toBe('done');
    const { d } = nils(g);
    g.wait(5);
    expect(nils(g).d).toBe(d);
    expect(g.life.cast({ kin: 'heal' }, nils(g).x, nils(g).y)).toBe('nothing');
  });

  it('has more out there than she can reach if the dam broke', () => {
    const g = wake(['Nils'], (s) => { s.flags.dam_outcome = 'broken'; });
    expect(g.life.walkers!.all.length).toBe(5);
    expect(wake(['Nils']).life.walkers!.all.length).toBe(3);
  });
});

describe('Thought in Runhem', () => {
  const mind = (s: GameState) => { s.domains.push('thought'); s.reserve = 12; };
  const beside = (g: ReturnType<typeof there>, id: 'nils' | 'hedda' | 'ragna') => {
    const p = () => g.life.people.find((q) => q.id === id)!;
    g.walkTo(p().x, p().y, 1.4);
    return p;
  };

  it('is told of when Ylva gives it, and when it is taken in the hall', () => {
    const g = there((s) => { s.flags.walk_nils = 'home'; s.flags.runhem_nights = 1; s.flags.runhem_evenings = 1; });
    g.evening(['Ylva', 'Go to bed', 'Ask what she holds', 'Take her memory']);
    expect(g.told).toContain('A new domain: Thought');
    const h = there();
    h.evening(['Take everything from someone', 'Ylva', 'Take everything']);
    expect(h.told).toContain('A new domain: Thought');
    expect(h.store.state.reserve).toBe(DEFAULT_TUNING.hollowingReserve);
  });

  it('sends someone off to see, and they come back', () => {
    const g = there(mind);
    const p = beside(g, 'nils');
    const was = { x: p().x, y: p().y };
    expect(g.life.cast({ thought: 'send' }, p().x, p().y)).toBe('done');
    g.wait(8);
    expect(Math.hypot(p().x - was.x, p().y - was.y)).toBeGreaterThan(2.5);
    g.wait(25);
    expect(Math.hypot(p().x - was.x, p().y - was.y)).toBeLessThan(5);
  });

  it('frightens someone away until she has rested, reload or not', () => {
    const g = there(mind);
    const p = beside(g, 'hedda');
    const was = { x: p().x, y: p().y };
    expect(g.life.cast({ thought: 'frighten' }, p().x, p().y)).toBe('done');
    g.wait(14);
    const far = () => Math.hypot(p().x - was.x, p().y - was.y);
    expect(far()).toBeGreaterThan(4);
    g.reload();
    g.wait(2);
    expect(far()).toBeGreaterThan(3);
    g.walkTo(p().x, p().y, 1.2);
    expect(g.life.subject()?.kind).not.toBe('talk');
    g.life.rest();
    g.wait(20);
    expect(far()).toBeLessThan(4);
    expect(g.life.cast({ thought: 'frighten' }, 5, 5)).toBe('nothing');
  });

  it('opens a question to ask someone, once', () => {
    const g = there(mind);
    const p = beside(g, 'ragna');
    expect(g.life.cast({ thought: 'read' }, p().x, p().y)).toBe('done');
    expect(g.told.at(-1)).toContain('left lines out');
    g.talk('ragna', ['Ask what she left out']);
    g.talk('ragna', []);
  });

  it('can turn Nils on the road by reminding him, or by leaning, and hold Ragna for a moment', () => {
    for (const how of ['remind', 'lean'] as const) {
      const g = there(mind);
      g.evening(['Hedda']);
      g.life.rest('night');
      const w = () => g.life.walkers!.all.find((q) => q.id === 'nils')!;
      if (how === 'lean') g.call('nils', ['lean on it']);
      else {
        g.walkTo(36, 46, 0.8);
        for (let i = 0; i < 900 && Math.hypot(w().x - g.life.signe.x, w().y - g.life.signe.y) > 2; i++) g.life.update(DT, w().x - g.life.signe.x, w().y - g.life.signe.y);
        expect(g.life.cast({ thought: 'read' }, w().x, w().y)).toBe('done');
        expect(g.told.at(-1)).toContain('cold feet');
        expect(g.life.cast({ thought: 'send' }, w().x, w().y)).toBe('done');
        expect(w().hold).toBeGreaterThan(5);
        expect(g.life.cast({ thought: 'remind' }, w().x, w().y)).toBe('done');
      }
      expect(fateOf(g.store.state, 'nils')).toBe('home');
      expect(w().state).toBe('home');
    }
  });
});
