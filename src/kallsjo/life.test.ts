import { describe, expect, it } from 'vitest';
import storyJson from '../../content/ink/main.ink';
import type { NpcId } from '../../content/data/npcs';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { SaveStorage } from '../state/save';
import { DialogueRunner } from '../systems/dialogue';
import { questStatuses } from '../systems/quests';
import { Life, type Telling } from './life';
import { onRoute, Place } from './place';
import { nearStore } from './saves';

const DT = 1 / 30;

/** The game without a screen: walking, talking, and what the page would have been told. */
function game(prepare: (store: ReturnType<typeof nearStore>) => void = () => undefined) {
  const data = new Map<string, string>();
  const storage: SaveStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
  const place = new Place();
  const store = nearStore(storage, () => DEFAULT_TUNING, place);
  prepare(store);
  const told: string[] = [];
  const spoken: string[] = [];
  const tell: Telling = {
    say: (text) => void told.push(text),
    announce: (title) => void told.push(title),
    sound: () => undefined,
    speak: (lines) => (spoken.push(...lines.map((l) => l.text)), lines.length * 3000),
    splash: () => undefined,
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
    place, store, told, spoken, walkTo, wait, talk, converse, outcome,
    get life() { return life; },
    reload() {
      life.end();
      expect(store.load()).toBe(null);
      life = live();
    },
  };
}

