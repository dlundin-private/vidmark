import { describe, expect, it } from 'vitest';
import { KEEPSAKES } from '../../content/data/keepsakes';
import type { NpcId } from '../../content/data/npcs';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { ChapterFiveRecord, ChapterFourRecord, ChapterTwoRecord, GameState } from '../state/GameState';
import { came, cityDay, emptied } from '../systems/kronvall';
import { quartersDark } from '../systems/quarters';
import { Crowd } from './crowd';
import { game } from './play';

// Chapter 5 from the gate of Kronvall to how it ends, played in several ways
// (docs/chapter-5-kronvall.md, steps 2 to 7).

type Game = ReturnType<typeof game>;
const give = (s: GameState, ...ids: NpcId[]): void => ids.forEach((id) => A.recordOffering(s, id, DEFAULT_TUNING));
const empty = (s: GameState, ...ids: NpcId[]) => ids.forEach((id) => (s.npcs[id].hollowed = true));
const four = (field: ChapterFourRecord['field']) => ({ chapter: 4, field, fallen: 0, wants: [], quick: [], burned: [] }) as unknown as ChapterFourRecord;
const two = (dam: ChapterTwoRecord['dam'], arnSafe = true) => ({ chapter: 2, dam, arnSafe, knut: 'spared', burned: [] }) as unknown as ChapterTwoRecord;

function inCity(before: (s: GameState) => void = () => undefined, domains: GameState['domains'] = ['craft', 'kin', 'thought']): Game {
  const g = game((store) => {
    store.newGame();
    store.update((s) => {
      s.map = 'graslatten';
      s.chapter = 5;
      s.domains = [...domains];
      s.flags.intro_seen = true;
      s.keepsakes.whyYouLeft.formed = true;
      A.addReserve(s, 20);
      before(s);
    });
  });
  g.life.travel('kronvall');
  return g;
}
const sleep = (g: Game, ...picks: string[]) => {
  g.replies.push(...picks);
  g.life.rest();
};
const toThirdDay = (g: Game) => {
  while (cityDay(g.store.state) < 3) sleep(g);
};
const lastRecord = (g: Game) => g.store.state.chapters.at(-1) as ChapterFiveRecord;
/** Everything that somebody who asked, and was given, would have with them. */
const asked = (s: GameState) => {
  give(s, 'ebbe', 'hermit', 'gerda', 'gudmund', 'ylva', 'ragna');
  s.chapters.push(two('knit'), four('shared'));
  Object.assign(s.flags, { dam_outcome: 'knit', vidar_home: true, said_jon: true, knows_jon: true, field_told: 'name' });
};
const burnAll = (s: GameState) => {
  for (const k of KEEPSAKES) s.keepsakes[k.id].status = 'burned';
};

describe('the people of Kronvall', () => {
  it.each([
    ['asked', asked],
    ['took', (s: GameState) => empty(s, 'ebbe', 'gerda', 'hermit', 'edda', 'brita', 'ylva', 'lilja')],
    ['lost the field, let them walk, and compelled', (s: GameState) => {
      s.chapters.push(two('broken', false), four('east'));
      s.npcs.birger.gone = true;
      for (const id of ['ylva', 'ragna', 'eskil', 'sten', 'hedda', 'nils', 'vidar'] as const) s.npcs[id].gone = true;
      for (const id of ['marta', 'elof', 'tyra'] as const) s.npcs[id].wants = true;
      burnAll(s);
    }],
  ] as const)('stand where one can walk to them, and have a first conversation, each of the three days: %s', (_, before) => {
    const g = inCity(before);
    for (let day = 1; day <= 3; day++) {
      const folk = g.life.town!.folk;
      expect(new Set(folk.map((f) => f.id)).size).toBe(folk.length);
      for (const f of folk) {
        const near = folk.filter((q) => q !== f && Math.hypot(q.x - f.x, q.y - f.y) < 0.9);
        expect(near.map((q) => `${f.id} on ${q.id}`)).toEqual([]);
        // On the last evening those who stand before the doors would have her before she got there.
        if (day < 3 || f.y > 17) expect(g.walkTo(f.x, f.y, 1.6), `${f.id}, day ${day}`).toBe(true);
        g.converse(g.life.town!.knotOf(f), [], () => undefined, 'the way out');
      }
      if (day < 3) sleep(g);
    }
  }, 120_000);

  it('say who they are in the shape the journal keeps', () => {
    const g = inCity();
    g.folk('alma', ['what she is doing', 'going to give', 'gate is open', 'hear about the mitten']);
    expect(g.store.state.impressions.alma).toEqual(['met', 'why', 'boy', 'home']);
    expect(g.outcome('blue-mitten')).toBe('kept');
    expect(g.store.state.npcs.alma.offered).toBe(false);
  });

  it('can be got on their feet for a day, one at a time, and sit down again by the next', () => {
    const g = inCity();
    sleep(g);
    expect(g.life.town!.folk.find((f) => f.id === 'soup')!.sits).toBe(true);
    const before = A.availablePower(g.store.state);
    g.folk('soup', ['Wake']);
    expect(g.life.town!.folk.find((f) => f.id === 'soup')!.sits).toBe(false);
    expect(A.availablePower(g.store.state)).toBe(before - DEFAULT_TUNING.wakeCost);
    sleep(g);
    expect(g.life.town!.folk.find((f) => f.id === 'soup')!.sits).toBe(true);
  });
});

