import { describe, expect, it } from 'vitest';
import { KEEPSAKES } from '../../content/data/keepsakes';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import { TROUBLES, type TroubleId } from '../../content/data/troubles';
import * as A from '../state/actions';
import type { ChapterFourRecord, ChapterThreeRecord, GameState } from '../state/GameState';
import { dayOf, helpOf, lightLeft, named, trust } from '../systems/days';
import { fieldEnd } from '../systems/field';
import { game } from './play';

// Chapter 4 from the road down onto the plain to the road to Kronvall, played
// in several ways (docs/chapter-4-graslatten.md, step 8).

type Game = ReturnType<typeof game>;
const RUNHEM: ChapterThreeRecord = {
  chapter: 3, thought: 'asked', nights: [], home: ['ylva', 'ragna'], gone: [], hollowed: [], gave: ['ylva'], leaned: [], maren: 'name', stay: 'left', vidar: 'waits', villageKnew: false, burned: [],
} as unknown as ChapterThreeRecord;

/** She has come down from Runhem, with these domains and Power enough to use them. */
function onThePlain(before: (s: GameState) => void = () => undefined, domains: GameState['domains'] = ['craft', 'kin', 'thought']): Game {
  const g = game((store) => {
    store.newGame();
    store.update((s) => {
      s.map = 'runhem';
      s.chapter = 4;
      s.domains = [...domains];
      s.flags.intro_seen = true;
      s.flags.why_you_left_for = 'sister';
      s.flags.maren_told = 'name';
      s.keepsakes.whyYouLeft.formed = true;
      s.chapters.push(structuredClone(RUNHEM));
      A.addReserve(s, 30);
      before(s);
    });
  });
  g.life.travel('graslatten');
  return g;
}
const today = (g: Game) => TROUBLES.filter((q) => q.day === dayOf(g.store.state)).map((q) => q.id);
const LABEL = '(1 Power)';
function slowly(g: Game, id: TroubleId): void {
  g.folk(id, ['(half the day)']);
  g.folk(id, ['']); // the first of what one can do there
}
const night = (g: Game) => g.life.rest();
/** Up to the field, and what she says there. */
function toField(g: Game, picks: string[]): void {
  g.replies.push(...picks);
  g.walkTo(40, 46, 1);
  g.walkTo(40, 42, 1);
  g.wait(0.3);
}
function north(g: Game): ChapterFourRecord {
  g.answers.push('Go on');
  expect(g.walkTo(40.5, 1.6, 0.6)).toBe(true);
  for (let i = 0; i < 40 && g.store.state.chapter === 4; i++) g.life.update(1 / 30, 0, -1);
  expect(g.store.state.chapter).toBe(5);
  expect(g.films.at(-1)!.picture).toBe('kronvall');
  return g.store.state.chapters.at(-1) as ChapterFourRecord;
}

