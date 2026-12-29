import { describe, expect, it } from 'vitest';
import storyJson from '../../content/ink/main.ink';
import { MEMORIES } from '../../content/data/impressions';
import { NPCS, peopleOf, type NpcId } from '../../content/data/npcs';
import { ROWS } from '../../content/data/rows';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import { TROUBLES } from '../../content/data/troubles';
import { footOf, makePlaces } from '../kallsjo/place';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { GameStore } from '../state/store';
import { comeToThePlain, findNames, helpOf, named, nextDay, touch, trust, waiting } from './days';
import { DialogueRunner } from './dialogue';
import { WorldModel } from './world';

// Everything that is said on Gråslätten, played in every way there is, and the
// map it is said on (docs/chapter-4-graslatten.md, steps 1 to 7).

type Change = (s: GameState) => void;
const PEOPLE = peopleOf('graslatten').map((n) => n.id);
const T = DEFAULT_TUNING;

function plain(before: Change = () => undefined, domains: GameState['domains'] = ['craft']) {
  const store = new GameStore(null, () => T);
  store.update((s) => {
    s.chapter = 4;
    s.map = 'graslatten';
    s.domains = [...domains];
    s.keepsakes.whyYouLeft.formed = true;
    s.flags.why_you_left_for = 'sister';
    A.addReserve(s, 20);
    comeToThePlain(s, T);
    before(s);
  });
  return store;
}
const all: GameState['domains'] = ['craft', 'kin', 'thought'];
const burn = (...ids: Parameters<typeof A.burnKeepsake>[1][]): Change => (s) => ids.forEach((id) => A.burnKeepsake(s, id, T));

const STATES: Record<string, () => GameStore> = {
  'the first day': () => plain(),
  'coat and swim burned': () => plain(burn('coat', 'swim', 'shame')),
  'everything known': () => plain((s) => Object.assign(s.flags, { read_doorpost: true, read_lintel: true, vidar_home: true, walk_ylva: 'home', runhem_stands_here: true }), all),
  'the third day, somebody here': () => plain((s) => { Object.assign(s.flags, { gras_day: 3, leaned_ylva: true, guest: 'ylva', told_rasmus: true }); touch(s, T, 'beaten'); }, all),
  'the fourth, all helped quickly': () => plain((s) => { for (const q of TROUBLES) s.flags[`trouble_${q.id}`] = 'quick'; s.flags.gras_day = 4; }, all),
  'the fifth, all helped slowly': () => plain((s) => { for (const q of TROUBLES) s.flags[`trouble_${q.id}`] = 'slow'; for (const r of ROWS) s.flags[`named_${r.id}`] = true; Object.assign(s.flags, { gras_day: 5, names_found: 12, name_shown: true, maren_told: 'nothing' }); }, all),
  'the fifth, nobody helped': () => plain((s) => { for (const q of TROUBLES) s.flags[`trouble_${q.id}`] = 'left'; for (const r of ROWS.slice(1)) s.flags[`named_${r.id}`] = true; Object.assign(s.flags, { gras_day: 5, names_found: 11, name_shown: true }); }, all),
  'Echoes, and seen': () => plain((s) => { for (const id of ['lilja', 'ebbe', 'edda', 'gunnel', 'ansgar'] as const) A.recordHollowing(s, id, T); s.flags.why_you_left_for = 'hollow'; A.seenHollowing(s, 'gunnel', 'tyra'); }),
  'her name burned, the last morning': () => plain((s) => { burn('name')(s); Object.assign(s.flags, { gras_day: 5, name_shown: true, maren_told: 'name' }); }, all),
};
const KNOTS = [
  ...PEOPLE, 'guest', 'ansgar_evening', 'the_field', 'after_field_gunnel', 'after_field_birger', 'wants_you:marta:Märta', 'so_well:Per',
  ...TROUBLES.flatMap((q) => [`trouble_${q.id}`, `slow_${q.id}`, `after_${q.id}`, `on_the_line:${q.id}`]),
  ...ROWS.map((r) => `rank_${r.id}`), 'tyras_hollow', 'runhem_rows', 'weapons_east', 'weapons_west', 'burnt_coat',
  ...PEOPLE.filter((id) => id !== 'jon').flatMap((id) => [`about_${id}`, `read_${id}`, `sense_${id}`, `echo_${id}`, `hunger_${id}`]),
];