describe('the three evenings', () => {
  it('can be slept through: on the third she asks for the last time, and then it ends', () => {
    const g = inCity();
    expect(quartersDark(g.store.state)).toBe(0);
    sleep(g);
    expect([cityDay(g.store.state), quartersDark(g.store.state)]).toEqual([2, 1]);
    sleep(g);
    expect(g.heard).toEqual(['maren_asks']);
    expect([cityDay(g.store.state), quartersDark(g.store.state)]).toEqual([3, 2]);
    sleep(g);
    expect(g.heard).toEqual(['maren_asks', 'last_asking']);
    expect(lastRecord(g)).toMatchObject({ ending: 'ended', answered: false, good: 0, door: null, lilja: 'left' });
    expect(g.store.state.chapter).toBe(6);
  });

  it('give her what she lacks, if she takes it, and ask nothing for it', () => {
    const g = inCity(undefined, ['craft']);
    sleep(g);
    sleep(g, "don't know how", 'Take it', 'Say yes');
    expect(g.store.state.domains).toEqual(['craft', 'kin', 'thought']);
    expect(g.store.state.flags.kron_yes).toBe(true);
  });

  it('let her get up after all, when she is asked the last time', () => {
    const g = inCity();
    toThirdDay(g);
    sleep(g, 'Get up');
    expect(g.heard.at(-1)).toBe('last_meeting');
    expect(lastRecord(g)).toMatchObject({ ending: 'walked', door: 'asked' });
  });

  it('begin at the first for a game that was here before there was anybody in the city', () => {
    const g = game((store) => {
      store.newGame();
      store.update((s) => {
        s.map = 'kronvall';
        s.chapter = 5;
        s.flags.intro_seen = true;
        s.flags.arrived_kronvall = true;
        s.flags.kron_quarters_dark = 3;
      });
    });
    expect([cityDay(g.store.state), quartersDark(g.store.state)]).toEqual([1, 0]);
  });
});

describe('Lilja', () => {
  const ways: [string, (s: GameState) => void, string[], string][] = [
    ['reminded', () => undefined, ['come to take her home', 'Remind her'], 'reminded'],
    ['told what it cost', () => undefined, ['come to take her home', 'what it cost'], 'angry'],
    ['made to want it', () => undefined, ['come to take her home', 'Make her want'], 'wants'],
    ['let stay', () => undefined, ['come to take her home', 'may stay', 'Let her stay'], 'stays'],
    ['a girl among the others', (s) => (s.keepsakes.swim.status = 'burned'), ['Say that somebody asked'], 'follows'],
    ['a girl among the others, and told no', (s) => (s.keepsakes.swim.status = 'burned'), ['Say no'], 'stays'],
  ];
  it.each(ways)('can be %s', (_, before, picks, choice) => {
    const g = inCity((s) => {
      if (choice === 'reminded') {
        A.makePromise(s, 'lilja_ice', 'lilja');
        A.keepPromise(s, 'lilja_ice');
      } else before(s);
    });
    g.folk('lilja', picks);
    expect(g.store.state.flags.lilja_choice).toBe(choice);
    expect(g.outcome('whose-wish')).toBe(choice);
    // And there is something to say to her afterwards, on each of the days.
    g.folk('lilja', []);
    toThirdDay(g);
    g.folk('lilja', []);
  });

  it('is a Hollow by the stove if she was emptied', () => {
    const g = inCity((s) => empty(s, 'lilja'));
    g.folk('lilja', ['Sit with her']);
    expect(g.outcome('whose-wish')).toBe('hollowed');
  });

  it("isn't reminded by a promise that was broken, unless Ebbe has had a word with her", () => {
    const g = inCity((s) => {
      A.makePromise(s, 'lilja_ice', 'lilja');
      give(s, 'ebbe');
    });
    g.folk('lilja', ['come to take her home', 'promised her the ice', 'Remind her']);
    expect(g.store.state.flags.lilja_choice).toBeUndefined();
    sleep(g);
    expect(came(g.store.state)).toEqual(['ebbe']);
    g.folk('ebbe', []);
    g.folk('lilja', ['Remind her']);
    expect(g.store.state.flags.lilja_choice).toBe('reminded');
  });
});