describe('Gråslätten, played to its end', () => {
  it('helping quickly, and then compelling: they thank her in one voice, and are not in her Hearth', () => {
    const g = onThePlain((s) => A.recordOffering(s, 'ylva', DEFAULT_TUNING));
    expect(dayOf(g.store.state)).toBe(1);
    for (let day = 1; day <= 3; day++) {
      for (const id of today(g)) g.folk(id, [LABEL]);
      night(g);
    }
    expect(TROUBLES.every((q) => helpOf(g.store.state, q.id) === 'quick')).toBe(true);
    // They come back, and wait to be told something; and one of them has more to give.
    expect(g.store.state.flags.guest).toBe('t_hand');
    g.folk('roof', ['Ask how it is']);
    g.folk('guest', ['Take it']);
    night(g);
    expect(g.heard).toContain('ansgar_evening');
    expect(g.store.state.flags.name_shown).toBe(true);
    expect(dayOf(g.store.state)).toBe(5);
    toField(g, ['Reach into all']);
    expect(fieldEnd(g.store.state)).toBe('thankful');
    expect(g.store.state.flags.field_told).toBe('name');
    const r = north(g);
    expect(r).toMatchObject({ field: 'thankful', fallen: 0, maren: 'name', guest: { who: 't_hand', fate: 'taken' } });
    expect(r.wants).toEqual(expect.arrayContaining(['gunnel', 'birger', 'marta', 'elof', 'tyra']));
    expect(r.wants).not.toContain('ansgar');
    expect(r.quick.length).toBe(14);
  }, 60_000);

  it('helping slowly: five names, and enough who believe her', () => {
    const g = onThePlain((s) => (s.flags.read_doorpost = true), ['craft']);
    slowly(g, 'roof');
    slowly(g, 'ewe');
    expect(lightLeft(g.store.state)).toBe(0);
    expect(() => g.folk('sisters', ['(half the day)'])).toThrow();
    g.look('rank_anders');
    g.look('rank_olof');
    expect(named(g.store.state).map((r) => r.id)).toEqual(['anders', 'olof']);
    g.talk('ansgar', ['who he is washing', 'half spoon', 'Say his name']);
    expect(g.store.state.flags.said_jon).toBe(true);
    night(g);
    expect(helpOf(g.store.state, 'sisters')).toBe('left');
    slowly(g, 'well');
    slowly(g, 'letter');
    g.look('rank_bjorn');
    g.look('rank_tore');
    g.look('rank_erik');
    g.talk('gunnel', ['Ask why']);
    expect(named(g.store.state).length).toBe(4);
    g.talk('birger', ['who the coat']);
    expect(named(g.store.state).length).toBe(5);
    expect(g.outcome('washed')).toBe('said');
    night(g);
    expect(g.store.state.flags.guest).toBeUndefined();
    night(g);
    night(g);
    expect(trust(g.store.state)).toBeGreaterThanOrEqual(DEFAULT_TUNING.trustNeeded);
    toField(g, ['Say the names']);
    expect(fieldEnd(g.store.state)).toBe('shared');
    expect(g.outcome('middle-rows')).toBe('shared');
    expect(north(g)).toMatchObject({ field: 'shared', names: 5, jon: 'said', kin: 'none', thought: 'none', guest: null, slow: ['roof', 'ewe', 'well', 'letter'] });
  }, 60_000);

  it('taking everything: they stop coming, and whoever was emptied has a place in the rows', () => {
    const g = onThePlain(undefined, ['craft', 'thought']);
    g.talk('marta', ['Take everything', 'Take everything']);
    expect(g.store.state.domains).toContain('kin');
    g.talk('birger', ['Take everything', 'Take everything']);
    g.store.update((s) => A.seenHollowing(s, 'birger', 'tyra'));
    g.wait(0.2);
    expect(g.life.plain!.folk.length).toBe(0);
    for (let i = 0; i < 4; i++) night(g);
    g.wait(60);
    const at = (id: string) => g.life.people.find((p) => p.id === id)!;
    expect(Math.hypot(at('marta').x - 37.5, at('marta').y - 46.5)).toBeLessThan(1.5);
    toField(g, ['Give the middle rows', 'Östanrad']);
    const r = north(g);
    expect(r).toMatchObject({ field: 'east', kin: 'taken', thought: 'had', villageKnew: true });
    expect(r.hollowed.sort()).toEqual(['birger', 'marta']);
    expect(r.fallen).toBe(9);
    // The one who lost, but had been emptied, goes nowhere.
    expect(g.store.state.npcs.birger.gone).toBeUndefined();
  }, 60_000);

  it('doing nothing: the war comes while she sleeps, and nobody blames her', () => {
    const g = onThePlain(undefined, ['craft']);
    for (let i = 0; i < 5; i++) night(g);
    expect(fieldEnd(g.store.state)).toBe('war');
    const r = north(g);
    expect(r).toMatchObject({ field: 'war', slow: [], quick: [], names: 0 });
    expect(r.left.length).toBe(14);
    expect(r.fallen).toBe(34);
  }, 60_000);

  it('going on before it is over is the same war', () => {
    const g = onThePlain();
    g.look('rank_erik');
    expect(north(g).field).toBe('war');
  }, 60_000);

  it('standing between them with a memory of her own: her name is enough by itself, and gives no Power', () => {
    const g = onThePlain();
    for (let i = 0; i < 4; i++) night(g);
    const had = A.availablePower(g.store.state);
    toField(g, ['Stand between', 'Your name']);
    expect(fieldEnd(g.store.state)).toBe('held');
    expect(A.availablePower(g.store.state)).toBe(had);
    expect(north(g).burned).toEqual(['name']);
  }, 60_000);

  it('two small memories do as well as one large one', () => {
    const g = onThePlain();
    for (let i = 0; i < 4; i++) night(g);
    toField(g, ['Stand between', 'The coat', 'The story']);
    expect(fieldEnd(g.store.state)).toBe('held');
    expect(KEEPSAKES.filter((k) => g.store.state.keepsakes[k.id].status === 'burned').map((k) => k.id)).toEqual(['coat', 'story']);
  }, 60_000);

  it('getting in between them: it stops when half of them have had enough, and a reload brings it back', () => {
    const g = onThePlain();
    for (let i = 0; i < 4; i++) night(g);
    toField(g, ['Get in between']);
    expect(g.life.foes).toMatchObject({ kind: 'villager' });
    expect(g.life.foes!.all.length).toBe(DEFAULT_TUNING.fieldFighters);
    g.life.save();
    g.reload();
    expect(g.life.foes).toMatchObject({ kind: 'villager' });
    for (const f of [...g.life.foes!.all].slice(0, 4)) g.life.foes?.halt(f);
    expect(fieldEnd(g.store.state)).toBe('stopped');
    expect(north(g).field).toBe('stopped');
  }, 60_000);

  it('names that nobody believes are not enough, and there is still something else to do', () => {
    const g = onThePlain((s) => {
      for (const id of ['anders', 'olof', 'jons', 'tore', 'bjorn']) s.flags[`named_${id}`] = true;
      s.flags.names_found = 5;
    });
    for (let i = 0; i < 4; i++) night(g);
    toField(g, ['Say the names', 'Wait']);
    expect(g.store.state.flags.names_failed).toBe('trust');
    expect(fieldEnd(g.store.state)).toBeNull();
    g.talk('gunnel', ['Turn round', 'Go on']);
    expect(fieldEnd(g.store.state)).toBe('war');
  }, 60_000);
});

