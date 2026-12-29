import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { ChapterThreeRecord, GameState } from '../state/GameState';
import { startChapterTwo } from '../systems/chapters';
import { weaveSpell } from '../systems/craft';
import { fateOf, walking } from '../systems/night';
import { speaking } from '../systems/poles';
import { footOf } from './place';
import { DT, game } from './play';
import { roads } from './walkers';

// The whole of chapter 3, from the road in to the road out, played in different
// ways with nothing handed to her (docs/chapter-3-runhem.md, step 8).

const arrive = (prepare: (s: GameState) => void = () => undefined) => {
  const g = game((store) => store.update((s) => {
    startChapterTwo(s);
    Object.assign(s, { layout: 'both', chapter: 3 });
    s.flags.weaves_taught = true;
    prepare(s);
  }));
  g.life.travel('runhem');
  return g;
};
type Game = ReturnType<typeof arrive>;
const night = (g: Game, hear: string[], wake: 'Go out' | 'Go back') => {
  g.evening(hear);
  g.answers.push(wake);
  g.life.rest('night');
};
/** Out by the last pole, and on. Returns what the chapter became. */
const leave = (g: Game): ChapterThreeRecord => {
  expect(g.store.state.flags.last_morning).toBeTruthy();
  expect(g.store.state.chapter).toBe(3);
  g.films.length = 0;
  Object.assign(g.life.signe, { x: 37.5, y: 0.8, vx: 0, vy: 0 });
  g.answers.push('Go north');
  for (let i = 0; i < 300 && g.store.state.chapter === 3; i++) g.life.update(DT, 0, -1);
  expect(g.store.state.chapter).toBe(4);
  expect(g.told.at(-1)).toBe('Chapter over');
  expect(g.films.at(-1)).toMatchObject({ picture: 'greyPlain' });
  for (const line of g.films.flatMap((b) => b.lines)) expect(line).toMatch(/^[^{}|]*[.!?”"]$/);
  g.reload();
  expect(g.store.state.chapter).toBe(4);
  return g.store.state.chapters.at(-1) as ChapterThreeRecord;
};
const page = (g: Game) => g.films.find((b) => b.picture === 'ledger')!.lines.join('\n');

describe('the whole of chapter 3', () => {
  it('asking: she listens, calls them by what they said, and is asked to stay', () => {
    const g = arrive();
    night(g, ['Nils', 'Ragna', 'Ylva'], 'Go out');
    g.call('nils', ['his feet were cold']);
    g.life.rest('morning');
    night(g, ['Ragna', 'Eskil', 'Ylva', 'Ask what she holds', 'Take her memory'], 'Go out');
    expect(g.store.state.domains).toContain('thought');
    g.call('ragna', ['stands where it stood']);
    g.call('eskil', ['comes after seven']);
    g.life.rest('morning');
    night(g, ['Hedda'], 'Go out');
    g.replies.push('Tell her');
    // She has given Tove away, and has to have her back for a moment.
    const ylva = () => g.life.walkers!.all.find((w) => w.id === 'ylva')!;
    g.walkTo(36, 46, 0.8);
    for (let i = 0; i < 900 && Math.hypot(ylva().x - g.life.signe.x, ylva().y - g.life.signe.y) > 2; i++) g.life.update(DT, ylva().x - g.life.signe.x, ylva().y - g.life.signe.y);
    expect(g.life.cast({ thought: 'remind' }, ylva().x, ylva().y)).toBe('done');
    g.call('hedda', ['Make the goat-call']);
    g.mornings.push('wait until she wakes', "I'll come back");
    g.life.rest('morning');
    expect(leave(g)).toMatchObject({ home: ['ylva', 'ragna', 'eskil', 'hedda', 'nils'], gone: ['sten'], hollowed: [], gave: ['ylva'], leaned: [], thought: 'asked', maren: 'name', stay: 'promised', vidar: 'waits' });
    expect(g.films.filter((b) => b.picture === 'hallLeft').length).toBe(2);
  });

  it('taking: she empties whoever walks, and leaves with Thought and an empty hall', () => {
    const g = arrive();
    night(g, ['Nils'], 'Go out');
    g.call('nils', ['Take everything', 'Take everything']);
    g.life.rest('morning');
    g.talk('ylva', ['Take everything', 'Take everything']);
    expect(g.store.state.domains).toContain('thought');
    night(g, [], 'Go out');
    g.call('sten', ['Take everything', 'Take everything']);
    g.life.rest('morning');
    night(g, [], 'Go out');
    g.life.rest('morning');
    const r = leave(g);
    expect(r).toMatchObject({ thought: 'taken', stay: null, home: [] });
    expect(r.hollowed).toEqual(['ylva', 'sten', 'nils']);
    expect(page(g)).toContain('You took Thought from Ylva');
  });

  it('spending: she gives them her own memories, one a night, and keeps them all', () => {
    const g = arrive();
    for (const [n, who, what] of [[1, 'nils', 'The coat'], [2, 'eskil', 'The story'], [3, 'ylva', 'The shame']] as const) {
      night(g, [], 'Go out');
      expect(g.store.state.flags.runhem_nights).toBe(n);
      g.call(who, ['memory of your own', what]);
      if (n === 3) g.mornings.push('before she wakes');
      g.life.rest('morning');
    }
    const r = leave(g);
    expect(r).toMatchObject({ burned: ['coat', 'story', 'shame'], thought: 'none', stay: 'left' });
    expect(r.home).toEqual(expect.arrayContaining(['ylva', 'eskil', 'nils']));
    expect(page(g)).toContain('The pages are blank where the coat, the story and the shame were.');
    expect(g.films.at(-1)!.coat).toBe(false);
  });

  it('preparing: she leans on people for what she needs, puts it in the poles, and sleeps', () => {
    const g = arrive();
    night(g, ['Nils', 'Hedda', 'Ylva'], 'Go out');
    g.call('nils', ['his feet were cold']);
    g.life.rest('morning');
    night(g, ['Ylva', 'Ragna', 'Eskil', 'Ask what she holds', 'Take her memory'], 'Go back');
    expect(g.store.state.npcs.eskil.gone).toBe(true);
    g.talk('hedda', ['lean on it']);
    g.life.rest('morning');
    for (const [id, says] of [[116, 'tove'], [134, 'goat_call']] as const) {
      const spell = weaveSpell({ id: says, name: says, action: 'strengthen', target: 'object', modifier: null, anchor: null, says });
      const p = footOf(g.place.things.find((o) => o.id === id)!);
      expect(g.walkTo(p.x, p.y, 1.6)).toBe(true);
      expect(g.life.cast(spell, p.x, p.y), says).toBe('done');
    }
    g.mornings.push('wait until she wakes', "isn't my place");
    night(g, [], 'Go back');
    const r = leave(g);
    expect(r).toMatchObject({ home: ['ylva', 'hedda', 'nils'], gave: ['ylva', 'hedda'], leaned: ['hedda'], maren: null, stay: 'refused' });
    // Leaned on or asked: her page says the same.
    expect(page(g)).toContain('Hedda gave you something they could not get back.');
  });

  it('nothing: she sleeps, and they go', () => {
    const g = arrive();
    for (let i = 0; i < 3; i++) night(g, [], 'Go back');
    expect(leave(g)).toMatchObject({ home: [], hollowed: [], gave: [], leaned: [], thought: 'none', burned: [], maren: null, stay: null, vidar: 'waits' });
    expect(g.films[0]!.lines[0]).toContain('The hall is empty');
  });
});

describe('a pole that calls', () => {
  /** The day before a night, with Thought, and things she has heard. */
  const day = (n: number, ...heard: string[]) => arrive((s) => {
    s.domains.push('thought');
    s.reserve = 20;
    Object.assign(s.flags, { runhem_nights: n - 1, runhem_evenings: n - 1, story_told: 'plain' });
    for (const h of heard) s.flags[`heard_${h}`] = true;
  });
  const weave = (says: string) => weaveSpell({ id: says, name: says, action: 'strengthen', target: 'object', modifier: null, anchor: null, says });
  const pole = (g: Game, id: number) => footOf(g.place.things.find((o) => o.id === id)!);
  /** Up to it, and puts this in it. */
  const put = (g: Game, id: number, says: string) => {
    const p = pole(g, id);
    Object.assign(g.life.signe, { x: p.x - 1, y: p.y + 1, vx: 0, vy: 0 });
    return g.life.cast(weave(says), p.x, p.y);
  };

  it('costs its Power, takes a road-pole and nothing else, and says one thing at a time', () => {
    const g = day(3, 'tove', 'goat_call');
    const has = () => A.availablePower(g.store.state);
    const before = has();
    expect(put(g, 120, 'tove')).toBe('done');
    expect(has()).toBe(before - DEFAULT_TUNING.callPoleCost);
    expect(g.told.at(-1)).toContain('Eat your supper');
    expect(put(g, 120, 'tove')).toBe('nothing');
    expect(put(g, 120, 'goat_call')).toBe('done');
    expect(speaking(g.store.state)).toEqual([{ id: 120, what: 'goat_call' }]);
    expect(put(g, 103, 'tove')).toBe('nothing');
    expect(g.told.at(-1)).toContain('Nobody walks north past this one');
    expect(g.life.cast(weave('tove'), g.life.signe.x - 3, g.life.signe.y)).toBe('nothing');
    expect(has()).toBe(before - 2 * DEFAULT_TUNING.callPoleCost);
  });

  it('is heard from every pole on the way north by whoever walks past it', () => {
    const g = day(3, 'tove', 'goat_call');
    g.evening([]);
    g.life.rest('night');
    for (const [first, last, road] of [[108, 125, 'ylva'], [126, 141, 'hedda']] as const) {
      const w = g.life.walkers!.all.find((q) => q.id === road)!;
      const missed: number[] = [];
      for (let id = first; id <= last; id++) {
        const p = pole(g, id);
        let near = Infinity;
        for (let d = 0; d < 60; d += 0.3) {
          const at = roads(g.place)[w.def.road].spot(d);
          near = Math.min(near, Math.hypot(at.x - p.x, at.y - p.y));
        }
        if (near > DEFAULT_TUNING.poleHeard) missed.push(id);
      }
      expect(missed).toEqual([]);
    }
  });

  it('turns the one it is meant for, given or not, without her being there; the others walk on no faster', () => {
    for (const given of [false, true]) {
      const g = day(3, 'tove');
      if (given) g.store.update((s) => A.recordOffering(s, 'ylva', DEFAULT_TUNING));
      expect(put(g, 120, 'tove')).toBe('done');
      g.evening([]);
      g.answers.push('Go out');
      g.life.rest('night');
      g.wait(30);
      expect(fateOf(g.store.state, 'ylva')).toBe('home');
      expect(g.told.some((l) => l.includes('a pole has said'))).toBe(true);
      expect(Object.keys(g.store.state.flags).some((k) => k.startsWith('hurry_'))).toBe(false);
      expect(fateOf(g.store.state, 'hedda')).toBeNull();
    }
  });

  it('works while she sleeps, if it stands ahead of them, and says nothing in the morning', () => {
    const g = day(3, 'tove', 'goat_call');
    put(g, 109, 'tove'); // Ylva is past it already
    put(g, 134, 'goat_call');
    g.evening([]);
    g.answers.push('Go back');
    g.life.rest('night');
    expect(fateOf(g.store.state, 'hedda')).toBe('home');
    expect(fateOf(g.store.state, 'ylva')).toBe('gone');
    expect(speaking(g.store.state)).toEqual([]);
  });

  it('is kept over a reload in the night', () => {
    const g = day(3, 'tove');
    put(g, 121, 'tove');
    g.evening([]);
    g.answers.push('Go out');
    g.life.rest('night');
    g.reload();
    expect(walking(g.store.state).some((w) => w.id === 'ylva')).toBe(true);
    g.wait(35);
    expect(fateOf(g.store.state, 'ylva')).toBe('home');
  });
});