it('Tove is told how she laughed, by the only one who knows', () => {
  const g = inCity((s) => {
    give(s, 'ylva');
    A.makePromise(s, 'tell_tove', 'ylva');
  });
  g.folk('tove', ['only a story', 'how she laughed']);
  expect(A.promiseKept(g.store.state, 'tell_tove')).toBe(true);
  expect(g.outcome('only-a-story')).toBe('laugh');
  sleep(g);
  expect(g.life.town!.folk.find((f) => f.id === 'tove')!.sits).toBe(false);
});

describe('those who come for her sake', () => {
  it('are at most six, and nobody if she has nobody', () => {
    const g = inCity(asked);
    sleep(g);
    expect(came(g.store.state)).toEqual(['ansgar', 'hermit', 'gudmund', 'vidar', 'gunnel', 'birger']);
    const alone = inCity();
    sleep(alone);
    expect(came(alone.store.state)).toEqual([]);
  });
  const ways: [NpcId, (s: GameState) => void, string, string][] = [
    ['hermit', (s: GameState) => give(s, 'hermit'), 'Go the way', 'hermit'],
    ['gudmund', (s: GameState) => give(s, 'gudmund'), 'at the back', 'mason'],
    ['knut', (s: GameState) => void s.chapters.push(two('knit')), 'at the back', 'mason'],
    ['vidar', (s: GameState) => void (s.flags.vidar_home = true), 'go first', 'warden'],
    ['ragna', (s: GameState) => give(s, 'ragna'), 'read it', 'law'],
    ['birger', (s: GameState) => void s.chapters.push(four('held')), 'in between', 'held'],
    ['tyra', (s: GameState) => give(s, 'tyra'), 'her hand', 'child'],
  ];
  it.each(ways)('%s gets her in, past everyone', (who, before, pick, door) => {
    const g = inCity(before);
    sleep(g);
    g.folk(who, []);
    sleep(g);
    g.folk(who, [pick]);
    expect(lastRecord(g)).toMatchObject({ door, ending: 'walked', arms: 0 });
  });
});

describe('the doors of the hall', () => {
  it('are passed by standing still and saying what she wants', () => {
    const g = inCity();
    toThirdDay(g);
    g.toTheDoors('stand');
    expect(quartersDark(g.store.state)).toBe(3);
    expect(lastRecord(g)).toMatchObject({ door: 'patience', arms: 0 });
  });
  it('are passed by force, and it is their arms that it costs', () => {
    const g = inCity();
    toThirdDay(g);
    const wounds = g.store.state.wounds;
    g.toTheDoors('tear');
    expect(lastRecord(g).door).toBe('force');
    expect(lastRecord(g).arms).toBeGreaterThan(0);
    expect(g.store.state.wounds).toEqual(wounds);
  });
  it('open by themselves if she has said yes, and nobody lays a hand on her', () => {
    const g = inCity();
    sleep(g);
    sleep(g, 'Say yes');
    g.toTheDoors('go');
    expect(lastRecord(g)).toMatchObject({ door: 'yes', arms: 0 });
  });
  it('can be given up: she is carried to bed, and the third time it is over', () => {
    const g = inCity();
    toThirdDay(g);
    for (let i = 1; i <= 3; i++) {
      g.toTheDoors('go');
      expect(g.store.state.flags.kron_carried).toBe(i);
    }
    expect(lastRecord(g)).toMatchObject({ ending: 'ended', answered: false });
  });
  it('have hands that carry her off if she only pushes on', () => {
    const crowd = new Crowd({ x: 28.5, y: 9 }, () => DEFAULT_TUNING, false);
    const signe = { x: 28.5, y: 13 };
    for (let t = 0; t < 12 && !crowd.carries; t += 1 / 30) crowd.update(1 / 30, signe, true);
    expect(crowd.carries).toBe(true);
    expect(crowd.pace).toBeLessThan(0.4);
  });
});

