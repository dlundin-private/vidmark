import type { NpcId } from '../../content/data/npcs';
import { TROUBLES, type FolkLook, type TroubleDef, type TroubleId } from '../../content/data/troubles';
import type { Body } from '../look/scene';
import type { Villager } from '../look/cast';
import type { GameState } from '../state/GameState';
import { dayOf, FLAG_GUEST_FATE, guestOf, helpOf, LAST_DAY, waiting } from '../systems/days';
import { fieldEnd, theyStandThere } from '../systems/field';
import { findPath, type WalkGrid } from '../systems/pathfinding';
import type { Place } from './place';

// The people of the two villages on Gråslätten who have some trouble, and
// whoever has walked here: where they are at any moment, and what there is to
// say to them (docs/chapter-4-graslatten.md, steps 3 to 7). They are not in
// content/data/npcs.ts, since nothing can be taken from them. No DOM in here.

export interface Folk extends Body {
  /** One of those with some trouble, or 'guest'; in Kronvall, whoever it is (town.ts). */
  id: string;
  /** What the drawing goes by; Lilja has a look of her own. */
  look: Villager | FolkLook | 'lilja';
  name: string;
  face: number;
  stride: number;
  hollow: boolean;
  /** On the ground, where they stood; with something round their shoulders. */
  sits?: boolean;
  blanket?: boolean;
  /** Out in the water (Kallsjö in spring). */
  swims?: boolean;
  /** Somebody things can be taken from. */
  npc?: NpcId;
  /** On their way off the map. */
  leaves?: boolean;
  /** What is left of the way, if they are walking somewhere. */
  way: { x: number; y: number }[];
}

type Spot = { x: number; y: number };
/** Those who live here walk a little slower than she does: she can keep up. */
const PACE = 3.4;

/** What there is to say to somebody now, as a knot (with its words after it). */
export function knotOf(s: Readonly<GameState>, who: string): string {
  if (who === 'guest') return 'guest';
  const id = who as TroubleId;
  const help = helpOf(s, id);
  if (theyStandThere(s)) return `on_the_line:${id}`;
  if (help === null) return `trouble_${id}`;
  if (help === 'going') return `slow_${id}`;
  // Whoever has been reached into on the field is as well as those whom she touched.
  if (fieldEnd(s) === 'thankful') return `so_well:${TROUBLES.find((q) => q.id === id)!.name}`;
  return `after_${id}`;
}

export class Plain {
  folk: Folk[] = [];
  private readonly spots: Record<string, number>;

  constructor(
    private readonly place: Place,
    private readonly grid: WalkGrid,
    private readonly state: () => Readonly<GameState>,
  ) {
    this.spots = place.map.numbers;
    this.settle();
  }

  knotOf(f: Folk): string {
    return knotOf(this.state(), f.id);
  }

  private spot(name: string): Spot {
    return { x: this.spots[`${name}X`]! + 0.5, y: this.spots[`${name}Y`]! + 0.5 };
  }

  /** Where somebody ought to be, or null if they are not to be met today. */
  private whereIs(q: TroubleDef): Spot | null {
    const s = this.state();
    const help = helpOf(s, q.id);
    const day = dayOf(s);
    if (theyStandThere(s)) {
      // Seven from each side, along a line.
      const i = TROUBLES.filter((o) => o.side === q.side).indexOf(q);
      const [back, y] = ([[0, 37], [0, 41], [1.1, 36], [1.1, 42], [1.1, 40.6], [0, 35], [1.8, 38]] as const)[i]!;
      return { x: (q.side === 'east' ? 42 + back : 38 - back) + 0.5, y: y + 0.5 };
    }
    if (help === null) {
      const i = waiting(s).indexOf(q);
      return i < 0 ? null : this.spot(`queue${i}`);
    }
    // They come back, those who are so well, and stand there.
    if (help === 'quick' && day >= 4 && day <= LAST_DAY && !fieldEnd(s)) return this.spot(`waits${TROUBLES.indexOf(q)}`);
    return this.spot(`${q.id}Home`);
  }

