import { HOME_Y, H, ICE, NO_PREP, Night, OPEN, THIN, W, type Input, type Keepsake, type Prep } from './sim';

// Plays the night, for tests and tuning: walks the cheapest way to Lilja and
// home, bridges water, lights braziers when cold, and (if quick) jumps aside
// when a wolf crouches. It does not use crates or fish: a person should do better.

export interface BotOptions {
  dodges?: boolean;
  /** Burned before the night starts, to see what each is worth. */
  burned?: Keepsake[];
  casts?: boolean;
  /** What the evening gave her. */
  prep?: Partial<Prep>;
  /** Gives up after this many seconds of night. */
  patience?: number;
}

export interface BotResult {
  won: boolean;
  cause: string | null;
  time: number;
  found: number | null;
  wounds: number;
  burned: number;
}

const DT = 1 / 30;

export function playNight(seed: number, o: BotOptions = {}): BotResult {
  const n = new Night(seed, { ...NO_PREP, ...o.prep });
  for (const k of o.burned ?? []) n.kept.delete(k);
  let found: number | null = null;
  let path: number[] = [];
  let think = 0;
  while (!n.over && n.time < (o.patience ?? 900)) {
    think -= DT;
    const s = n.signe;
    const cold = n.warmth < 55 && !n.byFire(s.x, s.y);
    const brazier = cold ? n.things.filter((t) => t.kind === 'brazier').sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0] : undefined;
    const warmUp = n.byFire(s.x, s.y) && (n.warmth < 92 || n.power < n.maxPower) && !(n.lilja.found && s.y > HOME_Y - 4);
    const goal = brazier && Math.hypot(brazier.x - s.x, brazier.y - s.y) < 16 ? brazier : n.lilja.found && Math.hypot(n.lilja.x - s.x, n.lilja.y - s.y) < 6 ? { x: W / 2, y: HOME_Y + 2 } : n.lilja;
    if (think <= 0) {
      think = 0.4;
      path = route(n, goal.x, goal.y);
    }
    if (brazier && Math.hypot(brazier.x - s.x, brazier.y - s.y) < 4 && brazier.fire <= 0 && n.power >= 1) n.cast('mend', brazier.x, brazier.y);
    let input: Input = { mx: 0, my: 0 };
    const next = path.find((i) => Math.hypot((i % W) + 0.5 - s.x, Math.floor(i / W) + 0.5 - s.y) > 0.8) ?? path.at(-1);
    if (next !== undefined && !warmUp) {
      input = { mx: (next % W) + 0.5 - s.x, my: Math.floor(next / W) + 0.5 - s.y };
      const ahead = path.slice(0, 5).find((i) => n.ground[i] === ICE && n.ice[i] === OPEN);
      if (ahead !== undefined && o.casts !== false) {
        const ax = (ahead % W) + 0.5;
        const ay = Math.floor(ahead / W) + 0.5;
        if (n.power < 1) {
          const burn = (['story', 'shame', 'coat', 'swim'] as const).find((k) => n.kept.has(k));
          if (burn) n.burn(burn);
        }
        if (n.power >= 1) n.cast('strengthen', ax, ay);
        else input = { mx: 0, my: 0 };
      }
    }
    if (o.dodges) {
      const w = n.wolves.find((v) => (v.state === 'tell' && v.t < 0.35) || v.state === 'lunge');
      if (w && w.prey === 'signe') {
        const side = Math.sin(w.face) * (s.x - w.x) - Math.cos(w.face) * (s.y - w.y) > 0 ? 1 : -1;
        const dx = Math.sin(w.face) * side;
        const dy = -Math.cos(w.face) * side;
        if (!n.isOpen(s.x + dx, s.y + dy) && !n.isRock(s.x + dx, s.y + dy)) input = { mx: dx, my: dy };
      }
    }
    n.step(DT, input);
    if (found === null && n.lilja.found) found = n.time;
    n.events.length = 0;
  }
  return { won: n.over?.won ?? false, cause: n.over?.cause ?? (n.over ? null : 'stuck'), time: Math.round(n.time), found: found && Math.round(found), wounds: n.wounds, burned: 4 - n.kept.size };
}

/** Rock or a wall, with room for her shoulders. */
function blocked(n: Night, i: number): boolean {
  const x = (i % W) + 0.5;
  const y = Math.floor(i / W) + 0.5;
  return n.isRock(x, y) || (y > HOME_Y - 1 && (n.isRock(x - 0.8, y) || n.isRock(x + 0.8, y) || n.isRock(x, y - 0.8) || n.isRock(x, y + 0.8)));
}

/** Cheapest way over the grid: thin ice costs more, open water much more (it must be bridged). */
function route(n: Night, tx: number, ty: number): number[] {
  const goal = n.at(tx, ty);
  const start = n.at(n.signe.x, n.signe.y);
  const cost = new Float32Array(W * H).fill(Infinity);
  const from = new Int32Array(W * H).fill(-1);
  const buckets: number[][] = [[start]];
  cost[start] = 0;
  const things = new Set(n.things.filter((t) => !(t.kind === 'crate' && t.broken)).map((t) => n.at(t.x, t.y)));
  for (let c = 0; c < buckets.length; c++) {
    for (const i of buckets[c] ?? []) {
      if (cost[i]! < c) continue;
      if (i === goal) c = buckets.length;
      for (const [d, dx] of [[1, 1], [-1, -1], [W, 0], [-W, 0]] as const) {
        const j = i + d;
        if (j < 0 || j >= W * H || (dx !== 0 && Math.floor(j / W) !== Math.floor(i / W)) || blocked(n, j) || (things.has(j) && j !== goal)) continue;
        const step = n.ground[j] === ICE ? (n.ice[j] === OPEN ? 14 : n.ice[j] === THIN ? 2 + Math.round(n.stress[j]! * 8) : 1) : 1;
        const total = cost[i]! + step;
        if (total < cost[j]!) {
          cost[j] = total;
          from[j] = i;
          (buckets[total] ??= []).push(j);
        }
      }
    }
  }
  const out: number[] = [];
  for (let i = goal; i !== start && i >= 0; i = from[i]!) out.unshift(i);
  return out;
}