describe('who has walked here', () => {
  it('is the last she leaned on, and goes home only if she leans on it again', () => {
    const g = onThePlain((s) => {
      s.flags.leaned_gerda = true;
      s.flags.leaned_hedda = true;
    });
    night(g);
    night(g);
    expect(g.store.state.flags.guest).toBe('hedda');
    g.folk('guest', ['Ask them to go home']);
    g.folk('guest', []);
    expect(g.life.plain!.folk.some((f) => f.id === 'guest')).toBe(true);
    const sent = onThePlain((s) => (s.flags.leaned_hedda = true));
    night(sent);
    night(sent);
    sent.folk('guest', ['Lean on them']);
    sent.wait(30);
    expect(sent.life.plain!.folk.some((f) => f.id === 'guest')).toBe(false);
  }, 60_000);
});

describe('the keepers', () => {
  it('give Kin and Thought to someone who has taken her time', () => {
    const g = onThePlain(undefined, ['craft']);
    g.talk('marta', ['Take a turn', 'Ask what she holds', 'Take her memory']);
    g.talk('elof', ['Ask about the rhyme', 'sounds new', 'line by line', 'Ask what he holds', 'Take his memory']);
    expect(g.store.state.domains).toEqual(['craft', 'kin', 'thought']);
    expect(lightLeft(g.store.state)).toBe(0);
  }, 60_000);
});

describe("Maren's Weave, on one person", () => {
  it('never fails, takes them out of the Hearth, and leaves nobody to ask', () => {
    const g = onThePlain((s) => A.recordOffering(s, 'gunnel', DEFAULT_TUNING));
    const max = A.maxPower(g.store.state, DEFAULT_TUNING);
    expect(A.hearth(g.store.state)).toContain('gunnel');
    const p = g.life.people.find((q) => q.id === 'gunnel')!;
    g.walkTo(p.x, p.y, 1.5);
    const spell = { action: 'mend', target: 'object', modifier: null, anchored: false, wants: true } as const;
    expect(g.life.cast(spell, p.x, p.y)).toBe('done');
    expect(A.hearth(g.store.state)).not.toContain('gunnel');
    expect(A.maxPower(g.store.state, DEFAULT_TUNING)).toBeLessThan(max);
    expect(g.life.cast(spell, p.x, p.y)).toBe('nothing');
    g.talk('gunnel', ['Ask what they want']);
  }, 60_000);
});