  /** Everyone where they ought to be, at once: a new day, or the game taken up again. */
  settle(): void {
    this.folk = [];
    this.sync(true);
  }

  /** The state has changed: some go home, some come. */
  sync(atOnce = false): void {
    const s = this.state();
    const guest = guestOf(s);
    const wanted: { id: Folk['id']; name: string; look: Folk['look']; at: Spot }[] = [];
    for (const q of TROUBLES) {
      const at = guest?.id === `t_${q.id}` ? null : this.whereIs(q);
      if (at) wanted.push({ id: q.id, name: q.name, look: q.look, at });
    }
    if (guest) wanted.push({ id: 'guest', name: guest.name, look: guest.npc ? (guest.npc as Exclude<NpcId, 'lilja'> | 'lilja') : TROUBLES.find((q) => `t_${q.id}` === guest.id)!.look, at: { x: 42.5, y: 58.5 } });
    // Whoever she sent home by leaning on it goes, and is not seen again.
    this.folk = this.folk.filter((f) => wanted.some((w) => w.id === f.id) || (f.id === 'guest' && s.flags[FLAG_GUEST_FATE] === 'leaned' && f.y < this.place.h - 2));
    for (const w of wanted) {
      const f = this.folk.find((q) => q.id === w.id);
      if (!f) this.folk.push({ id: w.id, name: w.name, look: w.look, x: w.at.x, y: w.at.y, vx: 0, vy: 0, face: Math.PI / 2, stride: 0, hollow: false, way: [] });
      else if (atOnce) Object.assign(f, { x: w.at.x, y: w.at.y, way: [] });
      else {
        const to = f.way.at(-1) ?? f;
        if (Math.hypot(to.x - w.at.x, to.y - w.at.y) > 0.6) f.way = this.wayTo(f, w.at);
      }
    }
    const gone = this.folk.find((f) => f.id === 'guest' && !guest);
    if (gone && gone.way.length === 0) gone.way = this.wayTo(gone, { x: 40.5, y: this.place.h - 1.5 });
  }

  private wayTo(from: Spot, to: Spot): Spot[] {
    const path = findPath(this.grid, { x: Math.floor(from.x), y: Math.floor(from.y) }, { x: Math.floor(to.x), y: Math.floor(to.y) });
    return path && path.length > 0 ? path.map((t) => ({ x: t.x + 0.5, y: t.y + 0.5 })) : [to];
  }

  update(dt: number, signe: Spot): void {
    for (const f of this.folk) {
      let left = PACE * dt;
      const was = { x: f.x, y: f.y };
      while (left > 0 && f.way.length > 0) {
        const to = f.way[0]!;
        const d = Math.hypot(to.x - f.x, to.y - f.y);
        if (d <= left) {
          Object.assign(f, { x: to.x, y: to.y });
          f.way.shift();
          left -= d;
        } else {
          f.x += ((to.x - f.x) / d) * left;
          f.y += ((to.y - f.y) / d) * left;
          left = 0;
        }
      }
      f.vx = dt > 0 ? (f.x - was.x) / dt : 0;
      f.vy = dt > 0 ? (f.y - was.y) / dt : 0;
      const speed = Math.hypot(f.vx, f.vy);
      f.stride += speed * dt * 2.7;
      if (speed > 0.4) f.face = Math.atan2(f.vy, f.vx);
      else if (Math.hypot(signe.x - f.x, signe.y - f.y) < 5) f.face = Math.atan2(signe.y - f.y, signe.x - f.x);
    }
    const gone = this.folk.findIndex((f) => f.id === 'guest' && !guestOf(this.state()) && f.way.length === 0);
    if (gone >= 0) this.folk.splice(gone, 1);
  }

  /** Whoever stands close enough to talk to. Nobody is stopped on their way home. */
  near(at: Spot, reach: number): Folk | null {
    let best: Folk | null = null;
    for (const f of this.folk) {
      const d = Math.hypot(f.x - at.x, f.y - at.y);
      if (f.way.length === 0 && d < reach) [best, reach] = [f, d];
    }
    return best;
  }
}
