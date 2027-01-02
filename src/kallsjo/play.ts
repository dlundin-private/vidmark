import storyJson from '../../content/ink/main.ink';
import type { Beat } from '../../content/data/cinematics';
import type { NpcId } from '../../content/data/npcs';
import type { WalkerId } from '../../content/data/walkers';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import type { SaveStorage } from '../state/save';
import { DialogueRunner } from '../systems/dialogue';
import { questStatuses } from '../systems/quests';
import { Life, type Telling } from './life';
import type { Folk } from './plain';
import { makePlaces } from './place';
import { nearStore } from './saves';

// Plays the game without a screen, for the tests: walks, talks and waits.

export const DT = 1 / 30;

/** The game without a screen: walking, talking, and what the page would have been told. */
export function game(prepare: (store: ReturnType<typeof nearStore>) => void = () => undefined) {
  const data = new Map<string, string>();
  const storage: SaveStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  const places = makePlaces();
  const store = nearStore(storage, () => DEFAULT_TUNING, places);
  prepare(store);
  const told: string[] = [];
  const spoken: string[] = [];
  const films: Beat[] = [];
  /** What to answer when she is asked, in order; the first choice if nothing is given. */
  const answers: string[] = [];
  /** What she says on the last morning, and to whoever speaks through the last who walks. */
  const mornings: string[] = [];
  const replies: string[] = [];
  /** What she does before the throne: whether she answers, and how she wants it to end. What could be chosen is kept. */
  const throne = { silent: false, ending: 'Walk away', offered: [] as string[], answered: [] as string[] };
  /** What has been said to her without her asking. */
  const heard: string[] = [];
  const tell: Telling = {
    say: (text) => void told.push(text),
    announce: (title) => void told.push(title),
    sound: () => undefined,
    speak: (lines) => (spoken.push(...lines.map((l) => l.text)), lines.length * 3000),
    splash: () => undefined,
    spell: () => undefined,
    blow: () => undefined,
    film: (beats, done) => {
      films.push(...beats);
      done();
    },
    ask: (_title, text, choices) => {
      told.push(text);
      const want = answers.shift();
      const c = want === undefined ? choices[0] : choices.find((q) => q.label.includes(want));
      if (!c) throw new Error(`No "${want}" in ${choices.map((q) => q.label).join(' | ')}`);
      c.run();
    },
    arrived: () => life.open(),
    chapterOver: () => void told.push('Chapter over'),
    morning: () => converse('morning', mornings.splice(0), undefined, ''),
    hear: (knot, then) => {
      heard.push(knot);
      if (knot === 'last_meeting') return meet(then);
      converse(knot, knot === 'ansgar_evening' ? [] : replies.splice(0), then, { the_field: 'Wait', maren_asks: 'Say nothing', last_asking: 'Turn to the wall' }[knot] ?? '');
    },
    died: () => void told.push('died'),
  };
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let place = places[store.state.map]!;
  const live = () => new Life((place = places[store.state.map]!), store, new DialogueRunner(storyJson, store), tell, random);
  let life = live();
  // Travel, a load, waking up again: another Life, as on the page.
  let generation = store.generation;
  store.subscribe(() => {
    if (store.generation === generation) return;
    generation = store.generation;
    life.end();
    life = live();
  });

  /** Steers her along the shortest way to within `reach` of a point, round people and ice that breaks. */
  function walkTo(x: number, y: number, reach = 1.2): boolean {
    const STEP = 0.5;
    const cols = place.w / STEP;
    const knows = !!store.state.flags.knows_safe_route;
    const ok = (px: number, py: number) => {
      if (!place.isFree(px, py) || [...life.people, ...(life.local?.folk ?? [])].some((p) => Math.hypot(p.x - px, p.y - py) < 0.7)) return false;
      // Her feet stray a little from the line: keep that far from ice that breaks.
      return [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([dx, dy]) => !life.world.isDangerousIce(Math.floor(px + dx!), Math.floor(py + dy!), true)) || (knows && Math.abs(px - 48.5) < 0.9);
    };
    const start = Math.round(life.signe.y / STEP) * cols + Math.round(life.signe.x / STEP);
    const from = new Map<number, number>([[start, start]]);
    const queue = [start];
    let goal = -1;
    for (const i of queue) {
      const px = (i % cols) * STEP;
      const py = Math.floor(i / cols) * STEP;
      if (Math.hypot(px - x, py - y) < reach) {
        goal = i;
        break;
      }
      for (const j of [i + 1, i - 1, i + cols, i - cols]) if (!from.has(j) && j >= 0 && ok((j % cols) * STEP, Math.floor(j / cols) * STEP)) {
        from.set(j, i);
        queue.push(j);
      }
    }
    if (goal < 0) return false;
    const way: number[] = [];
    for (let i = goal; i !== start; i = from.get(i)!) way.unshift(i);
    for (const i of way) {
      const px = (i % cols) * STEP;
      const py = Math.floor(i / cols) * STEP;
      for (let n = 0; Math.hypot(px - life.signe.x, py - life.signe.y) > 0.28; n++) {
        if (n > 240) return false; // someone stands in the way
        life.update(DT, px - life.signe.x, py - life.signe.y);
      }
    }
    return true;
  }
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += DT) life.update(DT, 0, 0);
  };
  /** Walks up to someone and talks, choosing the answers that contain these words. */
  function talk(who: NpcId, picks: string[] = []): void {
    const p = life.people.find((q) => q.id === who)!;
    for (let tries = 0; ; tries++) {
      walkTo(p.x, p.y, tries % 2 ? 1.3 : 0.9);
      wait(0.6);
      const s = life.subject();
      if (s?.kind === 'talk' && s.who === who) break;
      if (tries > 20) throw new Error(`Never reached ${who}: ${JSON.stringify(s)}`);
    }
    converse(life.talkOf(who), picks, life.talkTo(who));
  }
  function converse(knot: string, picks: string[], done: () => void = () => life.save(), otherwise = 'Leave'): void {
    const runner = new DialogueRunner(storyJson, store);
    const queue = [...picks];
    runner.start(knot);
    for (let step = runner.next(), n = 0; step.kind !== 'end'; step = runner.next()) {
      if (n++ > 400) throw new Error(`${knot} never ends`);
      if (step.kind !== 'choices') continue;
      const want = queue.shift() ?? otherwise;
      // Nothing in particular: the last thing offered is the way out of it.
      const i = want === 'the way out' ? step.options.length - 1 : step.options.findIndex((o) => o.includes(want));
      if (i < 0) throw new Error(`No "${want}" in ${step.options.join(' | ')}`);
      runner.choose(i);
    }
    if (queue.length > 0) throw new Error(`Never offered: ${queue.join(', ')}`);
    done();
  }
  /** The last meeting: she answers with whatever she has, and then says what she wants. */
  function meet(done: () => void = () => life.save()): void {
    const runner = new DialogueRunner(storyJson, store);
    runner.start('last_meeting');
    for (let step = runner.next(), n = 0; step.kind !== 'end'; step = runner.next()) {
      if (n++ > 400) throw new Error('The last meeting never ends');
      if (step.kind !== 'choices') continue;
      const { options } = step;
      let i = 0;
      if (options.includes('Walk away')) {
        throne.offered = options;
        i = options.findIndex((o) => o.includes(throne.ending));
        if (i < 0) throw new Error(`No "${throne.ending}" in ${options.join(' | ')}`);
      } else if (options.includes('Say nothing')) {
        if (throne.silent) i = options.indexOf('Say nothing');
        if (options[i] !== 'Say nothing') throne.answered.push(options[i]!);
      }
      runner.choose(i);
    }
    done();
  }
  const outcome = (id: string) => questStatuses(store.state).find((q) => q.def.id === id)!.outcome?.id ?? null;
  return {
    get place() { return place; }, answers, mornings, replies, store, told, spoken, films, walkTo, wait, talk, converse, outcome,
    heard, throne,
    /** Up through the city to the doors, and what she does when they take hold of her. Stops when she is in, or back in bed. */
    toTheDoors(how: 'stand' | 'tear' | 'go'): void {
      const label = { stand: 'Stand still', tear: 'Tear yourself', go: 'Go with them' }[how];
      if (!walkTo(28.5, 17.6, 0.5)) throw new Error('No way up to the doors');
      const before = heard.length;
      const carried = Number(store.state.flags.kron_carried ?? 0);
      for (let n = 0; n < 4000; n++) {
        if (heard.length > before || Number(store.state.flags.kron_carried ?? 0) > carried) return;
        const s = life.subject();
        answers.splice(0);
        if (s?.kind === 'held' && !life.crowd!.listening) {
          answers.push(label);
          life.held();
          continue;
        }
        answers.push(label);
        if (s?.kind === 'look' && s.thing.inspect === 'place_winter_hall') {
          answers.splice(0);
          return converse('place_winter_hall', ['Go in'], life.lookAt());
        }
        if (life.crowd?.listening && !life.crowd.heard) life.update(DT, 0, 0);
        else life.update(DT, 28.5 - life.signe.x, 5 - life.signe.y);
      }
      throw new Error(`Never got to the doors: ${JSON.stringify(life.signe)} ${JSON.stringify(life.subject()?.name)}`);
    },
    get life() { return life; },
    /** Walks up to one of those with some trouble, or whoever walked here, and talks. */
    folk(id: Folk['id'], picks: string[]): void {
      for (let tries = 0; ; tries++) {
        const f = life.local!.folk.find((q) => q.id === id);
        if (!f) throw new Error(`${id} is not here`);
        while (f.way.length > 0) wait(1);
        walkTo(f.x, f.y, tries % 2 ? 1.4 : 1);
        wait(0.6);
        const s = life.subject();
        if (s?.kind === 'folk' && s.folk.id === id) {
          const { knot, done } = life.talkFolk(s.folk);
          return converse(knot, picks, done);
        }
        if (tries > 12) throw new Error(`Never reached ${id}: ${JSON.stringify(s?.name)}`);
      }
    },
    reload() {
      if (store.load() !== null) throw new Error('The save could not be read.');
    },
    /** Walks up to a thing and looks at it. */
    look(inspect: string, picks: string[] = []): void {
      const o = place.things.find((q) => q.inspect === inspect)!;
      if (!o) throw new Error(`${inspect} is not there`);
      const f = o.footprint;
      if (!walkTo(f.x + f.w / 2, f.y + f.h + 0.5, 0.4) && !walkTo(f.x + f.w / 2, f.y + f.h / 2, 1.8)) throw new Error(`No way to ${inspect}`);
      wait(0.6);
      const s = life.subject();
      if (s?.kind !== 'look' || s.thing.inspect !== inspect) throw new Error(`At ${inspect} she could only ${JSON.stringify(s?.name)}`);
      converse(inspect, picks, life.lookAt());
    },
    /** Runs to someone who walks, and says this to them. */
    call(who: WalkerId, picks: string[]): void {
      for (let n = 0; n < 1200; n++) {
        const s = life.subject();
        if (s?.kind === 'call' && s.walker.id === who) return converse(`walks_${who}`, picks, life.callTo(s.walker));
        const w = life.walkers?.all.find((q) => q.id === who);
        if (!w || w.state !== 'north') throw new Error(`${who} is not on the road`);
        const { signe } = life;
        // Up the road by way of the gate, as one must.
        if (signe.y > 48 && w.y < 47) walkTo(36, 46, 0.8);
        else life.update(DT, w.x - signe.x, w.y - signe.y);
      }
      throw new Error(`Never reached ${who}`);
    },
    /** An evening in Runhem's hall. The wood may run out before the picks do: then it throws. */
    evening(picks: string[]): void {
      const queue = [...picks];
      life.sitDown();
      for (let knot = 'evening'; ; knot = 'evening.choose') {
        const before = structuredClone(store.state);
        const runner = new DialogueRunner(storyJson, store);
        runner.start(knot);
        for (let step = runner.next(); step.kind !== 'end'; step = runner.next()) {
          if (step.kind !== 'choices') continue;
          const want = queue.shift() ?? 'Go to bed';
          const i = step.options.findIndex((o) => o.includes(want));
          if (i < 0) throw new Error(`No "${want}" in ${step.options.join(' | ')}`);
          runner.choose(i);
        }
        if (!life.eveningGoesOn(before)) break;
      }
      if (queue.length > 0) throw new Error(`Never offered: ${queue.join(', ')}`);
    },
    /** Walks to her bed for the district, and sleeps. */
    rest(): void {
      const bed = place.things.find((o) => o.rest && !o.broken && (o.type === 'inn' || o.type === 'house' || o.type === 'longhall' || o.type === 'hut' || o.type === 'guest-house'))!.footprint;
      // Someone may be standing in the way: they move on.
      for (let tries = 0; !walkTo(bed.x + bed.w / 2, bed.y + bed.h + 0.6, 0.8); tries++) {
        if (tries > 20) throw new Error('No way to bed');
        wait(1.5);
      }
      life.rest();
    },
  };
}
