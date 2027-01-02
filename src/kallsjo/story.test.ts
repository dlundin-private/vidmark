import { describe, expect, it } from 'vitest';
import { KEEPSAKES } from '../../content/data/keepsakes';
import { TROUBLES } from '../../content/data/troubles';
import * as A from '../state/actions';
import type { ChapterFiveRecord, ChapterRecord } from '../state/GameState';
import { dayOf } from '../systems/days';
import { cityDay } from '../systems/kronvall';
import { DT, game } from './play';

// All five chapters in one sitting, from the first morning to the jetty, in
// five styles (docs/chapter-5-kronvall.md, step 8). One game each: whatever a
// chapter leaves behind is what the next one begins with.

type Game = ReturnType<typeof game>;
const records = (g: Game) => Object.fromEntries(g.store.state.chapters.map((c) => [c.chapter, c])) as Record<number, ChapterRecord>;
const burned = (g: Game) => KEEPSAKES.filter((k) => g.store.state.keepsakes[k.id].status === 'burned').map((k) => k.id);

/** Over the ice by the hermit's way, asked for or taken, and off north. */
function kallsjo(g: Game, ask: boolean): void {
  g.talk('ebbe', ask ? ['another way', 'Accept his memory'] : ['Take everything', 'Take everything']);
  g.talk('hermit', ask ? ['ice road', 'safe way across', 'Take his memory'] : ['ice road', 'Take everything', 'Take everything']);
  expect(g.walkTo(48.5, 34)).toBe(true);
  g.rest();
  expect(g.store.state.chapter).toBe(2);
  g.life.travel('jarnfors');
}
/** Sleeps until the dam has gone one way or another. Thieves that come are let be. */
function sleepInJarnfors(g: Game): void {
  for (let i = 0; i < 12 && g.store.state.chapter === 2; i++) {
    g.rest();
    for (let t = 0; t < 90 && g.life.foes; t++) {
      g.wait(1);
      if (g.store.state.wounds >= 3) g.store.returnToLastRest();
    }
  }
  expect(g.store.state.chapter).toBe(3);
  g.life.travel('runhem');
}
function night(g: Game, hear: string[], wake: 'Go out' | 'Go back'): void {
  g.evening(hear);
  g.answers.push(wake);
  g.life.rest('night');
}
function overTheMoor(g: Game): void {
  Object.assign(g.life.signe, { x: 37.5, y: 0.8, vx: 0, vy: 0 });
  g.answers.push('Go north');
  for (let i = 0; i < 300 && g.store.state.chapter === 3; i++) g.life.update(DT, 0, -1);
  expect(g.store.state.chapter).toBe(4);
  g.life.travel('graslatten');
}
function toField(g: Game, picks: string[]): void {
  while (dayOf(g.store.state) < 5) g.life.rest();
  g.replies.push(...picks);
  g.walkTo(40, 46, 1);
  g.walkTo(40, 42, 1);
  g.wait(0.3);
  overThePlain(g);
}
function overThePlain(g: Game): void {
  g.answers.push('Go on');
  expect(g.walkTo(40.5, 1.6, 0.6)).toBe(true);
  for (let i = 0; i < 40 && g.store.state.chapter === 4; i++) g.life.update(DT, 0, -1);
  expect(g.store.state.chapter).toBe(5);
  g.life.travel('kronvall');
  expect(cityDay(g.store.state)).toBe(1);
}
const sleepInTheCity = (g: Game, ...picks: string[]) => {
  g.replies.push(...picks);
  g.life.rest();
};
/** Home, when it is over, and down to the lake. Every line that was shown on the way is a whole one. */
function jetty(g: Game): ChapterFiveRecord {
  const r = g.store.state.chapters.at(-1) as ChapterFiveRecord;
  expect(r.chapter).toBe(5);
  g.reload();
  g.life.travel('spring');
  for (const f of [...g.life.spring!.folk]) g.converse(g.life.spring!.knotOf(f), [], undefined, 'the way out');
  g.look('spring_jetty', ['Sit down']);
  expect(g.store.state.flags.story_ended).toBe(true);
  for (const line of g.films.flatMap((b) => b.lines)) expect(line).toMatch(/^[^{}|]*[.!?”"]$/);
  g.reload();
  expect(g.store.state.chapters.map((c) => c.chapter)).toEqual([1, 2, 3, 4, 5]);
  return r;
}

describe('the whole story, from the first morning to the jetty', () => {
  it('asking: what was given to her is enough for the last thing she asks', () => {
    const g = game();
    kallsjo(g, true);
    g.talk('gudmund', ['Ask if the dam is safe', 'Leave']);
    g.look('place_gallery');
    g.look('place_tally_sticks');
    g.talk('gudmund', ['Tell him what the dam is saying', 'Leave']);
    sleepInJarnfors(g);
    night(g, ['Nils', 'Ragna', 'Ylva'], 'Go out');
    g.call('nils', ['his feet were cold']);
    g.life.rest('morning');
    night(g, ['Ragna', 'Eskil', 'Ylva', 'Ask what she holds', 'Take her memory'], 'Go back');
    night(g, [], 'Go back');
    overTheMoor(g);
    // Slowly, two a day, and the names that come of it.
    const slow = (id: 'roof' | 'ewe' | 'well' | 'letter') => {
      g.folk(id, ['(half the day)']);
      g.folk(id, ['']);
    };
    slow('roof');
    slow('ewe');
    g.look('rank_anders');
    g.look('rank_olof');
    g.life.rest();
    slow('well');
    slow('letter');
    for (const rank of ['rank_bjorn', 'rank_tore', 'rank_erik', 'rank_germund']) g.look(rank);
    g.talk('gunnel', ['Ask why']);
    g.talk('birger', ['who the coat']);
    toField(g, ['Say the names']);
    g.folk('lilja', ['come to take her home', 'what it cost']);
    sleepInTheCity(g);
    sleepInTheCity(g);
    g.throne.ending = 'Ask';
    g.toTheDoors('stand');
    expect(records(g)[4]).toMatchObject({ field: 'shared' });
    const r = jetty(g);
    expect(r.hollowed).toEqual([]);
    expect(r.gave).toEqual(expect.arrayContaining(['ebbe', 'hermit', 'ylva']));
    expect(['given', 'shared']).toContain(r.ending);
    expect(r.lilja).toBe('angry');
  }, 120_000);

  it('taking: she has every domain, and nobody to ask', () => {
    const g = game();
    kallsjo(g, false);
    g.talk('gudmund', ['Take everything', 'Take everything']);
    sleepInJarnfors(g);
    night(g, ['Nils'], 'Go out');
    g.call('nils', ['Take everything', 'Take everything']);
    g.life.rest('morning');
    g.talk('ylva', ['Take everything', 'Take everything']);
    night(g, [], 'Go back');
    night(g, [], 'Go back');
    overTheMoor(g);
    g.talk('marta', ['Take everything', 'Take everything']);
    toField(g, ['Give the middle rows', 'Östanrad']);
    sleepInTheCity(g);
    sleepInTheCity(g);
    g.throne.ending = 'Let her end';
    g.toTheDoors('tear');
    expect(g.throne.offered).not.toContain('Ask her to give it all back');
    const r = jetty(g);
    expect(r).toMatchObject({ ending: 'ended', door: 'force', gave: [] });
    expect(r.hollowed.length).toBeGreaterThanOrEqual(6);
    expect(g.store.state.domains).toEqual(expect.arrayContaining(['craft', 'kin', 'thought']));
  }, 120_000);

  it('spending: what she pays with is her own, and there is little left to answer with', () => {
    const g = game();
    kallsjo(g, true);
    sleepInJarnfors(g);
    for (const [who, what] of [['nils', 'The coat'], ['eskil', 'The story'], ['ylva', 'The shame']] as const) {
      night(g, [], 'Go out');
      g.call(who, ['memory of your own', what]);
      g.life.rest('morning');
    }
    overTheMoor(g);
    toField(g, ['Stand between', 'The swim', 'Why you left']);
    expect(burned(g)).toEqual(expect.arrayContaining(['coat', 'story', 'shame', 'swim']));
    // She doesn't know who the girl is, nor why she has come all this way.
    g.folk('lilja', ['Say no']);
    sleepInTheCity(g);
    sleepInTheCity(g);
    g.toTheDoors('stand');
    expect(g.throne.offered).not.toContain('Ask her to give it all back');
    expect(jetty(g)).toMatchObject({ ending: 'walked', lilja: 'stays', hollowed: [] });
  }, 120_000);

  it('compelling: everyone is so glad, and Lilja asks if she wants her to swim', () => {
    const g = game();
    kallsjo(g, true);
    sleepInJarnfors(g);
    night(g, ['Nils', 'Ragna', 'Ylva'], 'Go out');
    g.call('nils', ['his feet were cold']);
    g.life.rest('morning');
    night(g, ['Ragna', 'Eskil', 'Ylva', 'Ask what she holds', 'Take her memory'], 'Go back');
    night(g, [], 'Go back');
    overTheMoor(g);
    g.talk('marta', ['Take a turn', 'Ask what she holds', 'Take her memory']);
    g.life.rest();
    while (dayOf(g.store.state) < 4) {
      for (const q of TROUBLES.filter((t) => t.day === dayOf(g.store.state))) if (A.availablePower(g.store.state) > 0) g.folk(q.id, ['(1 Power)']);
      g.life.rest();
    }
    toField(g, ['Reach into all', 'Say nothing']);
    expect(records(g)[4]).toMatchObject({ field: 'thankful' });
    g.folk('lilja', ['come to take her home', 'Make her want']);
    sleepInTheCity(g);
    sleepInTheCity(g, 'Say yes');
    g.toTheDoors('go');
    const r = jetty(g);
    expect(r).toMatchObject({ lilja: 'wants', door: 'yes', arms: 0 });
    expect(r.wants.length).toBeGreaterThan(3);
    expect(g.life.spring!.folk.find((f) => f.id === 'lilja')!.swims).toBe(false);
  }, 120_000);

  it('doing nothing: it all goes on without her, and she gets home', () => {
    const g = game();
    kallsjo(g, true); // the road north is the one thing nobody else can open
    sleepInJarnfors(g);
    for (let i = 0; i < 3; i++) night(g, [], 'Go back');
    overTheMoor(g);
    for (let i = 0; i < 5; i++) g.life.rest();
    overThePlain(g);
    for (let i = 0; i < 3; i++) sleepInTheCity(g);
    expect(records(g)).toMatchObject({ 2: { dam: 'broken' }, 3: { home: [] }, 4: { field: 'war' } });
    expect(jetty(g)).toMatchObject({ ending: 'ended', answered: false, lilja: 'left' });
  }, 120_000);
});
