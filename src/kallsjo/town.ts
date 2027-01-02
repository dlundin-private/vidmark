import type { NpcId } from '../../content/data/npcs';
import { NPCS } from '../../content/data/npcs';
import { ARN_AT, CAME_AT, EBBE_AT, EMPTIED_AT, HELPS_AT, LATE_AT, LILJA_AT, TOWNSFOLK, WALKED_AT, WANTING_AT } from '../../content/data/townsfolk';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { arnIsHere, came, cityDay, emptied, isAwake, LAST_EVENING, latecomer, walkedHere, wanting } from '../systems/kronvall';
import { lampsOut } from '../systems/quarters';
import { findPath, type WalkGrid } from '../systems/pathfinding';
import type { Folk } from './plain';
import type { Place } from './place';

// People who stand where the story has put them: everyone in Kronvall, and
// everyone in Kallsjö in spring (spring.ts). What there is to say to each of
// them is a knot, worked out when the game changes. No DOM in here.

/** Somebody who ought to be there, as the game stands now. */
export interface Wanted {
  id: string;
  name: string;
  look: Folk['look'];
  knot: string;
  at: readonly [number, number];
  /** Somebody from elsewhere in the story, whom things can be taken from. */
  npc?: NpcId;
  sits?: boolean;
  blanket?: boolean;
  hollow?: boolean;
  /** Out in the water, and never still. */
  swims?: boolean;
}

type Spot = { x: number; y: number };
const PACE = 2.6;

export class Town {
  folk: Folk[] = [];
  private knots = new Map<string, string>();
  private clock = 0;

  constructor(
    private readonly place: Place,
    private readonly grid: WalkGrid,
    private readonly state: () => Readonly<GameState>,
    private readonly who: (s: Readonly<GameState>, place: Place) => Wanted[],
  ) {
    this.settle();
  }

  knotOf(f: Folk): string {
    return this.knots.get(f.id)!;
  }

  /** Everyone where they ought to be, at once. */
  settle(): void {
    this.folk = [];
    this.sync(true);
  }

  sync(atOnce = false): void {
    const wanted = this.who(this.state(), this.place);
    for (const f of this.folk) {
      if (wanted.some((w) => w.id === f.id) || f.leaves) continue;
      // Whoever isn't wanted here any more sets off home by the gate.
      f.leaves = true;
      const { spawn } = this.place.map;
      f.way = this.wayTo(f, { x: spawn.x + 0.5, y: spawn.y + 2.5 });
    }
    for (const w of wanted) {
      this.knots.set(w.id, w.knot);
      const at = { x: w.at[0], y: w.at[1] };
      const shows = { name: w.name, look: w.look, hollow: !!w.hollow, sits: !!w.sits, blanket: !!w.blanket, swims: !!w.swims, ...(w.npc ? { npc: w.npc } : {}) };
      const f = this.folk.find((q) => q.id === w.id);
      if (!f) this.folk.push({ id: w.id, ...at, vx: 0, vy: 0, face: Math.PI / 2, stride: 0, way: [], ...shows });
      else {
        Object.assign(f, shows);
        const to = f.way.at(-1) ?? f;
        if (atOnce) Object.assign(f, { ...at, way: [] });
        else if (!w.swims && Math.hypot(to.x - at.x, to.y - at.y) > 0.6) f.way = this.wayTo(f, at);
      }
    }
  }

  private wayTo(from: Spot, to: Spot): Spot[] {
    const path = findPath(this.grid, { x: Math.floor(from.x), y: Math.floor(from.y) }, { x: Math.floor(to.x), y: Math.floor(to.y) });
    return path && path.length > 0 ? path.map((t) => ({ x: t.x + 0.5, y: t.y + 0.5 })) : [to];
  }

  update(dt: number, signe: Spot): void {
    this.clock += dt;
    for (const f of this.folk) {
      const was = { x: f.x, y: f.y };
      for (let left = PACE * dt; left > 0 && f.way.length > 0; ) {
        const to = f.way[0]!;
        const d = Math.hypot(to.x - f.x, to.y - f.y);
        const k = d <= left ? 1 : left / d;
        f.x += (to.x - f.x) * k;
        f.y += (to.y - f.y) * k;
        if (k === 1) f.way.shift();
        left -= d;
      }
      if (f.swims) {
        // Back and forth beside the jetty.
        f.x += Math.cos(this.clock * 0.9) * 0.3 * dt;
        f.y += Math.sin(this.clock * 0.6) * 0.35 * dt;
      }
      f.vx = dt > 0 ? (f.x - was.x) / dt : 0;
      f.vy = dt > 0 ? (f.y - was.y) / dt : 0;
      const speed = Math.hypot(f.vx, f.vy);
      f.stride += speed * dt * 2.7;
      if (speed > 0.4) f.face = Math.atan2(f.vy, f.vx);
      // Those who have sat down don't look up, and a Hollow doesn't either.
      else if (!f.hollow && !f.sits && Math.hypot(signe.x - f.x, signe.y - f.y) < 4) f.face = Math.atan2(signe.y - f.y, signe.x - f.x);
    }
    this.folk = this.folk.filter((f) => !f.leaves || f.way.length > 0);
  }