/** Straight to the throne, and how she wants it to end. */
function meet(ending: string, before?: (s: GameState) => void, silent = false, domains?: GameState['domains']): Game {
  const g = inCity(before, domains);
  toThirdDay(g);
  Object.assign(g.throne, { ending, silent });
  sleep(g, 'Get up');
  return g;
}

describe('the last meeting', () => {
  it('has an answer to each of her five reasons, for somebody who has kept everything', () => {
    const g = meet('give it all back', asked);
    expect(g.throne.answered).toEqual(["Father's story", 'The swim', 'The coat', 'The shame', 'Say his name']);
    expect(lastRecord(g)).toMatchObject({ ending: 'given', good: 5, jon: true });
    expect(g.throne.offered.some((o) => o.startsWith('…'))).toBe(false);
  });
  it('has none for somebody who has burned it all, and three ways out of it', () => {
    const g = meet('Let her end', burnAll);
    expect(g.throne.answered).toEqual([]);
    expect(g.throne.offered).toEqual(expect.arrayContaining(['Let her end', 'Take her place', 'Walk away']));
    expect(g.throne.offered.some((o) => /back|hold it/.test(o))).toBe(false);
    expect(lastRecord(g).good).toBe(0);
  });
  it('shows a heavy taker two things that she cannot get hold of, and three that she can', () => {
    const g = meet('Take her place', (s) => empty(s, 'ebbe', 'gerda', 'hermit', 'edda', 'brita'));
    expect(emptied(g.store.state).length).toBe(5);
    expect(g.throne.offered.filter((o) => o.startsWith('…')).length).toBe(2);
    expect(g.throne.offered.filter((o) => /^(Let|Take|Walk)/.test(o)).length).toBe(3);
  });
  it('goes on being kind if she says nothing, whatever she has', () => {
    const g = meet('Walk away', asked, true);
    expect(g.throne.offered).toEqual(expect.arrayContaining(['Let her end', 'Take her place', 'Walk away']));
    expect(g.throne.offered).not.toContain('Ask her to give it all back');
  });
  it('can be aimed into, and there is nobody there', () => {
    const g = meet('Walk away', (s) => (s.flags.reached_maren = false));
    expect(g.throne.offered).toContain('Reach into her (1 Power)');
  });

  it('gives it all back: the living get theirs, and she keeps nothing that was given', () => {
    const g = meet('give it all back', (s) => {
      asked(s);
      empty(s, 'halvar');
      empty(s, 'olle');
      s.npcs.marta.wants = true;
      A.makePromise(s, 'give_halvar_back', 'edda');
    });
    const { state } = g.store;
    expect(lastRecord(g)).toMatchObject({ ending: 'given' });
    expect(state.domains).toEqual([]);
    expect([state.power, state.reserve, A.hearth(state).length]).toEqual([0, 0, 0]);
    expect([state.npcs.halvar.hollowed, state.npcs.olle.hollowed, state.npcs.jon.hollowed]).toEqual([false, false, true]);
    expect(state.npcs.marta.wants).toBe(true);
    expect(A.promiseKept(state, 'give_halvar_back')).toBe(true);
    expect(state.keepsakes.swim.status).not.toBe('burned');
  });
  it('shares it, if there are enough places where somebody trusts her', () => {
    expect(lastRecord(meet('more people', asked)).ending).toBe('shared');
    const g = meet('Walk away', (s) => give(s, 'ebbe', 'hermit'));
    expect(g.throne.offered).not.toContain("Ask if more people couldn't hold it");
  });
  it('lets her take the place, with or without the domains, and the words the game began with come last', () => {
    for (const domains of [['craft'], ['craft', 'kin', 'thought']] as const) {
      const g = meet('Take her place', undefined, false, [...domains]);
      expect(lastRecord(g).ending).toBe('taken');
      expect(g.store.state.domains).toEqual(['craft', 'kin', 'thought']);
      expect(g.films.at(-1)!.picture).toBe('bedtime');
      expect(g.films.at(-2)!.lines).toContain('Kallsjö.');
    }
  });
  it('lets the dam go, where nobody is left who could learn to hold it', () => {
    const g = meet('Let her end', (s) => {
      s.chapters.push(two('held'));
      empty(s, 'gudmund');
    });
    expect(lastRecord(g).dam).toBe('breaks');
    expect(g.films.some((b) => b.picture === 'damGone')).toBe(true);
  });
});
