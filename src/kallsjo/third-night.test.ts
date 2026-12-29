import { describe, expect, it } from 'vitest';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import type { WalkerId } from '../../content/data/walkers';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { startChapterTwo } from '../systems/chapters';
import { plainSpell } from '../systems/craft';
import { fateOf, FLAG_RUNHEM_NIGHT, nightsOver, turned, walking } from '../systems/night';
import { FLAG_VIDAR_HOME, FLAG_WARDENS, lanternsOut } from '../systems/wardens';
import { isNight } from './light';
import { DT, game } from './play';

// The third night, the wardens at the north mark, and the last morning
// (docs/chapter-3-runhem.md, step 7), played without a screen.

type Change = (s: GameState) => void;
const mind: Change = (s) => { s.domains.push('thought'); s.reserve = 20; };
const heardIt = (...ids: string[]): Change => (s) => ids.forEach((id) => (s.flags[`heard_${id}`] = true));

/** Runhem, on the day before one of its nights. */
const day = (night: number, ...prepare: Change[]) => {
  const g = game((store) => store.update((s) => {
    startChapterTwo(s);
    Object.assign(s, { layout: 'both', chapter: 3 });
    Object.assign(s.flags, { runhem_nights: night - 1, runhem_evenings: night - 1, story_told: 'plain' });
    prepare.forEach((p) => p(s));
  }));
  g.life.travel('runhem');
  return g;
};
/** And out in it. */
const out = (night: number, ...prepare: Change[]) => {
  const g = day(night, ...prepare);
  g.evening([]);
  g.answers.push('Go out');
  g.life.rest('night');
  return g;
};
type Game = ReturnType<typeof day>;
const fate = (g: Game, id: WalkerId) => fateOf(g.store.state, id);
const walker = (g: Game, id: WalkerId) => g.life.walkers!.all.find((w) => w.id === id)!;
/** Puts her down somewhere, as if she had walked there. */
const stand = (g: Game, x: number, y: number) => Object.assign(g.life.signe, { x, y, vx: 0, vy: 0 });
const beside = (g: Game, id: WalkerId) => stand(g, walker(g, id).x + 1, walker(g, id).y + 1);

describe('the third night', () => {
  it('has Ylva on the road, and Hedda on the other, and nobody who has come home before', () => {
    const g = out(3, (s) => { s.flags.walk_nils = s.flags.walk_ragna = 'home'; });
    expect(walking(g.store.state).map((w) => w.id)).toEqual(['ylva', 'hedda', 'neighbour3']);
    expect(out(3, (s) => { s.flags.dam_outcome = 'broken'; }).life.walkers!.all.length).toBe(4);
  });

  it('can be won by what they said themselves: supper, and two notes', () => {
    const g = out(3, heardIt('tove', 'goat_call'));
    g.call('ylva', ['Eat your supper']);
    expect(fate(g, 'ylva')).toBe('home');
    g.call('hedda', ['Make the goat-call']);
    expect(fate(g, 'hedda')).toBe('home');
  });

  it("needs only Tove's name, if Eskil has said it", () => {
    const g = out(3, (s) => A.remember(s, 'eskil', 'tove'));
    g.call('ylva', ['Tove']);
    expect(fate(g, 'ylva')).toBe('home');
  });

  it('cannot call her with what she has given away, but can give it back for a moment', () => {
    const g = out(3, mind, heardIt('tove'), (s) => A.recordOffering(s, 'ylva', DEFAULT_TUNING));
    g.call('ylva', ['Eat your supper']);
    expect(fate(g, 'ylva')).toBeNull();
    beside(g, 'ylva');
    const w = walker(g, 'ylva');
    expect(g.life.cast({ thought: 'remind' }, w.x, w.y)).toBe('done');
    expect(g.told.at(-1)).toContain('looking for Tove');
    expect(fate(g, 'ylva')).toBe('home');
  });

  it('lets her lean on Ylva, or tell her about the coat', () => {
    const lean = out(3, mind);
    lean.call('ylva', ['lean on it']);
    expect(fate(lean, 'ylva')).toBe('home');
    const coat = out(3);
    coat.call('ylva', ['memory of your own', 'The coat']);
    expect(fate(coat, 'ylva')).toBe('home');
    expect(coat.store.state.keepsakes.coat.status).toBe('burned');
  });

  it('has Eskil walk instead if she is empty, home before or not, and nobody if he is gone', () => {
    const empty: Change = (s) => A.recordHollowing(s, 'ylva', DEFAULT_TUNING);
    const g = out(3, empty, heardIt('count'), (s) => { s.flags.walk_eskil = 'home'; });
    expect(walking(g.store.state).map((w) => w.id)).toEqual(['eskil_last', 'hedda', 'neighbour3']);
    g.call('eskil_last', ['Call to them', 'comes after seven']);
    expect(fate(g, 'eskil_last')).toBe('home');
    expect(g.store.state.impressions.eskil).toContain('maren');
    const none = out(3, empty, (s) => { s.npcs.eskil.gone = true; });
    expect(walking(none.store.state).map((w) => w.id)).toEqual(['hedda', 'neighbour3']);
  });
});