describe('the new Kallsjö, lived in', () => {
  it('lets both quests be finished by walking and talking', () => {
    const g = game();
    g.talk('ebbe', ["another way", 'Accept his memory']);
    expect(g.outcome('nets')).toBe('offering');
    g.talk('hermit', ['ice road', 'safe way across', 'Take his memory']);
    expect(g.store.state.flags.knows_safe_route).toBe(true);
    expect(g.outcome('ice-road')).toBe(null);
    expect(g.walkTo(48.5, 34)).toBe(true);
    expect(g.outcome('ice-road')).toBe('route');
    expect(g.store.state.wounds).toBe(0);
    expect(g.told).toContain('Quest done: The ice road');
    // The road is open again, right where it always went.
    expect(g.walkTo(37.5, 34)).toBe(true);
    expect(g.life.world.isDangerousIce(37, 39, true)).toBe(false);
    expect(g.store.state.wounds).toBe(0);
  });

  it('lets them end the dark way too: everything taken', () => {
    const g = game();
    g.talk('ebbe', ['Take everything', 'Take everything']);
    expect(g.outcome('nets')).toBe('hollowed');
    g.talk('hermit', ['ice road', 'Take everything', 'Take everything']);
    expect(g.walkTo(48.5, 34)).toBe(true);
    expect(g.outcome('ice-road')).toBe('hollowed');
    expect(g.life.people.find((p) => p.id === 'hermit')!.hollow).toBe(true);
  });

  it('leaves the way round by the shore open, as the old map does, but that is not crossing the ice', () => {
    const g = game();
    g.store.update((s) => A.setFlag(s, 'heard_ice_road', true));
    expect(g.walkTo(40.5, 9.5)).toBe(true); // the cairn: what is written there is one way to the hermit's trust
    expect(g.walkTo(37.5, 34)).toBe(true);
    expect(g.store.state.flags.crossed_cracked_ice).toBeUndefined();
    expect(g.outcome('ice-road')).toBe(null);
    expect(g.store.state.wounds).toBe(0);
  });

  it('opens the ice under her where it is cracked, and lets her climb out where it held', () => {
    const g = game();
    g.walkTo(37.5, 43);
    for (let i = 0; i < 60 && g.store.state.wounds === 0; i++) g.life.update(DT, 0, -1);
    expect(g.store.state.wounds).toBe(1);
    expect(g.store.state.flags.fell_through_cracked_ice).toBe(true);
    expect(g.life.signe.y).toBeGreaterThan(40.5);
    expect(g.life.world.isDangerousIce(g.life.tile.x, g.life.tile.y, true)).toBe(false);
    expect(g.place.isFree(g.life.signe.x, g.life.signe.y)).toBe(true);
    expect(g.store.state.flags.crossed_cracked_ice).toBeUndefined();
  });

  it('remembers it differently after the last wound: back to the last rest', () => {
    const g = game();
    g.walkTo(25.5, 82.2, 0.6);
    g.life.rest();
    for (let i = 0; i < 3; i++) g.store.update(A.addWound);
    expect(g.told).toContain('died');
    const y = g.life.signe.y;
    g.wait(1);
    g.life.update(DT, 0, -1);
    expect(g.life.signe.y).toBe(y);
    g.store.returnToLastRest();
    expect(g.store.state.wounds).toBe(0);
  });

  it('saves when she stops, and finds her there again', () => {
    const g = game();
    g.talk('gerda');
    const at = { ...g.life.signe };
    g.reload();
    expect(Math.hypot(g.life.signe.x - at.x, g.life.signe.y - at.y)).toBeLessThan(1);
    expect(g.store.state.flags.met_gerda).toBe(true);
  });

  it('lets people go about their day: they walk, meet and talk, and stay out of the water', () => {
    const g = game();
    const home = new Map(g.life.people.map((p) => [p.id, { x: p.x, y: p.y }]));
    const went = new Map<NpcId, number>();
    for (let t = 0; t < 420; t += DT) {
      g.life.update(DT, 0, 0);
      for (const p of g.life.people) {
        if (g.place.isWater(p.x, p.y)) throw new Error(`${p.id} in the water at ${p.x},${p.y}`);
        went.set(p.id, Math.max(went.get(p.id) ?? 0, Math.hypot(p.x - home.get(p.id)!.x, p.y - home.get(p.id)!.y)));
      }
    }
    for (const id of ['ebbe', 'gerda', 'olle', 'lilja'] as const) expect(went.get(id), id).toBeGreaterThan(1);
    expect(went.get('hollow')).toBe(0);
    expect(g.spoken.length).toBeGreaterThan(6);
  });

  it('can reach and talk to all seven', () => {
    const g = game();
    for (const p of g.life.people) g.talk(p.id);
    expect(Object.keys(g.store.state.impressions).length).toBeGreaterThanOrEqual(5);
  });

  it('offers her own fire from where she wakes up', () => {
    expect(game().life.subject()?.name).toBe('Rest at home');
  });

  it('says where the story goes on, once Kallsjö has no more of it', () => {
    const north = (open: boolean) => {
      const g = game((store) => store.update((s) => A.setFlag(s, 'ice_road_open', open)));
      Object.assign(g.life.signe, { x: 48.5, y: 1 });
      g.life.update(DT, 0, -1);
      return { end: g.life.atTheEnd, told: g.told.join(' ') };
    };
    expect(north(false)).toMatchObject({ end: false, told: expect.stringContaining('Not today') as string });
    expect(north(true)).toMatchObject({ end: true, told: expect.stringContaining('Järnfors') as string });
  });

  it('moves the hermit to the village fire once he has given his memory away', () => {
    const g = game((store) => store.update((s, t) => A.recordOffering(s, 'hermit', t)));
    g.wait(60);
    const hermit = g.life.people.find((p) => p.id === 'hermit')!;
    expect(Math.hypot(hermit.x - 30.5, hermit.y - 77.5)).toBeLessThan(4);
  });

  it('shows her the way she was given, and takes it away again once the road is open', () => {
    const g = game();
    const lit = () => g.place.glow.reduce((n, v, i) => n + (v > 0 && onRoute(g.place.map, (i % g.place.w) + 0.5) ? 1 : 0), 0);
    expect(lit()).toBe(0);
    g.store.update((s) => A.setFlag(s, 'knows_safe_route', true));
    expect(lit()).toBeGreaterThan(5);
    g.store.update((s) => A.setFlag(s, 'ice_road_open', true));
    expect(lit()).toBe(0);
  });
});
