import { describe, expect, it } from 'vitest';
import storyJson from '../../content/ink/main.ink';
import { MEMORIES } from '../../content/data/impressions';
import { MEETINGS } from '../../content/data/meetings';
import { peopleOf, type NpcId } from '../../content/data/npcs';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { ChapterTwoRecord, GameState } from '../state/GameState';
import { GameStore } from '../state/store';
import { endChapterTwo, startChapterTwo } from './chapters';
import { DialogueRunner } from './dialogue';
import { rememberedPeople } from './impressions';

// The first conversations in Runhem (docs/chapter-3-runhem.md, step 2), after
// different first two chapters.

const PEOPLE = peopleOf('runhem').map((n) => n.id);
type Change = (s: GameState) => void;

function arrive(before: Change = () => undefined, dam: ChapterTwoRecord['dam'] = 'knit') {
  const store = new GameStore(null, () => DEFAULT_TUNING);
  store.update((s) => {
    startChapterTwo(s);
    s.flags.dam_outcome = dam;
    before(s);
    endChapterTwo(s);
    A.travel(s, 'runhem');
  });
  const runner = new DialogueRunner(storyJson, store);
  /** Talks to someone until there is nothing left to ask, and returns every line. */
  const hear = (...who: NpcId[]): string => {
    const lines: string[] = [];
    for (const id of who) {
      runner.start(id);
      for (let step = runner.next(), n = 0; step.kind !== 'end'; step = runner.next(), n++) {
        if (n > 300) throw new Error(`${id} never stops`);
        if (step.kind === 'line') lines.push(step.speaker ? `${step.speaker}: ${step.text}` : step.text);
        else runner.choose(step.options.findIndex((o) => !o.includes('Take everything')));
      }
    }
    return lines.join('\n');
  };
  const take = (id: NpcId, witness?: NpcId) => store.update((s, t) => {
    A.recordHollowing(s, id, t);
    if (witness) A.seenHollowing(s, id, witness);
  });
  return { store, hear, take };
}
const burn = (id: 'swim' | 'coat' | 'story' | 'whyYouLeft'): Change => (s) => void A.burnKeepsake(s, id, DEFAULT_TUNING);
/** As if Lilja had been a stranger, or a Hollow, when chapter 1 ended. */
const leftFor = (what: string): Change => (s) => { s.flags.why_you_left_for = what; };

const BEFORE: Record<string, [Change | undefined, ChapterTwoRecord['dam']?]> = {
  plain: [undefined],
  'dam broke': [undefined, 'broken'],
  'truth, swim burned': [(s) => { s.flags.brita_told = 'truth'; leftFor('stranger')(s); burn('swim')(s); }],
  'lie, story and coat burned': [(s) => { s.flags.brita_told = 'lie'; burn('story')(s); burn('coat')(s); }, 'relief'],
  'why she left burned': [burn('whyYouLeft'), 'held'],
  'Lilja hollowed, and seen': [(s) => {
    for (const id of ['lilja', 'ebbe', 'edda'] as const) A.recordHollowing(s, id, DEFAULT_TUNING);
    leftFor('hollow')(s);
    A.seenHollowing(s, 'ebbe', 'gerda');
  }, 'taken'],
};

describe('the people of Runhem', () => {
  it('are seven, and each has a first conversation, whatever came before', () => {
    expect(PEOPLE).toEqual(['ylva', 'ragna', 'eskil', 'sten', 'hedda', 'nils', 'vidar']);
    for (const [name, [before, dam]] of Object.entries(BEFORE)) {
      const { store, hear } = arrive(before, dam);
      for (const id of PEOPLE) {
        const first = hear(id);
        expect(first.split('\n').length, `${id}, ${name}`).toBeGreaterThan(6);
        expect(A.remembers(store.state, id, 'met'), `${id}, ${name}`).toBe(true);
        expect(hear(id), `${id} again, ${name}`).not.toBe(first);
      }
    }
  });

  it('leave impressions that the journal has words for, and none that cannot be had', () => {
    const had = new Set<string>();
    for (const [before, dam] of Object.values(BEFORE)) {
      const { store, hear } = arrive(before, dam);
      hear(...PEOPLE, ...PEOPLE);
      for (const id of PEOPLE) for (const key of store.state.impressions[id] ?? []) had.add(`${id}.${key}`);
      expect(rememberedPeople(store.state).filter((p) => PEOPLE.includes(p.id)).length).toBe(7);
    }
    const written = PEOPLE.flatMap((id) => MEMORIES[id].impressions.map((i) => `${id}.${i.key}`));
    expect([...had].sort()).toEqual(written.sort());
  });

  it('speak without a stray mark or an empty line, in every one of those games', () => {
    for (const [before, dam] of Object.values(BEFORE)) {
      for (const line of arrive(before, dam).hear(...PEOPLE, ...PEOPLE).split('\n')) expect(line).toMatch(/^[^{}|]*[.!?]$/);
    }
  });

  it('talk among themselves', () => {
    const { store } = arrive();
    const runner = new DialogueRunner(storyJson, store);
    const here = MEETINGS.filter((m) => PEOPLE.includes(m.a));
    expect(here.length).toBe(4);
    for (const m of here) expect(new Set(runner.linesOf(m.knot).map((l) => l.speaker)).size, m.knot).toBe(2);
  });
});

