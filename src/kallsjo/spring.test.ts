import { describe, expect, it } from 'vitest';
import near from '../../assets/maps/kallsjo-near.json';
import { NPCS, type NpcId } from '../../content/data/npcs';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { ChapterFiveRecord, GameState } from '../state/GameState';
import { type Ending, endChapterFive } from '../systems/kronvall';
import { lightOf } from './light';
import { ICE, OPEN } from '../look/scene';
import { makePlaces } from './place';
import { game } from './play';

// Kallsjö in spring, after each of the endings (docs/chapter-5-kronvall.md, step 8).

type Game = ReturnType<typeof game>;

/** The story is over, and she has come home. */
function home(ending: Ending, before: (s: GameState) => void = () => undefined): Game {
  const g = game((store) => {
    store.newGame();
    store.update((s) => {
      s.map = 'kronvall';
      s.chapter = 5;
      s.flags.intro_seen = true;
      s.flags.kron_day = 3;
      s.npcs.lilja.gone = true;
      before(s);
      s.flags.kron_ending = ending;
      endChapterFive(s);
    });
  });
  g.life.travel('spring');
  return g;
}
const who = (g: Game) => g.life.spring!.folk.map((f) => f.id);
const sitDown = (g: Game) => {
  g.films.length = 0;
  g.look('spring_jetty', ['Sit down']);
  expect(g.store.state.flags).toMatchObject({ story_ended: true });
  expect(g.store.state.flags.story_over).toBeUndefined();
  expect(g.films.map((b) => b.picture)).toEqual(['springLake', 'springLake']);
  expect(g.told.at(-1)).toBe('Chapter over');
};

describe('the lake in spring', () => {
  const place = makePlaces().spring!;
  it('has no ice on it, nothing lying on the water, and nothing that burns or breaks', () => {
    place.ground.forEach((k, i) => k === ICE && place.map.ground[i] !== 11 && expect(place.ice[i]).toBe(OPEN));
    const afloat = place.map.objects.filter((o) => o.type !== 'reeds' && place.map.ground[o.footprint.y * place.w + o.footprint.x] === 6);
    expect(afloat.map((o) => o.name)).toEqual([]);
    expect(place.map.objects.some((o) => o.rest || o.npc)).toBe(false);
  });
  it('is the same village: every thing that is still there has the id it had', () => {
    const was = new Map(near.layers.find((l) => l.name === 'objects')!.objects!.map((o) => [o.id, o]));
    for (const o of place.map.objects) if (o.id < 9000) expect([was.get(o.id)!.name, was.get(o.id)!.x / 16]).toEqual([o.name, o.footprint.x]);
  });
  it('is as light as it ever gets, and there is no wind', () => {
    const light = lightOf({ map: 'spring', flags: {} });
    expect(light.sky[3]).toBe(1);
    expect(light.wind).toBeLessThan(0.1);
  });
});

