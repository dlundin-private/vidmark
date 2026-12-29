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
import { canTell, echoesTalk, heard, sitDown, TELLERS, tellingsLeft } from './evening';
import { HEARD } from '../../content/data/heard';
import { WALKERS } from '../../content/data/walkers';
import { NPCS } from '../../content/data/npcs';
import { talkKnot, ylvaGives } from './thought';
import { rememberedPeople } from './impressions';

// The first conversations in Runhem (docs/chapter-3-runhem.md, step 2), after
// different first two chapters.

const PEOPLE = peopleOf('runhem').map((n) => n.id);
type Change = (s: GameState) => void;
const LATER = ['gave', 'bargain', 'forgot', 'given', 'disa', 'plot', 'said', 'east', 'handed', 'recited', 'teller', 'named', 'madeup', 'silence', 'truth', 'lie', 'leave', 'maren', 'stay', 'refused', 'left', 'called', 'moved_up'];
/** What is told in the evenings; the rest she finds out by day. */
const TOLD = HEARD.filter((h) => !h.found);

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
  it('are seven', () => expect(PEOPLE).toEqual(['ylva', 'ragna', 'eskil', 'sten', 'hedda', 'nils', 'vidar']));

  it.each(Object.entries(BEFORE))('each have a first conversation, whatever came before: %s', (name, [before, dam]) => {
    const { store, hear } = arrive(before, dam);
    for (const id of PEOPLE) {
      const first = hear(id);
      expect(first.split('\n').length, `${id}, ${name}`).toBeGreaterThan(6);
      expect(A.remembers(store.state, id, 'met'), `${id}, ${name}`).toBe(true);
      expect(hear(id), `${id} again, ${name}`).not.toBe(first);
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
    // What comes with a gift, or a quest, is tested there.
    const written = PEOPLE.flatMap((id) => MEMORIES[id].impressions.filter((i) => !LATER.includes(i.key)).map((i) => `${id}.${i.key}`));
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

/** Sits through an evening, listening to these; every line of it. */
function evening({ store }: ReturnType<typeof arrive>, ...picks: string[]): string {
  store.update((s, t) => sitDown(s, t));
  const runner = new DialogueRunner(storyJson, store);
  const lines: string[] = [];
  runner.start('evening');
  for (let step = runner.next(); step.kind !== 'end'; step = runner.next()) {
    if (step.kind === 'line') lines.push(step.speaker ? `${step.speaker}: ${step.text}` : step.text);
    else {
      const want = picks.shift() ?? 'Go to bed';
      const i = step.options.findIndex((o) => o.includes(want));
      if (i < 0) throw new Error(`No ${want} in ${step.options.join(' | ')}`);
      runner.choose(i);
    }
  }
  return lines.join('\n');
}

describe('an evening in the hall', () => {
  it('has wood for three tellings, and listening is what takes it', () => {
    const g = arrive();
    const all = evening(g, 'Nils', 'Ragna', 'Sten');
    expect(all).toMatch(/wood by the fire for three[^]*wood for two more[^]*one log left[^]*falls in on itself/);
    expect(heard(g.store.state).map((h) => h.id)).toEqual(['mother', 'names', 'feet']);
    expect(all).toContain('He said that his feet were cold');
    expect(evening(arrive())).toContain('something you will not get to hear');
  });

  it('can bring her every line that calls someone home, if she listens to nothing else', () => {
    const g = arrive();
    for (const picks of [['Ylva', 'Ragna', 'Nils'], ['Ylva', 'Ragna', 'Eskil'], ['Hedda']]) evening(g, ...picks);
    const calls = TOLD.filter((h) => h.calls);
    expect(calls.map((h) => h.from)).toEqual(['ylva', 'ragna', 'eskil', 'hedda', 'nils']);
    expect(calls.every((h) => h.calls === h.from)).toBe(true);
    expect(calls.filter((h) => !heard(g.store.state).includes(h))).toEqual([]);
    // But not everything there is to hear.
    expect(HEARD.length).toBeGreaterThan(3 * 3);
  });

  it('plays every telling, in every kind of game, without a stray mark', () => {
    for (const [before, dam] of Object.values(BEFORE)) {
      const g = arrive(before, dam);
      for (let n = 0; n < 6; n++) {
        const who = TELLERS.filter((id) => (g.store.update((s) => { s.flags.tellings_left = 3; for (const t of TELLERS) delete s.flags[`told_tonight_${t}`]; }), canTell(g.store.state, id))).slice(0, 2);
        const names = who.map((id) => id.charAt(0).toUpperCase() + id.slice(1));
        for (const line of evening(g, ...names).split('\n')) expect(line).toMatch(/^[^{}|]*[.!?]$/);
      }
      expect(heard(g.store.state).length).toBe(TOLD.length);
    }
  });

  it('loses a telling to three Echoes, and none to two', () => {
    const with_ = (...ids: NpcId[]) => arrive((s) => ids.forEach((id) => A.recordHollowing(s, id, DEFAULT_TUNING)));
    const three = with_('ebbe', 'gerda', 'edda');
    expect(evening(three)).toContain('nobody else can hear it');
    const two = with_('ebbe', 'gerda');
    expect(echoesTalk(two.store.state, DEFAULT_TUNING)).toBe(false);
    two.store.update((s, t) => sitDown(s, t));
    expect(tellingsLeft(two.store.state)).toBe(3);
    three.store.update((s, t) => sitDown(s, t));
    expect(tellingsLeft(three.store.state)).toBe(2);
  });

  it('takes the story she owes on the first evening, unless Ylva has it already', () => {
    const owes = arrive((s) => { s.flags.brita_told = 'truth'; });
    expect(evening(owes)).toContain('build a dam too high');
    expect(owes.store.state.flags.story_told).toBe('truth');
    const paid = arrive();
    paid.hear('ylva');
    expect(evening(paid)).toContain('Ylva begins with yours');
  });

  it('leaves room beside the girl from the song, and moves the bowl to her on the second evening', () => {
    const known = arrive((s) => { A.recordHollowing(s, 'ebbe', DEFAULT_TUNING); A.seenHollowing(s, 'ebbe', 'gerda'); });
    expect(evening(known)).toContain('bare wood on either side of you');
    expect(evening(known)).toContain('puts it down in front of you');
    expect(known.store.state.flags.bowl_moved).toBe(true);
    const without = arrive();
    evening(without);
    without.take('ylva');
    expect(evening(without)).toContain('Nobody has laid the table');
  });

  it("has given Lilja's story the usual end by the third evening", () => {
    const third = (before?: Change) => { const g = arrive(before); evening(g); evening(g); return evening(g); };
    expect(third()).toMatch(/two sisters[^]*no trouble to give[^]*You could tell them how it was/);
    expect(third(burn('swim'))).not.toContain('You could tell them');
    expect(third(leftFor('hollow'))).toContain('the girl who was asleep');
  });
});

describe('the words of the night', () => {
  const clean = (lines: string[], what: string) => {
    for (const line of lines) expect(line, what).toMatch(/^[^{}|]*[.!?”"]$/);
  };
  const play = ({ store }: ReturnType<typeof arrive>, knot: string, pick: (options: string[]) => number) => {
    const runner = new DialogueRunner(storyJson, store);
    const lines: string[] = [];
    runner.start(knot);
    for (let step = runner.next(), n = 0; step.kind !== 'end'; step = runner.next()) {
      if (n++ > 100) throw new Error(`${knot} never stops`);
      if (step.kind === 'line') lines.push(step.text);
      else runner.choose(pick(step.options));
    }
    return lines;
  };

  it.each(WALKERS)('has an answer to everything she could say, from $id', (w) => {
    for (const h of HEARD) {
      const g = arrive();
      g.store.update((s) => { s.flags[`heard_${h.id}`] = true; s.flags[`walk_${w.id}`] = 10; });
      const lines = play(g, `walks_${w.id}`, () => 0);
      clean(lines, `${w.id} ${h.id}`);
      expect(lines.length).toBeGreaterThan(2);
      expect(g.store.state.flags[`walk_${w.id}`], `${w.id} ${h.id}`).toBe(w.npc && h.calls === w.npc ? 'home' : 10);
    }
  });

  it('can tell each of her Keepsakes aloud but her name', () => {
    for (const [i, id] of (['swim', 'coat', 'story', 'shame', 'whyYouLeft'] as const).entries()) {
      const g = arrive();
      g.store.update((s) => { s.flags.walk_sten = 10; });
      let first = true;
      const lines = play(g, 'walks_sten', (options) => {
        if (!first) return expect(options.length).toBe(6), i;
        first = false;
        return options.findIndex((o) => o.includes('of your own'));
      });
      clean(lines, id);
      expect(g.store.state.keepsakes[id].status, id).toBe('burned');
    }
  });

  it.each([1, 2, 3] as const)('has a morning for every way night %i can end, and never counts them', (night) => {
    const all = WALKERS.filter((w) => w.night === night);
    const seen = new Set<string>();
    for (const fate of ['home', 'gone', 'hollow'] as const) for (const ylva of [false, true]) for (const odd of [false, true]) {
      const g = arrive(undefined, 'broken');
      if (ylva) g.take('ylva');
      const out = all.filter((w) => !w.last || (w.id === 'ylva') !== ylva);
      g.store.update((s) => {
        s.flags.runhem_nights = night;
        out.forEach((w, i) => {
          const what = fate === 'hollow' && !w.npc ? 'home' : odd && i % 2 ? 'home' : fate;
          s.flags[`walk_${w.id}`] = what;
          if (w.npc && what === 'gone') s.npcs[w.npc].gone = true;
          if (w.npc && what === 'hollow') s.npcs[w.npc].hollowed = true;
        });
      });
      const lines = play(g, 'morning', () => 0);
      clean(lines, `${night} ${fate}`);
      expect(/as full as it was|count them twice/.test(lines.join(' '))).toBe(fate === 'home');
      seen.add(lines.join('\n'));
      // The day after, and the evening after that, with some of them not there.
      clean(g.hear(...PEOPLE.filter((id) => !g.store.state.npcs[id].gone)).split('\n'), 'day');
      clean(evening(g).split('\n'), 'evening');
    }
    expect(seen.size).toBeGreaterThan(7);
  });
});

describe("Ylva's gift", () => {
  const home: Change = (s) => { s.flags.walk_nils = 'home'; };
  const kept: Change = (s) => { s.promises.push({ id: 'lilja_ice', to: 'lilja', kept: true }); };

  it('is asked for on the second evening, by someone who has listened and called somebody home', () => {
    const g = arrive();
    expect(evening(g, 'Ylva')).not.toContain('Ylva is still up');
    expect(evening(g)).toContain("hardly sat with us yet");
    g.store.update(home);
    const all = evening(g, 'Ylva', 'Go to bed', 'Ask what she holds', 'Take her memory');
    expect(all).toMatch(/I told you what I said to her[^]*never told it to anyone[^]*I've always kept it for you/);
    for (const line of all.split('\n')) expect(line).toMatch(/^[^{}|]*[.!?]$/);
    const { state } = g.store;
    expect(state.domains).toContain('thought');
    expect(A.hearth(state)).toContain('ylva');
    expect(state.reserve).toBe(0);
    expect(g.hear('ylva')).toContain('Is she somebody of yours?');
    expect(rememberedPeople(state).find((p) => p.id === 'ylva')!.lines.some((l) => l.text.includes('spoon'))).toBe(true);
    // What she gave is not hers to tell any more, and she does not offer again.
    expect(evening(g)).not.toContain('Ylva is still up');
  });

  it('can be left with her, and asked for again', () => {
    const g = arrive(home);
    evening(g, 'Ylva');
    expect(evening(g, 'Go to bed', 'Ask what she holds', 'Leave it')).toContain("It'll be there tomorrow");
    expect(g.store.state.domains).not.toContain('thought');
    expect(ylvaGives(g.store.state)).toBe('ask');
  });

  it('is given for a promise to someone who has kept one, and trust does not need it', () => {
    const g = arrive(kept);
    evening(g);
    const all = evening(g, 'Go to bed', 'keep what you promise', 'Promise');
    expect(all).toMatch(/only a story[^]*Was it important\?/);
    expect(g.store.state.promises.some((p) => p.id === 'tell_tove' && !p.kept)).toBe(true);
    expect(g.store.state.domains).toContain('thought');
    const no = arrive(kept);
    evening(no);
    expect(evening(no, 'Go to bed', 'keep what you promise', "can't promise")).toContain('a lot to ask');
    expect(ylvaGives(arrive((s) => { home(s); kept(s); s.flags.heard_saint = true; }).store.state)).toBe('ask');
  });

  it('is not given once somebody in Runhem is empty', () => {
    const g = arrive((s) => { home(s); kept(s); s.flags.heard_saint = true; });
    g.take('sten');
    expect(ylvaGives(g.store.state)).toBeNull();
  });
});

describe('leaning on people', () => {
  const thought: Change = (s) => { s.domains.push('thought'); s.reserve = 20; };
  const SPEAKERS = NPCS.filter((n) => n.offering && !['ylva', 'lilja'].includes(n.id));
  const lean = (g: ReturnType<typeof arrive>, id: NpcId) => {
    const runner = new DialogueRunner(storyJson, g.store);
    const lines: string[] = [];
    runner.start(id);
    for (let step = runner.next(); step.kind !== 'end'; step = runner.next()) {
      if (step.kind === 'line') lines.push(step.speaker ? `${step.speaker}: ${step.text}` : step.text);
      else runner.choose(step.options.findIndex((o) => o.includes('lean on it')));
    }
    return lines;
  };

  it('works on everyone with anything to give, at once, and they all say the same', () => {
    expect(SPEAKERS.length).toBe(19);
    for (const n of SPEAKERS) {
      const g = arrive(thought);
      const lines = lean(g, n.id);
      expect(lines, n.id).toContain(`${n.name}: It's no trouble.`);
      for (const line of lines) expect(line, n.id).toMatch(/^[^{}|]*[.!?]$/);
      expect(g.store.state.npcs[n.id].offered, n.id).toBe(true);
      expect(g.store.state.reserve + g.store.state.power).toBeLessThanOrEqual(20 + A.maxPower(g.store.state, DEFAULT_TUNING) - DEFAULT_TUNING.leanCost + 1);
      expect(g.store.state.flags[`leaned_${n.id}`]).toBe(true);
    }
  });

  it('is not there without Thought, or without the Power for it, or twice', () => {
    const offers = (g: ReturnType<typeof arrive>) => {
      const runner = new DialogueRunner(storyJson, g.store);
      runner.start('ragna');
      let step = runner.next();
      while (step.kind === 'line') step = runner.next();
      return step.kind === 'choices' && step.options.some((o) => o.includes('lean on it'));
    };
    expect(offers(arrive())).toBe(false);
    expect(offers(arrive((s) => { s.domains.push('thought'); s.power = 0; }))).toBe(false);
    const g = arrive(thought);
    expect(offers(g)).toBe(true);
    lean(g, 'ragna');
    expect(offers(g)).toBe(false);
  });

  it('takes out of them what would have called them home', () => {
    const g = arrive(thought);
    lean(g, 'ragna');
    expect(canTell({ ...g.store.state, flags: { ...g.store.state.flags, tellings_left: 3, heard_mother: true } }, 'ragna')).toBe(false);
    for (const id of ['ragna', 'eskil'] as const) {
      const h = arrive((s) => { s.flags.heard_line = s.flags.heard_count = true; s.flags[`walk_${id}`] = 10; s.npcs[id].offered = true; });
      const runner = new DialogueRunner(storyJson, h.store);
      runner.start(`walks_${id}`);
      for (let step = runner.next(); step.kind !== 'end'; step = runner.next()) if (step.kind === 'choices') runner.choose(step.options.findIndex((o) => o.includes(id === 'ragna' ? 'wall stands' : 'after seven')));
      expect(h.store.state.flags[`walk_${id}`]).toBe(10);
    }
  });

  it('turns anyone round on the moor', () => {
    for (const w of WALKERS) {
      const g = arrive((s) => { thought(s); s.flags[`walk_${w.id}`] = 10; });
      expect(lean(g, `walks_${w.id}` as NpcId).join(' '), w.id).toContain("It's no trouble");
      expect(g.store.state.flags[`walk_${w.id}`]).toBe('home');
    }
  });
});

describe('what Read finds', () => {
  it('is something to ask about, once, for everyone she can still meet', () => {
    for (const n of NPCS.filter((q) => !q.startsHollow && !['lilja', 'olle'].includes(q.id))) {
      const g = arrive();
      const runner = new DialogueRunner(storyJson, g.store);
      expect(runner.linesOf(`read_${n.id}`).length, n.id).toBeGreaterThan(0);
      g.store.update((s) => { s.flags[`read_${n.id}`] = true; });
      expect(talkKnot(g.store.state, n.id)).toBe(`about_${n.id}`);
      const lines = runner.linesOf(`about_${n.id}`);
      expect(lines.length, n.id).toBeGreaterThan(1);
      for (const l of lines) expect(l.text, n.id).toMatch(/^[^{}|]*[.!?]$/);
      expect(talkKnot(g.store.state, n.id)).toBe(n.id);
    }
    for (const w of ['nils', 'ragna', 'eskil', 'sten', 'neighbour', 'gorge']) expect(new DialogueRunner(storyJson, arrive().store).linesOf(`read_walk_${w}`).length).toBe(1);
  });
});