describe('what Runhem has heard, and does not know', () => {
  it('has a song about the girl from the lake only if someone saw her', () => {
    expect(arrive().hear(...PEOPLE)).not.toMatch(/\bsong\b/);
    const known = arrive((s) => { A.recordHollowing(s, 'ebbe', DEFAULT_TUNING); A.seenHollowing(s, 'ebbe', 'gerda'); });
    const all = known.hear(...PEOPLE);
    for (const who of ['Ylva', 'Ragna', 'Eskil', 'Hedda', 'Nils']) expect(all).toMatch(new RegExp(`^${who}: .*(song|sung)`, 'm'));
    expect(all).toContain('somebody read it twice');
    // Nobody here blames her for a village they have never seen.
    expect(all).not.toMatch(/They saw you|in the law for what you did/);
  });

  it("tells on what she told, with an end of its own; the lie comes back nearly as she put it", () => {
    const told = (before: Change, dam?: ChapterTwoRecord['dam']) => arrive(before, dam).hear('ylva', 'eskil');
    expect(told((s) => { s.flags.brita_told = 'truth'; })).toMatch(/he said no\. And then he thought about it, and he gave them to her\. And it was no trouble to give\./);
    const lie = told((s) => { s.flags.brita_told = 'lie'; });
    expect(lie).toContain('he was brave. So when the saint asked');
    expect(lie).toContain("It's nearly what you told her");
    expect(told(() => undefined, 'broken')).toContain('the city gave itself to the water');
    expect(told(() => undefined, 'held')).toContain('somebody went up and gave it what it wanted');
  });

  it("knows Father's last words, if she still has his story, and says so once", () => {
    const line = "That's how Father's story ends";
    expect(arrive().hear('nils', 'ragna', 'ylva', 'eskil').split(line).length).toBe(2);
    expect(arrive(burn('story')).hear('nils', 'ragna')).not.toContain(line);
  });

  it("tells how Lilja learned to swim: hers, a pretty story, or none", () => {
    const hers = arrive();
    expect(hers.hear('eskil')).toContain('You let go');
    expect(hers.store.state.flags.lilja_trace_runhem).toBe(true);
    const pretty = arrive(burn('swim'));
    expect(pretty.hear('eskil')).toMatch(/pretty story/);
    expect(pretty.store.state.flags.lilja_trace_runhem).toBeUndefined();
    expect(arrive(leftFor('hollow')).hear('eskil', 'ylva', 'hedda', 'vidar')).not.toMatch(/learned to swim|Captain|waved/);
  });

  it('fills the hole for her when why she left is burned', () => {
    const { store, hear } = arrive(burn('whyYouLeft'));
    expect(hear('ylva')).toContain("You'll have been going to do that");
    expect(store.state.flags.why_filled).toBe(true);
    expect(arrive().hear('ylva')).not.toContain('to give something');
  });

  it('has taken in those who lost their homes, if the dam broke', () => {
    expect(arrive(undefined, 'broken').hear('ylva', 'ragna', 'sten').match(/the gorge/g)?.length).toBe(3);
    expect(arrive().hear('ylva', 'ragna', 'sten')).not.toContain('gorge');
  });

  it("answers about Tove and Ansgar only once she has noticed the bowl and the chair", () => {
    const { hear } = arrive();
    expect(hear('eskil', 'sten')).not.toMatch(/Tove|Ansgar/);
    const later = hear('ylva', 'ragna', 'eskil', 'sten');
    expect(later).toContain('She walked. She was happy.');
    expect(later).toContain('He comes by in the spring');
    expect(later).toContain('Nobody has asked us to dig for him');
  });

  it("Vidar gives himself away by the poles, to someone who has asked Eskil", () => {
    expect(arrive().hear('vidar')).not.toContain('taught this one');
    expect(arrive().hear('eskil', 'vidar')).toContain('You wonder who taught this one');
  });
});

describe('taking everything in Runhem', () => {
  it('is noticed by those who are left, and named only if somebody saw', () => {
    const { hear, take } = arrive();
    take('ragna');
    expect(hear('eskil')).toContain("doesn't say when I get it wrong");
    expect(hear('ylva')).toContain('I have to hold the spoon');
    take('nils', 'hedda');
    const seen = hear('ylva', 'eskil', 'sten', 'hedda', 'vidar');
    expect(seen).toContain('They saw you, with Nils');
    expect(seen).toContain('He has seen you coming');
    expect(seen).not.toContain('hold the spoon');
  });

  it('from Ylva gives Thought, and leaves the hall without anyone to tell it', () => {
    const { store, hear, take } = arrive();
    take('ylva');
    expect(store.state.domains).toContain('thought');
    expect(hear('ragna', 'eskil', 'sten')).toMatch(/Nobody told anything last night[^]*if I'd eaten[^]*as if I'd made them up/);
  });

  it("lets Edda's Echo speak when she senses what Ylva feels", () => {
    const { store } = arrive((s) => A.recordHollowing(s, 'edda', DEFAULT_TUNING), 'taken');
    const lines = new DialogueRunner(storyJson, store).linesOf('sense_ylva').map((l) => l.text).join(' ');
    expect(lines).toContain('no lie in it');
    expect(lines).toContain('Edda stirs in you');
  });
});