describe('Kallsjö in spring', () => {
  const some: NpcId[] = ['ebbe', 'gerda', 'hermit', 'torvald', 'lilja', 'olle'];
  const ways: [string, (s: GameState) => void][] = [
    ['asked', (s) => {
      for (const id of ['ebbe', 'hermit', 'gerda'] as const) A.recordOffering(s, id, DEFAULT_TUNING);
      Object.assign(s.flags, { quest_nets: 'mended', lilja_choice: 'reminded', told_maren_jon: true });
    }],
    ['took from everyone', (s) => some.forEach((id) => (s.npcs[id].hollowed = true))],
    ['made her want it', (s) => (s.flags.lilja_choice = 'wants')],
    ['burned it all, and told her about it', (s) => {
      for (const k of Object.values(s.keepsakes)) k.status = 'burned';
      s.flags.lilja_choice = 'angry';
      s.flags.knows_jon = true;
    }],
    ['let her stay', (s) => (s.flags.lilja_choice = 'stays')],
    ['never found her', () => undefined],
  ];
  const endings: Ending[] = ['given', 'shared', 'ended', 'walked'];
  it.each(ways.flatMap(([how, before]) => endings.map((e) => [how, e, before] as const)))('%s, and it was %s: everyone can be walked to, and has something to say, and it can end', (_, ending, before) => {
    const g = home(ending, before);
    expect(g.store.state.map).toBe('spring');
    expect(g.films.at(-1)!.title).toBe('Spring');
    for (const f of [...g.life.spring!.folk]) g.folk(f.id, ['the way out', 'the way out'].slice(0, f.id === 'olle' && !f.hollow && !f.sits && ending === 'shared' ? 1 : 0));
    // And once more: there is always something.
    for (const f of [...g.life.spring!.folk]) g.converse(g.life.spring!.knotOf(f), [], undefined, 'the way out');
    g.look('spring_statue');
    if (g.place.things.some((o) => o.inspect === 'spring_letter')) g.look('spring_letter');
    sitDown(g);
    g.reload();
    expect(g.store.state.map).toBe('spring');
  }, 30_000);

  it('has Lilja in it if she came home, and a box for letters if she stayed', () => {
    const box = (g: Game) => g.place.things.some((o) => o.inspect === 'spring_letter');
    const swims = home('shared', (s) => (s.flags.lilja_choice = 'reminded'));
    expect(swims.life.spring!.folk.find((f) => f.id === 'lilja')).toMatchObject({ swims: true });
    expect(box(swims)).toBe(false);
    const wants = home('shared', (s) => (s.flags.lilja_choice = 'wants'));
    expect(wants.life.spring!.folk.find((f) => f.id === 'lilja')!.swims).toBe(false);
    const stays = home('shared', (s) => (s.flags.lilja_choice = 'stays'));
    expect(who(stays)).not.toContain('lilja');
    expect(box(stays)).toBe(true);
  });
  it('is awake again if it was given back, and sits where it sat if it was not', () => {
    const empty = (s: GameState) => ['ebbe', 'lilja'].forEach((id) => (s.npcs[id as NpcId].hollowed = true));
    const folk = (g: Game, id: string) => g.life.spring!.folk.find((f) => f.id === id)!;
    const given = home('given', empty);
    expect([folk(given, 'ebbe').hollow, folk(given, 'hollow').hollow, folk(given, 'lilja').hollow]).toEqual([false, false, false]);
    const ended = home('ended', empty);
    expect([folk(ended, 'ebbe').hollow, folk(ended, 'hollow').hollow, folk(ended, 'lilja').hollow]).toEqual([true, true, true]);
  });
  it('has what she mended in the winter, whole', () => {
    const g = home('walked', (s) => (s.elsewhere.kallsjo = { world: { objects: { 4: { broken: false }, 9: { at: { x: 36, y: 50 } } }, tiles: { '36,50': { effect: { kind: 'strengthened', restsLeft: 2 } as never } } }, sketched: { tiles: '', places: ['home'] }, position: { x: 37, y: 50 } }));
    expect(g.place.things.find((o) => o.id === 4)!.broken).toBe(false);
    expect(g.place.things.find((o) => o.id === 5)!.broken).toBe(true);
    expect(g.store.state.world.objects[9]).toBeUndefined();
    expect(g.store.state.world.tiles).toEqual({});
    // Only the winter's places that are left: what she saw then she doesn't find again.
    expect(g.store.state.sketched.places).toContain('home');
  });
  it('can be left alone: both roads out say why, and the water holds her up nowhere', () => {
    const g = home('walked');
    expect(g.place.isWater(20, 50)).toBe(true);
    expect(g.walkTo(31.5, 93.5, 1)).toBe(true);
    for (let i = 0; i < 200; i++) g.life.update(1 / 30, 0, 1);
    expect(g.told.at(-1)).toContain('The pass is open');
    expect(g.store.state.map).toBe('spring');
  });
  it('knows every one of its people by name', () => {
    const names = NPCS.map((n) => n.name);
    for (const f of home('shared').life.spring!.folk) expect(names).toContain(f.name);
  });
  it('is not where she is, if she took the place', () => {
    const r = home('taken').store.state.chapters.at(-1) as ChapterFiveRecord;
    expect(r.ending).toBe('taken');
  });
});