describe('the one who speaks through them', () => {
  it.each([['Tell her', 'name'], ['Say nothing', 'nothing'], ['Ask what she is called', 'asked']])('asks once, and can be answered: %s', (answer, told) => {
    const g = out(3);
    g.replies.push(answer);
    beside(g, 'ylva');
    expect(g.store.state.flags.maren_spoke).toBeUndefined();
    g.wait(0.1);
    expect(g.store.state.flags.maren_told).toBe(told);
    expect(fate(g, 'ylva')).toBeNull();
    // The second time it is only Ylva.
    g.replies.push('This would throw');
    beside(g, 'ylva');
    g.wait(1);
    expect(g.replies.length).toBe(1);
    g.reload();
    beside(g, 'ylva');
    g.wait(0.1);
    expect(g.replies.length).toBe(1);
  });

  it('says nothing on the second night, or through anyone else', () => {
    const g = out(2);
    beside(g, 'ragna');
    g.wait(0.2);
    expect(g.store.state.flags.maren_spoke).toBeUndefined();
  });
});

describe('the wardens at the north mark', () => {
  /** Ragna or Ylva nearly there, and Signe beside her. */
  const caught = (night: 2 | 3, ...prepare: Change[]) => {
    const g = out(night, ...prepare, (s) => { s.flags.maren_spoke = true; });
    const id = night === 2 ? 'ragna' : 'ylva';
    const w = walker(g, id);
    w.d += 1000;
    g.life.walkers!.update(0.001);
    return { g, id, w } as const;
  };
  const near = (night: 2 | 3, ...prepare: Change[]) => {
    const g = out(night, ...prepare, (s) => { s.flags.maren_spoke = true; });
    const id = night === 2 ? ('ragna' as const) : ('ylva' as const);
    while (Math.hypot(walker(g, id).x - 37, walker(g, id).y - 9) > 6) g.life.walkers!.update(DT);
    beside(g, id);
    g.life.update(DT, 0, 0);
    return g;
  };

  it('are there from the second night, and stop her from taking anyone by the sleeve', () => {
    const first = out(1);
    first.wait(0.1);
    expect(first.place.people.length).toBe(4); // Vidar and three who walk
    for (const night of [2, 3] as const) {
      const g = near(night);
      expect(g.life.foes).toMatchObject({ kind: 'warden', hunting: true });
      expect(g.life.foes!.all.length).toBe(3);
      expect(g.life.subject()?.kind).not.toBe('call');
      expect(g.life.hunted).toBe(true);
    }
  });

  it('leave her alone while she keeps away from the sled, and do not follow her', () => {
    const g = out(2);
    beside(g, 'ragna');
    g.wait(0.1);
    expect(g.life.foes).toBeNull();
    const h = near(2);
    stand(h, 43, 32);
    h.wait(0.1);
    expect(h.life.foes).toBeNull();
    expect(h.told.at(-1)).toContain('They let you go');
  });

  it('hurt her if she stands still, and are done when two of them are', () => {
    const g = near(2);
    const { wounds } = g.store.state;
    g.wait(12);
    expect(g.store.state.wounds).toBeGreaterThan(wounds);
    const h = near(2);
    const { foes } = h.life;
    for (const f of foes!.all.filter((q) => q.id > 0)) for (let i = 0; i < DEFAULT_TUNING.wolfHitsToFlee; i++) foes!.strike(f, 1, 0);
    expect(foes!.hunting).toBe(false);
    expect(foes!.all[0]!.state).toBe('yield');
    expect(h.store.state.flags[FLAG_WARDENS]).toBe('beaten');
  });

  it('can be beaten with a sled that sits down in the snow, and by giving one of them back what he was', () => {
    const g = near(3, mind);
    stand(g, 34.5, 13.5);
    expect(g.life.cast(plainSpell('weaken', 'object'), 33, 8.5)).toBe('done');
    expect(g.told.at(-1)).toContain('The runners give');
    expect(g.life.foes!.hunting).toBe(true);
    const vidar = g.life.foes!.all.find((f) => f.id === 0)!;
    stand(g, vidar.x + 1.5, vidar.y + 1);
    g.answers.push('Let him go');
    expect(g.life.cast({ thought: 'remind' }, vidar.x, vidar.y)).toBe('done');
    expect(g.life.foes!.hunting).toBe(false);
    g.wait(0.1);
    expect(g.store.state.npcs.vidar.gone).toBe(true);
    g.wait(15);
    expect(g.life.foes).toBeNull();
  });

  it('are two if she has been at the sled by day, and none if every lantern is out', () => {
    const g = day(2);
    stand(g, 34.5, 13.5);
    expect(g.life.cast(plainSpell('weaken', 'object'), 33, 8.5)).toBe('done');
    g.evening([]);
    g.life.rest('night');
    while (Math.hypot(walker(g, 'ragna').x - 37, walker(g, 'ragna').y - 9) > 6) g.life.walkers!.update(DT);
    beside(g, 'ragna');
    g.life.update(DT, 0, 0);
    expect(g.life.foes!.all.length).toBe(2);

    const h = day(2, (s) => { s.reserve = 9; }, heardIt('line'));
    for (const [x, y] of [[34.5, 10.5], [40.5, 10.5], [31.5, 7.5]] as const) {
      stand(h, x + 0.5, y + 2.5);
      expect(h.life.cast(plainSpell('weaken', 'object'), x, y)).toBe('done');
    }
    expect(lanternsOut(h.store.state)).toBe(true);
    h.evening([]);
    h.life.rest('night');
    expect(lanternsOut(h.store.state)).toBe(true);
    stand(h, 37.5, 14);
    h.wait(60);
    // They have come all the way, and stand there. They can still be told where they live.
    expect(fate(h, 'ragna')).toBeNull();
    expect(h.told.some((l) => l.includes('where the lanterns should be'))).toBe(true);
    expect(h.life.foes).toBeNull();
    h.call('ragna', ['stands where it stood']);
    expect(fate(h, 'ragna')).toBe('home');
    // But nobody is saved by the dark alone.
    h.life.rest('morning');
    expect(fate(h, 'sten')).toBe('gone');
    expect(lanternsOut(h.store.state)).toBe(false);
  });

  it.each([['Let him go', false], ['Ask him for something', false], ['no stone', true], ['Take everything', false]] as const)('leave Vidar on his knees, for her to decide: %s', (choice, home) => {
    const g = near(2, heardIt('names'));
    g.answers.push(choice);
    for (const f of g.life.foes!.all.filter((q) => q.id > 0)) g.life.foes!.quit(f);
    g.wait(0.1);
    const { npcs, flags, reserve } = g.store.state;
    expect(!!flags[FLAG_VIDAR_HOME]).toBe(home);
    expect(!!npcs.vidar.gone).toBe(!home);
    expect(npcs.vidar.offered).toBe(choice === 'Ask him for something');
    expect(npcs.vidar.hollowed).toBe(choice === 'Take everything');
    expect(reserve).toBe(choice === 'Take everything' ? DEFAULT_TUNING.hollowingReserve : 0);
    // Whoever comes up now is not taken.
    g.wait(40);
    expect(walking(g.store.state).length).toBeGreaterThan(0);
  });

  it('ask again after a reload, if she never said what was to become of him', () => {
    const g = near(2);
    for (const f of g.life.foes!.all.filter((q) => q.id > 0)) g.life.foes!.quit(f);
    g.reload();
    g.answers.push('Ask him');
    g.wait(0.1);
    expect(g.store.state.npcs.vidar.offered).toBe(true);
  });

  it('go home, or away, if Vidar is called by the name Sten says', () => {
    const g = out(2, heardIt('names'));
    stand(g, 35.5, 14);
    g.talk('vidar', ['no stone']);
    const { state } = g.store;
    expect(state.flags[FLAG_WARDENS]).toBe('called');
    g.wait(1);
    expect(g.life.walkers!.all.filter((w) => w.state === 'home').map((w) => w.id).sort()).toEqual(['vidar', 'warden1', 'warden2']);
    expect(g.place.people.some((p) => 'id' in p && p.id === 'vidar' && !('def' in p))).toBe(false);
    g.life.rest('morning');
    // By day he stands by the hall, at once, and after a reload.
    const vidar = () => g.life.people.find((p) => p.id === 'vidar')!;
    g.wait(0.1);
    expect(vidar().y).toBeGreaterThan(60);
    g.reload();
    g.wait(0.1);
    expect(vidar().y).toBeGreaterThan(60);
    g.talk('vidar', ['what he has left']);
    expect(g.store.state.npcs.vidar.offered).toBe(true);
    // And nobody is by the sled the night after.
    g.evening([]);
    g.life.rest('night');
    expect(walking(g.store.state).some((w) => w.id === 'ylva')).toBe(true);
    g.wait(0.2);
    expect(g.place.people.some((p) => 'look' in p && p.look === 'warden')).toBe(false);
  });

  it('cannot be called by someone who has not listened to Sten', () => {
    const g = out(2);
    stand(g, 35.5, 14);
    expect(() => g.talk('vidar', ['no stone'])).toThrow('No "no stone"');
  });

  it('take whoever gets there while they stand', () => {
    const { g, id } = caught(2);
    expect(fate(g, id)).toBe('gone');
  });
});

