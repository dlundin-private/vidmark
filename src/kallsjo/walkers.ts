import type { WalkerDef, WalkerId } from '../../content/data/walkers';
import type { Tuning } from '../../content/data/tuning';
import type { Villager } from '../look/cast';
import type { Body, Point } from '../look/scene';
import type { GameState } from '../state/GameState';
import { hurry, walkedTo, walking } from '../systems/night';
import type { Place } from './place';

// Those who walk north in the night, along the poles, until something turns
// them round. No DOM and no pictures in here.

export interface Walker extends Body {
  id: WalkerId;
  def: WalkerDef;
  look: Villager;
  face: number;
  stride: number;
  hollow: boolean;
  /** north: walking. home: turned round. still: emptied where they stood. */
  state: 'north' | 'home' | 'still';
  /** How far along the way they are on, in squares. */
  d: number;
  /** Seconds they stand and listen before they go on. */
  hold: number;
  /** Not to be reached with anything now. */
  down: boolean;
}

/** A line of points, and how far along it each of them is. */
export class Line {
  private readonly at: number[] = [0];
  constructor(readonly points: readonly Point[]) {
    for (let i = 1; i < points.length; i++) this.at.push(this.at[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y));
  }
  get length(): number {
    return this.at.at(-1)!;
  }
  /** The point this far along, and the way it goes there. */
  spot(d: number): Point & { face: number } {
    const i = Math.max(1, this.at.findIndex((a) => a >= Math.min(d, this.length)));
    const [a, b] = [this.points[i - 1]!, this.points[i]!];
    const k = Math.max(0, Math.min(1, (d - this.at[i - 1]!) / Math.max(0.001, this.at[i]! - this.at[i - 1]!)));
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, face: Math.atan2(b.y - a.y, b.x - a.x) };
  }
  /** Whether it goes this near a point, from this far along it. */
  passes(p: Point, reach: number, from: number): boolean {
    for (let d = from; d < this.length; d += 0.4) {
      const at = this.spot(d);
      if (Math.hypot(at.x - p.x, at.y - p.y) <= reach) return true;
    }
    return false;
  }
  /** From this far along, back to where it begins. */
  back(d: number): Point[] {
    return [this.spot(d), ...this.points.filter((_, i) => this.at[i]! < d).reverse()];
  }
}

const way = (place: Place, name: string): Point[] => place.ways.find((w) => w.name === name)!.points;

/** The roads from the north gate to the sled; both end at the mark. */
export function roads(place: Place): Record<WalkerDef['road'], Line> {
  const { markX, markY } = place.map.numbers;
  const mark = { x: markX!, y: markY! + 0.6 };
  return {
    'moor-road': new Line(way(place, 'moor-road')),
    'old-road': new Line([...way(place, 'old-road'), { x: 36, y: 12.4 }, mark]),
  };
}

export class Walkers {
  readonly all: Walker[];
  private readonly roads: Record<WalkerDef['road'], Line>;
  private readonly homeward = new Map<WalkerId, Line>();

  constructor(
    private readonly place: Place,
    private readonly state: () => Readonly<GameState>,
    private readonly tuning: () => Tuning,
    /** Someone has come up to the lanterns, and there is somebody there to take them. */
    private readonly there: (w: Walker) => void,
    private readonly taken: () => boolean = () => true,
  ) {
    this.roads = roads(place);
    this.all = walking(state()).map((def) => {
      const d = walkedTo(state(), def.id)!;
      const at = this.roads[def.road].spot(d);
      return { id: def.id, def, look: def.look, x: at.x, y: at.y, vx: 0, vy: 0, face: at.face, stride: d, hollow: false, state: 'north', d, hold: 0, down: false };
    });
  }

  update(dt: number): void {
    const t = this.tuning();
    for (const w of [...this.all]) {
      if (w.hold > 0) w.hold -= dt;
      if (w.state === 'still' || w.hold > 0) {
        w.vx = w.vy = 0;
        continue;
      }
      if (w.state === 'north' && w.d >= this.roads[w.def.road].length && !this.taken()) {
        // Nobody comes. They stand there and look north.
        Object.assign(w, { vx: 0, vy: 0, face: -Math.PI / 2 });
        continue;
      }
      const line = w.state === 'north' ? this.roads[w.def.road] : this.homeward.get(w.id)!;
      const speed = w.state === 'home' ? t.walkerHome : t.walkerSpeed * (1 + t.walkerHurry * hurry(this.state(), w.id));
      w.d = w.state === 'north' ? Math.min(line.length, w.d + speed * dt) : w.d + speed * dt;
      const { x, y, face } = line.spot(w.d);
      Object.assign(w, { vx: (x - w.x) / dt, vy: (y - w.y) / dt, x, y, face, stride: w.stride + speed * dt * 2.7 });
      if (w.d < line.length) continue;
      if (w.state === 'north' && !this.taken()) continue;
      this.all.splice(this.all.indexOf(w), 1);
      if (w.state === 'north') this.there(w);
    }
  }

  /** Whoever is still going north within reach of a point, nearest first. */
  near(p: Point, reach: number): Walker[] {
    const far = (w: Walker) => Math.hypot(w.x - p.x, w.y - p.y);
    return this.all.filter((w) => w.state === 'north' && far(w) <= reach).sort((a, b) => far(a) - far(b));
  }

  /** They look at their feet, and go home. */
  turn(w: Walker): void {
    if (w.state !== 'north') return;
    const { x, y } = w;
    const back = this.roads[w.def.road].back(w.d);
    this.homeward.set(w.id, new Line([{ x, y }, ...back, ...[...way(this.place, 'past-the-hall')].reverse()]));
    Object.assign(w, { state: 'home', d: 0, hold: 1.2, down: true });
  }

  /** Someone from the mark goes: home, by the way the others came, or off north with the sled's other people. */
  leaves(id: 'vidar' | 'warden1' | 'warden2', at: Point): void {
    const look = id === 'vidar' ? 'vidar' : 'warden';
    const def: WalkerDef = { id, called: '', look, night: 2, road: 'moor-road', from: 1 };
    const road = this.roads['moor-road'];
    const way_ = id === 'vidar' ? [...road.back(road.length), ...[...way(this.place, 'past-the-hall')].reverse()] : way(this.place, 'north');
    this.homeward.set(id, new Line([{ ...at }, ...way_]));
    this.all.push({ id, def, look, x: at.x, y: at.y, vx: 0, vy: 0, face: Math.PI / 2, stride: 0, hollow: false, state: 'home', d: 0, hold: 1.2, down: true });
  }

  /** There is nobody left in there to walk. */
  empty(w: Walker): void {
    Object.assign(w, { state: 'still', hollow: true, down: true, vx: 0, vy: 0 });
  }

  /** Their footprints, by square: from the gate to where each of them is. */
  prints(): Set<string> {
    const out = new Set<string>();
    for (const w of this.all) {
      if (w.state !== 'north') continue;
      for (let d = 0; d < w.d - 0.6; d += 0.7) {
        const p = this.roads[w.def.road].spot(d);
        out.add(`${Math.floor(p.x)},${Math.floor(p.y)}`);
      }
    }
    return out;
  }
}