  near(at: Spot, reach: number): Folk | null {
    let best: Folk | null = null;
    for (const f of this.folk) {
      const d = Math.hypot(f.x - at.x, f.y - at.y);
      if (f.way.length === 0 && d < reach) [best, reach] = [f, d];
    }
    return best;
  }
}

const nameOf = (id: NpcId): string => NPCS.find((n) => n.id === id)!.name;

/** Everyone in Kronvall today. */
export function inKronvall(s: Readonly<GameState>, place: Place): Wanted[] {
  const { numbers } = place.map;
  const day = cityDay(s);
  const out = (at: readonly [number, number]) => lampsOut(s, numbers, { x: at[0], y: at[1] });
  const list: Wanted[] = [];
  /** One of Maren's own: where the lamps are out, they have sat down. */
  const hers = (id: string, name: string, look: Folk['look'], knot: string, at: readonly [number, number], awakeKnot = knot, npc?: NpcId) => {
    const dark = out(at);
    const sits = dark && !isAwake(s, id);
    list.push({ id, name, look, at, sits, blanket: sits && !!s.flags[`blanket_${id}`], knot: sits ? `kron_sits:${name}:${id}` : dark ? awakeKnot : knot, ...(npc ? { npc } : {}) });
  };
  for (const p of TOWNSFOLK) {
    // Whoever has got herself back doesn't sit down with the others.
    if (p.id === 'tove' && s.flags.tove_told) list.push({ id: p.id, name: p.name, look: p.look, at: p.at, knot: p.knot! });
    else hers(p.id, p.name, p.look, p.knot ?? `kron_passer:${p.name}:${p.words}`, p.at, p.knot ?? `kron_sits:${p.name}:${p.id}`);
  }
  walkedHere(s).slice(0, WALKED_AT.length).forEach((id, i) => hers(id, nameOf(id), id as Folk['look'], `kron_walked:${id}:${nameOf(id)}`, WALKED_AT[i]!));
  const lilja = s.npcs.lilja;
  list.push({ id: 'lilja', npc: 'lilja', name: A.hasKeepsake(s as GameState, 'swim') ? 'Lilja' : 'the girl', look: 'lilja', hollow: lilja.hollowed, sits: lilja.hollowed, at: lilja.hollowed ? [15.6, 24.6] : LILJA_AT, knot: 'kron_lilja' });
  if (arnIsHere(s)) list.push({ id: 'arn', name: nameOf('arn'), look: 'arn', at: ARN_AT, knot: 'kron_arn' });
  const late = latecomer(s);
  if (!s.flags.alma_home || s.npcs[late].hollowed) list.push({ id: late, npc: late, name: nameOf(late), look: late, hollow: s.npcs[late].hollowed, at: LATE_AT, knot: late === 'alma' ? 'alma' : `kron_${late}` });

  const here = new Set<string>([...list.map((w) => w.id), 'lilja', 'arn', late, ...came(s)]);
  came(s).forEach((id, i) => {
    if (s.npcs[id].hollowed) return;
    list.push({ id, name: nameOf(id), look: id as Folk['look'], at: (id === 'ebbe' ? EBBE_AT : day >= LAST_EVENING ? HELPS_AT[id] : undefined) ?? CAME_AT[i]!, knot: `kron_came:${id}` });
  });
  if (day >= LAST_EVENING) {
    emptied(s).filter((id) => !here.has(id)).slice(0, EMPTIED_AT.length).forEach((id, i) => list.push({ id, name: nameOf(id), look: id as Folk['look'], hollow: true, at: EMPTIED_AT[i]!, knot: `kron_emptied:${nameOf(id)}` }));
    wanting(s).filter((id) => !here.has(id)).slice(0, WANTING_AT.length).forEach((id, i) => list.push({ id, name: nameOf(id), look: id as Folk['look'], at: WANTING_AT[i]!, knot: `kron_wanting:${nameOf(id)}` }));
  }
  return list;
}