describe('the last morning', () => {
  const morning = (say: string[], ...prepare: Change[]) => {
    const g = out(3, ...prepare);
    g.store.update((s) => walking(s).forEach((w) => turned(s, w.id)));
    g.mornings.push(...say);
    g.life.rest('morning');
    return g;
  };

  it.each([
    [['wait until she wakes', "I'll come back"], 'promised'],
    [['wait until she wakes', "isn't my place"], 'refused'],
    [['before she wakes'], 'left'],
  ])('can be answered in three ways: %j', (say, stay) => {
    for (const given of [false, true]) {
      const g = morning(say, (s) => { if (given) A.recordOffering(s, 'ylva', DEFAULT_TUNING); });
      const { flags, promises } = g.store.state;
      expect(flags.ylva_stay).toBe(stay);
      expect(flags.last_morning).toBe('seen');
      expect(promises.some((p) => p.id === 'back_to_runhem' && p.kept === null)).toBe(stay === 'promised');
      expect(nightsOver(g.store.state)).toBe(true);
      expect(g.life.beforeRest).toContain('the road north is open');
      g.talk('ylva');
    }
  });

  it('is an empty hall if she called nobody home, and the road north is open all the same', () => {
    const all: Change = (s) => { for (const id of ['nils', 'ragna', 'eskil', 'sten'] as const) s.npcs[id].gone = true; };
    const g = day(3, all);
    g.evening([]);
    g.answers.push('Go back to sleep');
    g.life.rest('night');
    expect(isNight(g.store.state)).toBe(false);
    const { state } = g.store;
    expect(state.npcs.ylva.gone && state.npcs.hedda.gone).toBe(true);
    expect(state.flags.last_morning).toBe('empty');
    expect(state.flags.ylva_stay).toBeUndefined();
    stand(g, 37.5, 0.8);
    g.answers.push('Not yet');
    for (let i = 0; i < 20; i++) g.life.update(DT, 0, -1);
    expect(g.told.at(-1)).toContain('nothing to stop you');
    expect(state.chapter).toBe(3);
  });

  it('comes to someone everybody saw, with a bowl on the step and no question', () => {
    const g = morning([], (s) => { A.recordHollowing(s, 'sten', DEFAULT_TUNING); A.seenHollowing(s, 'sten', 'ylva'); });
    expect(g.store.state.flags.ylva_stay).toBe('step');
  });

  it('takes a game that was kept after the second night on to the third', () => {
    const g = day(3, (s) => { s.flags.runhem_evenings = 3; });
    expect(g.life.canSit).toBe(false);
    expect(g.life.beforeRest).toContain('one night left');
    g.answers.push('Go out');
    g.life.rest('night');
    expect(g.store.state.flags[FLAG_RUNHEM_NIGHT]).toBe(true);
    expect(walking(g.store.state).length).toBe(3);
  });
});
