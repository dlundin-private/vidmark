import type { Tuning } from '../../content/data/tuning';
import type { Body, Point } from '../look/scene';
import type { Place } from './place';

// A fight as it happens (docs/new-look.md, step 4; Daniel: live, as in One
// Night). They circle, crouch, and leap for where she is going; what they leap
// over, into or onto decides how it goes. Craft never touches them (the domain
// rule): it is the ice under them and the things thrown at them that do.
//
// The wolves on the ice road, in Järnfors the cramp-thieves on the dam's
// crest, in Runhem Kronvall's wardens at the north mark, and on Gråslätten both villages: they move alike,
// but people have bars and staffs instead of teeth, and nobody drowns. No DOM and no game state in here: what happens is told through hooks.

export type FoeState = 'prowl' | 'tell' | 'lunge' | 'rest' | 'stunned' | 'drown' | 'frozen' | 'flee' | 'blank' | 'calm' | 'yield';

export interface Foe extends Body {
  id: number;
  state: FoeState;
  /** Seconds left in the state. */
  t: number;
  /** Which way round it circles, and how far out. */
  turn: 1 | -1;
  ring: number;
  aimX: number;
  aimY: number;
  hurt: number;
  face: number;
  stride: number;
  bit: boolean;
  /** Thought: it will leap for where she isn't, once. */
  fooled: boolean;
  /** Seconds it keeps away from her, frightened. */
  scared: number;
  /** Out of the fight, whichever way. */
  down: boolean;
}

export interface FoeHooks {
  bite(f: Foe): void;
  /** Head first into something, or something into it. */
  thud(f: Foe): void;
  /** The ice, or a plank, gives way under it. */
  through(f: Foe): void;
  /** It has had enough, and runs. */
  fled(f: Foe): void;
  /** Whether what it stands on breaks under it here. */
  breaks(f: Foe): boolean;
  /** Half of them down: the rest give up. `from`: where each of them turned. */
  over(from: Point[]): void;
}

type FoeTuning = Pick<Tuning, 'foeTell' | 'foeLeap' | 'foeStun' | 'foeRest' | 'wolfHitsToFlee'>;

const R = 0.35;
/** Seconds in the water before it is gone. */
const SINKS = 2.6;
/** Further away than this they lose her, and wait. */
const LOST = 17;
/** Gone this far, one that flees is out of the story. */
const AWAY = 22;