/** How many choices have been put to her: what asks nothing is the same every time. */
let asked = 0;
/** Plays a knot, choosing by a throw of the dice. Returns every line, as it is shown. */
function play(store: GameStore, knot: string, random: () => number, runner = new DialogueRunner(storyJson, store)): string[] {
  const lines: string[] = [];
  runner.start(knot);
  for (let step = runner.next(), n = 0; step.kind !== 'end'; step = runner.next(), n++) {
    if (n > 400) throw new Error(`${knot} never stops`);
    if (step.kind === 'line') lines.push(step.speaker ? `${step.speaker}: ${step.text}` : step.text);
    else {
      asked++;
      runner.choose(Math.floor(random() * step.options.length));
    }
  }
  return lines;
}

describe('what is said on Gråslätten', () => {
  it.each(Object.entries(STATES))('has no stray mark or empty line, whatever she answers: %s', (_name, make) => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // One reader for all of it (reading the story in takes far longer than telling it), and the same beginning every time.
    const store = make();
    const beginning = structuredClone(store.state);
    const runner = new DialogueRunner(storyJson, store);
    for (const knot of KNOTS) for (let i = 0; i < 6; i++) {
      store.update((s) => Object.assign(s, structuredClone(beginning)));
      const before = asked;
      // What doesn't belong to this day isn't said in it.
      const q = TROUBLES.find((o) => knot === `trouble_${o.id}`);
      if (q && helpOf(store.state, q.id) !== null) continue;
      if (knot === 'the_field' && Number(store.state.flags.gras_day) < 5) continue;
      if (knot === 'guest' && !store.state.flags.guest) continue;
      for (const line of play(store, knot, random, runner)) expect(line, knot).toMatch(/^[^{}|]*[.!?]["]?$/);
      if (asked === before) break;
    }
  }, 60_000);

  it('gives everyone a first conversation, and another one after it', () => {
    for (const id of PEOPLE) {
      const store = plain();
      const last = () => 0.999;
      const first = play(store, id, last);
      expect(first.length, id).toBeGreaterThan(1);
      expect(A.remembers(store.state, id, 'met'), id).toBe(true);
      expect(play(store, id, last), id).not.toEqual(first);
    }
  });

  it('has a memory in the journal for everyone', () => {
    for (const id of PEOPLE) expect(MEMORIES[id].impressions[0]!.key).toBe('met');
  });

  it('knows Ansgar by the coat, or not at all; and he can not be leaned on', () => {
    const says = (store: GameStore) => play(store, 'ansgar', () => 0.999).join('\n');
    expect(says(plain())).toContain('Was it warm enough?');
    expect(says(plain(burn('coat')))).not.toContain('warm enough');
    const store = plain(undefined, all);
    for (let i = 0; i < 40; i++) play(store, 'ansgar', () => (i * 0.137) % 1);
    expect(store.state.npcs.ansgar.offered).toBe(false);
  });
});

describe('the days', () => {
  it('have three, six and five who wait, and none once she has been seen', () => {
    const store = plain();
    const counts = [];
    for (let day = 1; day <= 4; day++) {
      counts.push(waiting(store.state).length);
      store.update((s) => nextDay(s, T));
    }
    expect(counts).toEqual([3, 6, 5, 0]);
    expect(waiting(plain((s) => { A.recordHollowing(s, 'marta', T); A.seenHollowing(s, 'marta', 'tyra'); }).state)).toEqual([]);
  });

  it('let the quick way work every time there is Power for it, and never make anyone trust her', () => {
    const store = plain(undefined, all);
    for (const q of waiting(store.state)) store.update((s) => touch(s, T, q.id));
    expect(trust(store.state)).toBe(0);
    expect(() => plain().update((s) => touch(s, T, 'ewe'))).toThrow();
  });
});

describe('those who can be named', () => {
  it('are twelve, each with something to see and somebody who can say it', () => {
    expect(ROWS.length).toBe(12);
    const told = new Set<string>(TROUBLES.flatMap((q) => q.tells ?? []));
    for (const r of ROWS) {
      const store = plain();
      play(store, `rank_${r.id}`, () => 0);
      expect(store.state.flags[`saw_${r.id}`], r.id).toBe(true);
      expect(told.has(r.id) || ['erik', 'rasmus', 'bjorn'].includes(r.id), r.id).toBe(true);
    }
  });

  it('are named when both halves have come together, whichever came first', () => {
    const store = plain((s) => { s.flags.saw_anders = true; s.flags.told_olof = true; });
    expect(store.update(findNames)).toEqual([]);
    store.update((s) => { s.flags.told_anders = true; s.flags.saw_olof = true; });
    expect(store.update(findNames).map((r) => r.name)).toEqual(['Anders', 'Olof']);
    expect(named(store.state).length).toBe(2);
  });

  it('are told of only if the words really tell of them', () => {
    const TELLS: Record<string, string> = { roof: 'Anders', ewe: 'Olof', sisters: 'Jöns', letter: 'Germund', dream: 'Hemming', hand: 'Sigrid', coatless: 'Halvard', old: 'Truls', well: 'TORE' };
    for (const q of TROUBLES.filter((o) => o.tells)) expect(play(plain(), `slow_${q.id}`, () => 0).join(' '), q.id).toContain(TELLS[q.id]);
  });
});

describe('the plain', () => {
  it.each([1, 2, 3, 5])('can be walked to everything worth finding, on day %i', (day) => {
    const place = makePlaces().graslatten!;
    const store = plain((s) => { s.flags.gras_day = day; s.flags.runhem_stands_here = true; });
    place.sync(new WorldModel(place.map, () => store.state, () => 0), false);
    const cols = place.w * 2;
    const seen = new Uint8Array(cols * place.h * 2);
    const start = place.map.spawn.y * 2 * cols + place.map.spawn.x * 2 + cols + 1;
    const queue = [start];
    seen[start] = 1;
    for (const i of queue) for (const j of [i + 1, i - 1, i + cols, i - cols]) {
      if (seen[j] || !place.isFree((j % cols) / 2, Math.floor(j / cols) / 2)) continue;
      seen[j] = 1;
      queue.push(j);
    }
    const near = (x: number, y: number, r = 1.6) => queue.some((i) => Math.hypot((i % cols) / 2 - x, Math.floor(i / cols) / 2 - y) <= r);
    const n = place.map.numbers;
    const lost = [
      ...place.map.places.filter((p) => !near(p.tile.x + 0.5, p.tile.y + 0.5)).map((p) => p.id),
      ...place.things.filter((o) => (o.inspect || o.rest) && !near(footOf(o).x, footOf(o).y)).map((o) => o.inspect ?? o.type),
      ...place.map.objects.filter((o) => o.npc && !near(footOf(o).x, footOf(o).y)).map((o) => o.npc),
      ...Object.keys(n).filter((k) => k.endsWith('X') && !['spawnX'].includes(k) && !near(n[k]! + 0.5, n[k.replace(/X$/, 'Y')]! + 0.5, 0.8)),
    ];
    expect(lost).toEqual([]);
  });

  it('has a few hundred in the rows, and somebody for every person who lives there', () => {
    const { map } = makePlaces().graslatten!;
    expect(map.objects.filter((o) => o.type === 'ranked').length).toBeGreaterThan(250);
    expect(map.objects.flatMap((o) => o.npc ?? []).sort()).toEqual(NPCS.filter((n) => n.map === 'graslatten').map((n) => n.id as NpcId).sort());
  });
});
