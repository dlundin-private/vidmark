import { describe, expect, it } from 'vitest';
import storyJson from '../../content/ink/main.ink';
import type { NpcId } from '../../content/data/npcs';
import type { WalkerId } from '../../content/data/walkers';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { startChapterTwo } from '../systems/chapters';
import { plainSpell } from '../systems/craft';
import { DialogueRunner } from '../systems/dialogue';
import { sitDown } from '../systems/evening';
import { fateOf } from '../systems/night';
import { game } from './play';

// Runhem's three quests, played to every ending (docs/chapter-3-runhem.md, step 6).

const there = (prepare: (s: GameState) => void = () => undefined) => {
  const g = game((store) => store.update((s) => {
    startChapterTwo(s);
    s.layout = 'both';
    s.chapter = 3;
    prepare(s);
  }));
  g.life.travel('runhem');
  /** Plays a knot, and returns its lines. What it asks is answered in order, and then with the last choice. */
  const play = (knot: string, ...picks: string[]): string => {
    const runner = new DialogueRunner(storyJson, g.store);
    const lines: string[] = [];
    runner.start(knot);
    for (let step = runner.next(), n = 0; step.kind !== 'end'; step = runner.next()) {
      if (n++ > 200) throw new Error(`${knot} never stops`);
      if (step.kind === 'line') {
        expect(step.text, knot).toMatch(/^[^{}|]*[.!?”"]$/);
        lines.push(step.speaker ? `${step.speaker}: ${step.text}` : step.text);
        continue;
      }
      const want = picks.shift();
      const i = want === undefined ? step.options.length - 1 : step.options.findIndex((o) => o.includes(want));
      if (i < 0) throw new Error(`No "${want}" in ${step.options.join(' | ')}`);
      runner.choose(i);
    }
    if (picks.length) throw new Error(`Never offered: ${picks.join(', ')}`);
    g.wait(0.1);
    return lines.join('\n');
  };
  const evening = () => {
    g.store.update((s, t) => sitDown(s, t));
    return play('evening');
  };
  const options = (knot: string): string[] => {
    const runner = new DialogueRunner(storyJson, g.store);
    runner.start(knot);
    let step = runner.next();
    while (step.kind === 'line') step = runner.next();
    return step.kind === 'choices' ? step.options : [];
  };
  const gives = (id: NpcId, name: string) => {
    expect(play(id, 'would give you something', 'Take')).toMatch(new RegExp(`^${name}: `, 'm'));
    expect(g.store.state.npcs[id].offered, id).toBe(true);
    expect(A.remembers(g.store.state, id, 'given'), id).toBe(true);
  };
  const thing = (id: number) => g.place.things.find((o) => o.id === id);
  const flags = (f: Record<string, string | number | boolean>) => (g.store.update((s) => void Object.assign(s.flags, f)), g.wait(0.1));
  return { ...g, get life() { return g.life; }, get place() { return g.place; }, play, evening, options, gives, thing, flags };
};

describe('And one more', () => {
  const asked = (g: ReturnType<typeof there>) => g.play('sten', 'why the stones', 'hear them', 'who the last');

  it('is found under the cairn, told, written, said in the hall, and paid for', () => {
    const g = there((s) => { s.reserve = 6; });
    g.talk('sten', ['why the stones', 'hear them']);
    expect(g.told).toContain('New quest: And one more');
    expect(g.options('ylva').join()).not.toContain('last grave');
    g.look('moor_cairn');
    expect(g.store.state.flags.read_moor_cairn).toBeUndefined();
    expect(g.life.cast(plainSpell('mend', 'object'), 18.5, 24.5)).toBe('done');
    g.look('moor_cairn');
    expect(g.store.state.flags.read_moor_cairn).toBe(true);
    const all = g.play('ylva', 'last grave');
    expect(all).toMatch(/red one[^]*Disa\. She was eight[^]*Have you eaten\?/);
    expect(g.store.state.flags.knows_ylvas_bargain).toBe(true);
    expect(g.thing(70)!.changed).toBe(false);
    expect(g.play('sten', 'her name', 'how it is written')).toMatch(/She had one\.[^]*You can read Disa/);
    expect(g.outcome('one-more')).toBe('true');
    expect(g.thing(70)!.changed).toBe(true);
    expect(g.play('last_grave')).toContain('DISA');
    const hall = g.evening();
    expect(hall).toMatch(/Tilda\. Disa\.[^]*Nobody says it/);
    expect(g.evening()).not.toContain('Tilda. Disa.');
    g.gives('sten', 'Sten');
  });

  it('can be put together from the law and the hall, without the cairn; half of it is not enough', () => {
    const g = there();
    asked(g);
    g.play('ragna', 'who owns the last grave');
    expect(g.play('ylva', 'last grave')).toContain("That's Sten's to say");
    expect(g.store.state.flags.heard_disa).toBeUndefined();
    g.flags({ heard_names: true, heard_lantern: true });
    expect(g.play('ylva', 'last grave')).toContain('somebody held the lantern');
    expect(g.store.state.flags.heard_disa).toBe(true);
  });

  it('can be had with Remind, or by taking everything from Ylva', () => {
    const g = there((s) => { s.domains.push('thought'); s.reserve = 6; });
    asked(g);
    const p = g.life.people.find((q) => q.id === 'sten')!;
    g.talk('sten');
    expect(g.life.cast({ thought: 'remind' }, p.x, p.y), g.told.at(-1)).toBe('done');
    expect(g.told.at(-1)).toContain('Hold it still');
    expect(g.store.state.flags.heard_disa).toBe(true);
    const h = there();
    h.store.update((s, t) => A.recordHollowing(s, 'ylva', t));
    expect(h.store.state.flags.heard_disa).toBe(true);
  });

  it('can end with a name that is not hers, and that name calls nobody home; hers does', () => {
    const g = there();
    asked(g);
    expect(g.play('sten', 'Make up a name', 'how it is written')).toContain('Anna! That was it');
    expect(g.outcome('one-more')).toBe('madeup');
    expect(g.play('last_grave')).toContain('ANNA');
    expect(g.evening()).toContain('used to sing');
    g.flags({ walk_sten: 10 });
    expect(g.play('walks_sten', 'Anna')).toContain('Now I can give her every one');
    expect(fateOf(g.store.state, 'sten')).toBeNull();
    g.flags({ heard_disa: true });
    expect(g.play('walks_sten', 'Disa')).toContain('the way that she was going');
    expect(fateOf(g.store.state, 'sten' as WalkerId)).toBe('home');
    expect(g.play('sten', 'her name')).toContain('Then who have I been saying?');
    expect(g.play('last_grave')).toContain('DISA');
  });

  it('can end in silence, or with nobody to say them', () => {
    const g = there();
    asked(g);
    g.play('sten', 'leave it empty');
    expect(g.outcome('one-more')).toBe('silence');
    expect(g.evening()).toContain('He lets them wait');
    expect(g.thing(70)!.changed).toBe(false);
    for (const [how, change] of [['hollowed', (s: GameState) => { s.npcs.sten.hollowed = true; }], ['gone', (s: GameState) => { s.npcs.sten.gone = true; }]] as const) {
      const h = there();
      asked(h);
      h.store.update(change);
      h.wait(0.1);
      expect(h.outcome('one-more')).toBe(how);
    }
  });
});

describe('What the boy said', () => {
  it('is found by the tarn, and told; and then there is smoke from one house', () => {
    const g = there();
    g.talk('hedda', ['no bell']);
    expect(g.told).toContain('New quest: What the boy said');
    g.look('tarn_pail');
    expect(g.options('hedda').join()).not.toContain('what he called');
    g.look('goat_bell');
    expect(g.store.state.flags.knows_call).toBe(true);
    g.wait(0.1);
    expect(g.thing(211)).toBeUndefined();
    expect(g.thing(24)!.changed).toBe(false);
    expect(g.play('hedda', 'what he called')).toMatch(/two notes[^]*I thought it was the goats[^]*Nobody says that it was no trouble/);
    expect(g.outcome('boy')).toBe('truth');
    expect(g.thing(24)!.changed).toBe(true);
    expect(g.thing(25)!.changed).toBe(false);
    expect(g.evening()).toContain('His eyes are red');
    expect(g.play('nils')).toContain("It's cold today");
    g.gives('hedda', 'Hedda');
    g.gives('nils', 'Nils');
  });

  it("can be felt in Hedda's hands instead, with Kin", () => {
    const g = there((s) => { s.domains.push('kin'); s.reserve = 4; });
    g.flags({ heard_called: true });
    const p = g.life.people.find((q) => q.id === 'hedda')!;
    g.talk('hedda');
    expect(g.life.cast({ kin: 'sense' }, p.x, p.y)).toBe('done');
    expect(g.store.state.flags.knows_call).toBe(true);
    expect(g.options('hedda').join()).toContain('what he called');
  });

  it('can end with one version for both, or with the bell and nothing said', () => {
    const g = there();
    g.flags({ heard_feet: true });
    g.look('tarn_pail');
    expect(g.play('hedda', 'never said a word')).toContain("That's what I've always said!");
    expect(g.outcome('boy')).toBe('lie');
    expect(g.evening()).toContain('lips have moved with it');
    expect(g.thing(24)!.changed).toBe(false);
    g.gives('nils', 'Nils');
    const h = there();
    h.flags({ heard_called: true });
    h.look('goat_bell');
    expect(h.play('hedda', 'Give her the bell')).toContain('She came home by herself');
    expect(h.outcome('boy')).toBe('leave');
    expect(h.evening()).toContain('listens to where it is');
  });

  it('adds up in any order, also if she has been to the tarn before she meets anyone', () => {
    const g = there();
    g.look('goat_bell');
    g.look('tarn_pail');
    expect(g.store.state.flags.knows_call).toBeUndefined();
    expect(g.play('hedda', 'no bell')).toContain('Neither of them is wrong');
    expect(g.options('hedda').join()).toContain('what he called');
  });

  it('can be told to Hedda alone, if Nils has walked north', () => {
    const g = there();
    g.flags({ heard_called: true, knows_call: true });
    g.store.update((s) => { s.npcs.nils.gone = true; });
    expect(g.play('hedda', 'what he called')).toContain("I can't tell him, now");
    expect(g.outcome('boy')).toBe('truth-alone');
    expect(g.evening()).toContain('where Nils used to sit');
  });
});

describe("The law-teller's line", () => {
  const compared = () => {
    const g = there();
    g.talk('ragna', ['who owns the well']);
    expect(g.told).toContain("New quest: The law-teller's line");
    expect(g.options('ragna').join()).not.toContain('how Eskil');
    expect(g.play('eskil', 'one about the well')).toContain("I don't get things wrong");
    return g;
  };

  it('can end with her saying that she does not know', () => {
    const g = compared();
    g.play('ragna', 'how Eskil', 'Say so');
    expect(g.outcome('law')).toBe('said');
    expect(g.evening()).toMatch(/it isn't law[^]*Eskil stands up beside her/);
    expect(g.thing(212)).toBeUndefined();
    g.gives('ragna', 'Ragna');
  });

  it("can end with Signe's line in the law, and a fence", () => {
    const g = compared();
    g.play('ragna', 'how Eskil', 'Choose the line');
    expect(g.outcome('law')).toBe('east');
    expect(g.evening()).toContain('You can hear a mallet');
    expect(g.thing(212)).toBeDefined();
    // One can still get to the well.
    expect(g.walkTo(49.5, 58.5)).toBe(true);
    g.gives('ragna', 'Ragna');
  });

  it('can end with a law-teller of ten, or be left for later', () => {
    const g = compared();
    g.play('ragna', 'how Eskil', 'Say nothing');
    expect(g.outcome('law')).toBeNull();
    g.play('ragna', 'how Eskil', "it's Eskil's");
    expect(g.outcome('law')).toBe('eskil');
    expect(g.evening()).toContain('asks him whose boy he is');
    expect(g.play('eskil', 'how many poles')).toContain("I haven't had time");
    expect(g.play('ragna', 'would give you')).toContain('ask the boy');
  });

  it('is lost if Eskil walks before anyone has asked him', () => {
    const g = there();
    g.play('ragna', 'who owns the well');
    g.store.update((s) => { s.npcs.eskil.gone = true; });
    g.wait(0.1);
    expect(g.outcome('law')).toBe('lost');
  });
});

describe('the days after', () => {
  it.each([['true', 'truth', 'said'], ['madeup', 'lie', 'east'], ['silence', 'leave', 'eskil']])('have words for everyone: %s, %s, %s', (sten, boy, law) => {
    const evenings = new Set<string>();
    for (const without of [[], ['ylva', 'nils', 'eskil']] as NpcId[][]) {
      const g = there();
      g.store.update((s) => { for (const id of without) s.npcs[id].gone = true; });
      g.flags({ heard_names: true, heard_called: true, heard_line: true, eskil_recited: true });
      g.flags({ sten_told: sten, boy_told: boy, law_told: law, tellings_left: 3 });
      for (const id of ['ragna', 'eskil', 'sten', 'hedda', 'nils'] as const) {
        if (!without.includes(id)) g.play(id);
        g.play(`sense_${id}`);
      }
      evenings.add(g.evening());
      for (const knot of ['evening.tell_sten', 'evening.tell_nils', 'evening.tell_hedda', 'evening.tell_eskil', 'meet_hedda_nils']) g.play(knot);
    }
    expect(evenings.size).toBe(2);
  });
});