const len = Math.hypot;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Foes {
  readonly all: Foe[];
  private readonly count: number;
  private over = false;
  private time = 0;
  /** One at a time: when the next may leap. */
  private next = 0;
  /** Seconds she still sees where they are going. */
  private seen = 0;

  constructor(
    readonly kind: 'wolf' | 'thief' | 'warden' | 'villager',
    starts: readonly Point[],
    private readonly place: Place,
    private readonly hooks: FoeHooks,
    private readonly tuning: () => FoeTuning,
    private readonly random: () => number,
    /** How many there were from the start, if some are already down (a reload in the middle of it). */
    count = starts.length,
    /** One who yields instead of running: Knut, or Vidar. */
    readonly leader: number | null = null,
    /** Where they won't go by choice. */
    private readonly keepOff: (x: number, y: number) => boolean = () => false,
    /** Where they run to when they have had enough, and are gone. */
    private readonly exit: Point | null = null,
  ) {
    this.count = count;
    this.all = starts.map((p, id) => ({
      id, x: p.x, y: p.y, vx: 0, vy: 0, state: 'prowl', t: 2 + random() * 2, turn: random() < 0.5 ? 1 : -1, ring: 3.9 + random() * 1.6,
      aimX: 0, aimY: 0, hurt: 0, face: Math.PI / 2, stride: 0, bit: false, fooled: false, scared: 0, down: false,
    }));
  }

  /** Whether they are still after her. */
  get hunting(): boolean {
    return !this.over;
  }

  get downCount(): number {
    return this.count - this.all.filter((f) => !f.down).length;
  }

  update(dt: number, signe: Body, safe: boolean): void {
    this.time += dt;
    this.seen -= dt;
    for (const f of this.all) this.move(f, dt, signe, safe);
    for (let i = this.all.length - 1; i >= 0; i--) {
      const f = this.all[i]!;
      const out = this.exit && (f.state === 'flee' || f.state === 'blank') && len(f.x - this.exit.x, f.y - this.exit.y) < 1.3;
      if (out || (['drown', 'flee', 'blank'].includes(f.state) && f.t <= 0) || ((f.state === 'flee' || f.state === 'blank') && len(f.x - signe.x, f.y - signe.y) > AWAY)) this.all.splice(i, 1);
    }
  }

  /** One within reach that can't get away: everything can be taken from it. */
  helpless(at: Point, reach = 1.8): Foe | null {
    let best: Foe | null = null;
    let near = reach;
    for (const f of this.all) {
      if (this.kind !== 'wolf' && f.id !== this.leader) continue;
      if (!['stunned', 'rest', 'frozen', 'calm', 'yield'].includes(f.state)) continue;
      const d = len(f.x - at.x, f.y - at.y);
      if (d < near) [best, near] = [f, d];
    }
    return best;
  }

  /** Something pushed slams into it. */
  strike(f: Foe, vx: number, vy: number): void {
    f.vx = vx * 0.8;
    f.vy = vy * 0.8;
    f.hurt++;
    this.hooks.thud(f);
    if (f.hurt >= this.tuning().wolfHitsToFlee) this.giveUp(f);
    else this.set(f, 'stunned', this.tuning().foeStun);
    this.check();
  }

  /** The water closes round one that is in it: it can't get out, and it doesn't go down. */
  freeze(f: Foe): void {
    f.vx = f.vy = 0;
    this.set(f, 'frozen', Infinity);
  }

  /** Nobody left in it. */
  empty(f: Foe): void {
    this.set(f, 'blank', this.leaves);
    f.down = true;
    this.check();
  }

  /** Kin: for a while it has nothing against anyone. */
  calm(f: Foe, seconds: number): void {
    f.vx = f.vy = 0;
    this.set(f, 'calm', seconds);
  }

  /** Thought: it hears her, close by, where she isn't. */
  fool(f: Foe, signe: Point): void {
    f.fooled = true;
    if (f.state === 'tell') this.misled(f, signe);
  }

  /** Straight away from her, whatever is there. */
  private misled(f: Foe, signe: Point): void {
    f.fooled = false;
    f.aimX = f.x * 2 - signe.x;
    f.aimY = f.y * 2 - signe.y;
  }

  /** Thought: those this near to her keep away for a while. */
  frighten(at: Point, reach: number, seconds: number): void {
    for (const f of this.all) {
      if (f.down || len(f.x - at.x, f.y - at.y) > reach) continue;
      f.scared = seconds;
      if (f.state === 'tell') this.set(f, 'prowl', 1);
    }
  }

  /** Thought: for a while she knows what they mean to do before they do. */
  read(seconds: number): void {
    this.seen = seconds;
  }

  /** While she sees it: who will leap, and for where. The next one first. */
  foresee(signe: Body): { f: Foe; x: number; y: number }[] {
    if (this.seen <= 0 || this.over) return [];
    return this.all
      .filter((f) => !f.down && f.state === 'prowl' && f.scared <= 0)
      .sort((a, b) => a.t - b.t)
      .map((f) => (f.fooled ? { f, x: f.x * 2 - signe.x, y: f.y * 2 - signe.y } : { f, x: signe.x + signe.vx * 0.35, y: signe.y + signe.vy * 0.35 }));
  }

  /** Those with somewhere to run to are gone after a while, even if they never got there. */
  private get leaves(): number {
    return this.exit ? 12 : Infinity;
  }

  /** One who yielded gets up and goes. */
  release(f: Foe): void {
    this.set(f, 'flee', this.leaves);
  }

  /** This one leaves the fight of its own accord. */
  quit(f: Foe): void {
    f.vx = f.vy = 0;
    this.giveUp(f);
    this.check();
  }

  /** Thought: he was somebody before, and stands there with it. */
  halt(f: Foe): void {
    f.vx = f.vy = 0;
    f.down = true;
    this.set(f, 'yield', Infinity);
    this.check();
  }

  /** It ends without them: they lose interest and go. */
  scatter(): void {
    this.over = true;
    for (const f of this.all) if (!f.down) this.giveUp(f);
  }

  /** Whatever is under it is gone. */
  sink(f: Foe): void {
    if (f.state === 'drown' || f.state === 'frozen') return;
    this.set(f, 'drown', SINKS);
    f.vx *= 0.3;
    f.vy *= 0.3;
    f.down = true;
    this.hooks.through(f);
    this.check();
  }

  private set(f: Foe, state: FoeState, t: number): void {
    f.state = state;
    f.t = t;
    f.bit = false;
  }

  private giveUp(f: Foe): void {
    f.down = true;
    if (f.id === this.leader) {
      f.vx = f.vy = 0;
      this.set(f, 'yield', Infinity);
      return;
    }
    this.set(f, 'flee', this.leaves);
    this.hooks.fled(f);
  }

  private check(): void {
    if (this.over || this.downCount < Math.ceil(this.count / 2)) return;
    this.over = true;
    const from = this.all.filter((f) => !f.down || f.state === 'flee').map((f) => ({ x: f.x, y: f.y }));
    for (const f of this.all) if (!f.down) this.giveUp(f);
    this.hooks.over(from);
  }

  private move(f: Foe, dt: number, signe: Body, safe: boolean): void {
    const t = this.tuning();
    f.t -= dt;
    f.scared -= dt;
    if (f.state === 'drown') {
      f.vx *= Math.exp(-4 * dt);
      f.vy *= Math.exp(-4 * dt);
      f.x += (f.vx + Math.sin(this.time * 9 + f.id) * 0.4) * dt;
      f.y += f.vy * dt;
      return;
    }
    if (f.state === 'frozen' || f.state === 'yield') return;
    if (this.place.isWater(f.x, f.y) || this.hooks.breaks(f)) return this.sink(f);
    const go = (dx: number, dy: number, speed: number, grip: number) => {
      const k = 1 - Math.exp(-grip * dt);
      f.vx += (dx * speed - f.vx) * k;
      f.vy += (dy * speed - f.vy) * k;
      if (len(f.vx, f.vy) > 0.4) f.face = Math.atan2(f.vy, f.vx);
    };
    const d = len(signe.x - f.x, signe.y - f.y) || 1;
    const ux = (signe.x - f.x) / d;
    const uy = (signe.y - f.y) / d;
    switch (f.state) {
      case 'stunned':
        go(0, 0, 0, 1.6);
        if (f.t <= 0) this.set(f, 'prowl', 1.5);
        break;
      case 'calm':
      case 'rest':
        go(0, 0, 0, 5);
        if (f.t <= 0) this.set(f, 'prowl', 1 + this.random() * 2);
        break;
      case 'blank':
      case 'flee': {
        // Off the way it came: north, and away from her.
        const { exit } = this;
        const way = exit ? len(exit.x - f.x, exit.y - f.y) || 1 : 1;
        const dir = exit ? this.steer(f, (exit.x - f.x) / way, (exit.y - f.y) / way, 0.9) : this.steer(f, -ux, -uy - 0.6, 0.9);
        go(dir?.x ?? 0, dir?.y ?? 0, f.state === 'blank' ? 1 : 5.8, 4);
        break;
      }
      case 'prowl': {
        if (d > LOST) {
          go(0, 0, 0, 4);
          break;
        }
        // Circle, keeping the ring's distance; close in when far away.
        const pull = f.scared > 0 ? -1 : clamp((d - f.ring) / 2, -1, 1);
        const dir = this.steer(f, ux * pull - uy * f.turn * 0.8, uy * pull + ux * f.turn * 0.8, 1);
        if (!dir) f.turn = f.turn === 1 ? -1 : 1;
        go(dir?.x ?? 0, dir?.y ?? 0, d > 7 ? 6 : 4.6, 4);
        const busy = this.all.some((o) => o.state === 'tell' || o.state === 'lunge') || this.time < this.next;
        if (f.t <= 0 && f.scared <= 0 && d < f.ring + 1.8 && !busy && !safe && (f.fooled || this.clearLeap(f, signe))) {
          this.set(f, 'tell', t.foeTell);
          // It leaps for where she will be.
          f.aimX = signe.x + signe.vx * 0.35;
          f.aimY = signe.y + signe.vy * 0.35;
          if (f.fooled) this.misled(f, signe);
        }
        break;
      }
      case 'tell':
        go(0, 0, 0, 10);
        f.face = Math.atan2(f.aimY - f.y, f.aimX - f.x);
        if (f.t <= 0) {
          this.set(f, 'lunge', 0.62);
          f.vx = Math.cos(f.face) * t.foeLeap;
          f.vy = Math.sin(f.face) * t.foeLeap;
        }
        break;
      case 'lunge':
        if (!f.bit && d < 0.74) {
          f.bit = true;
          this.hooks.bite(f);
          f.vx *= 0.1;
          f.vy *= 0.1;
          f.t = 0;
        }
        if (f.t <= 0) {
          this.set(f, 'rest', t.foeRest);
          this.next = this.time + 0.6 + this.random() * 0.8;
        }
        break;
    }
    this.step(f, dt);
  }

  /** It leaps only when nothing it can see is in the way. What lies behind her, if she isn't there any more, is another matter. */
  private clearLeap(f: Foe, to: Point): boolean {
    const d = len(to.x - f.x, to.y - f.y);
    for (let s = 0.4; s < d; s += 0.4) {
      const x = f.x + ((to.x - f.x) * s) / d;
      const y = f.y + ((to.y - f.y) * s) / d;
      if (this.place.isThin(x, y) || this.place.isWater(x, y) || this.place.solid(x, y, R) || (this.place.bump(x, y, R) && d - s > 0.6)) return false;
    }
    return true;
  }

  private step(f: Foe, dt: number): void {
    const { place } = this;
    const fast = f.state === 'lunge';
    let hit = false;
    // On its own feet it stops at the edge of thin ice; leaping, or thrown, it can't.
    const wary = f.state !== 'lunge' && f.state !== 'stunned' && f.state !== 'rest';
    const edge = (px: number, py: number) => wary && (place.isWater(px, py) || place.isThin(px, py));
    const x = f.x + f.vx * dt;
    if (!edge(x, f.y) && !place.solid(x, f.y, R) && !(place.bump(x, f.y, R) && !place.bump(f.x, f.y, R))) f.x = x;
    else [f.vx, hit] = [f.vx * -0.3, Math.abs(f.vx) > 4];
    const y = f.y + f.vy * dt;
    if (!edge(f.x, y) && !place.solid(f.x, y, R) && !(place.bump(f.x, y, R) && !place.bump(f.x, f.y, R))) f.y = y;
    else [f.vy, hit] = [f.vy * -0.3, hit || Math.abs(f.vy) > 4];
    f.stride += len(f.vx, f.vy) * dt * 2.7;
    if (fast && hit) {
      f.hurt++;
      this.hooks.thud(f);
      if (f.hurt >= this.tuning().wolfHitsToFlee) this.giveUp(f);
      else this.set(f, 'stunned', this.tuning().foeStun);
      this.check();
    }
  }

  /** The nearest clear way to where it wants to go. It knows ice, and keeps off the thin while it has a choice; it forgets when it leaps. */
  private steer(f: Foe, dx: number, dy: number, ahead: number): Point | null {
    if (len(dx, dy) < 0.05) return { x: 0, y: 0 };
    const base = Math.atan2(dy, dx);
    for (const careful of [true, false]) {
      for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2]) {
        const x = Math.cos(base + off);
        const y = Math.sin(base + off);
        const clear = [0.5, 1].every((k) => {
          const px = f.x + x * ahead * k;
          const py = f.y + y * ahead * k;
          return !this.place.solid(px, py, R) && !this.place.isWater(px, py) && !this.place.bump(px, py, R * 0.8) && !(careful && (this.place.isThin(px, py) || this.keepOff(px, py)));
        });
        if (clear) return { x, y };
      }
      // Standing somewhere it wouldn't have chosen, it may walk out of it; otherwise it would rather stand still.
      if (careful && !this.place.isThin(f.x, f.y) && !this.keepOff(f.x, f.y)) return null;
    }
    return null;
  }
}
