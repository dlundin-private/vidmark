import { describe, expect, it } from 'vitest';
import { PLACES } from '../../content/data/places';
import type { GameState } from '../state/GameState';
import { Camera } from '../look/camera';
import { HEARD } from '../../content/data/heard';
import { startChapterTwo } from '../systems/chapters';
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
      g.life.rest();
      g.reload();
    }
    expect(heard(g.store.state).map((h) => h.id)).toEqual(['saint', 'tove', 'line', 'mother', 'count', 'names', 'goat_call', 'feet'].sort((a, b) => order(a) - order(b)));
    expect(g.life.canSit).toBe(false);
    expect(g.life.beforeRest).toContain('not written yet');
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
    expect(heard(g.store.state).map((h) => h.id).sort()).toEqual(['count', 'feet']);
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
