import storyJson from '../../content/ink/main.ink';
import type { Beat } from '../../content/data/cinematics';
import type { NpcId } from '../../content/data/npcs';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import type { SaveStorage } from '../state/save';
import { DialogueRunner } from '../systems/dialogue';
import { questStatuses } from '../systems/quests';
import { Life, type Telling } from './life';
import { Place } from './place';
import { nearStore } from './saves';

// Plays the game without a screen, for the tests: walks, talks and waits.

export const DT = 1 / 30;

/** The game without a screen: walking, talking, and what the page would have been told. */
export function game(prepare: (store: ReturnType<typeof nearStore>) => void = () => undefined) {
  const data = new Map<string, string>();
  const storage: SaveStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  const place = new Place();
  const store = nearStore(storage, () => DEFAULT_TUNING, place);
  prepare(store);
  const told: string[] = [];
  const spoken: string[] = [];
  const films: Beat[] = [];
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
    chapterOver: () => void told.push('Chapter over'),
    died: () => void told.push('died'),
  };
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const live = () => new Life(place, store, new DialogueRunner(storyJson, store), tell, random);
  let life = live();

  /** Steers her along the shortest way to within `reach` of a point, round people and ice that breaks. */
  function walkTo(x: number, y: number, reach = 1.2): boolean {
    const STEP = 0.5;
    const cols = place.w / STEP;
    const knows = !!store.state.flags.knows_safe_route;
    const ok = (px: number, py: number) => {
      if (!place.isFree(px, py) || life.people.some((p) => Math.hypot(p.x - px, p.y - py) < 0.7)) return false;
      const tx = Math.floor(px);
      const ty = Math.floor(py);
      return !life.world.isDangerousIce(tx, ty, true) || (knows && Math.abs(px - 48.5) < 0.9);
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
      walkTo(p.x, p.y, 1.3);
      wait(0.6);
      const s = life.subject();
      if (s?.kind === 'talk' && s.who === who) break;
      if (tries > 20) throw new Error(`Never reached ${who}: ${JSON.stringify(s)}`);
    }
    converse(who, picks, life.talkTo(who));
  }
  function converse(knot: string, picks: string[], done: () => void = () => life.save()): void {
    const runner = new DialogueRunner(storyJson, store);
    const queue = [...picks];
    runner.start(knot);
    for (let step = runner.next(); step.kind !== 'end'; step = runner.next()) {
      if (step.kind !== 'choices') continue;
      const want = queue.shift() ?? 'Leave';
      const i = step.options.findIndex((o) => o.includes(want));
      if (i < 0) throw new Error(`No "${want}" in ${step.options.join(' | ')}`);
      runner.choose(i);
    }
    done();
  }
  const outcome = (id: string) => questStatuses(store.state).find((q) => q.def.id === id)!.outcome?.id ?? null;
  return {
    place, store, told, spoken, films, walkTo, wait, talk, converse, outcome,
    get life() { return life; },
    reload() {
      life.end();
      if (store.load() !== null) throw new Error('The save could not be read.');
      life = live();
    },
  };
}
