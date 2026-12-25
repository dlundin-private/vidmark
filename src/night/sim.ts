// "One Night": a prototype that asks whether Vidmark can be fun to play, not
// just to read (docs/one-night.md). One continuous night on the ice: find Lilja
// and bring her home. This file is the whole game without pictures or input, so
// it can be tested and played by bots.
//
// What it tries out:
//   - Keepsakes are abilities. Burning one gives Power and takes the ability.
//   - Every spell works on the ice, on things, and through them on the wolves.
//   - What you do to the ice stays done, and you have to come back over it.

export const W = 40;
/** The lake with its shore; the village lies south of it. */
const LAKE = 84;
export const H = 100;
/** Below this row is home: snow, the house and a fire that never goes out. */
export const HOME_Y = 77;

export type Keepsake = 'swim' | 'coat' | 'story' | 'shame';
export type Spell = 'strengthen' | 'weaken' | 'push' | 'mend';

export const OPEN = 0;
export const THIN = 1;
export const SOLID = 2;

export const ICE = 0;
export const LAND = 1;
export const ROCK = 2;

export const TUNE = {
  walk: 4.3,
  swimSpeed: 1.7,
  maxPower: 3,
  /** Seconds beside a fire for one Power. */
  powerEvery: 5,
  burn: { swim: 4, coat: 3, story: 3, shame: 4 } as Record<Keepsake, number>,
  /** Warmth lost per second, with and without the coat, and in the water. */
  cold: 0.95,
  coldNoCoat: 2.9,
  coldWater: 20,
  fireHeat: 15,
  fireRadius: 3.4,
  brazierBurns: 80,
  /** Seconds of one person's weight that thin ice bears. */
  /** How near a thing must be to be mended, and how far round it cracks close. */
  mendReach: 1.5,
  mendArea: 2.6,
  thinBears: 0.8,
  /** Once Lilja is found the whole lake is strained, but never past this share of what it bears. */
  strainMax: 0.6,
  /** What a hole opening does to the thin ice beside it. */
  strainSpread: 0.2,
  range: 5.5,
  area: 1.6,
  maxWounds: 3,
  wolfTell: 0.75,
  wolfLunge: 10.5,
  liljaHurtMax: 2,
  /** How much milder the cold is for each hour of light she didn't use up in the village. */
  earlyMild: 0.1,
  shawlMild: 0.18,
  marenWarmth: 45,
};

/** What the evening in the village sends out on the ice with her (village.ts). */
export interface Prep {
  /** Room for more Power of her own, from memories people gave her. */
  hearth: number;
  /** Power to spend once. */
  reserve: number;
  /** Lives taken in the village: each leaves less room. */
  echoes: number;
  /** The hermit's way over the open water: none, the near one, or both. */
  route: 0 | 1 | 2;
  /** The hermit's old crates, stood ready at the near water. */
  crates: boolean;
  /** Ebbe's fish, left out for the wolves. */
  bait: boolean;
  /** Gerda's Maren walks beside her once, when the cold would have had her. */
  maren: boolean;
  shawl: boolean;
  /** Who lights the braziers is Reeve Olle's business. */
  braziers: 'none' | 'first' | 'all';
  /** Whether anyone is left to keep the fire at home. */
  homeFire: boolean;
  /** Father comes out with a fire to meet them. */
  father: boolean;
  /** Ebbe's hands: Mend costs nothing. */
  freeMend: boolean;
  /** Father's thirty years on this ice: it bears her longer. */
  iceSense: boolean;
  /** Light left when she went. */
  early: number;
  /** What she last said to Lilja: she calls more often, or follows closer. */
  farewell: 'reeds' | 'find' | null;
}

export const NO_PREP: Prep = { hearth: 0, reserve: 0, echoes: 0, route: 0, crates: false, bait: false, maren: false, shawl: false, braziers: 'none', homeFire: true, father: false, freeMend: false, iceSense: false, early: 0, farewell: null };

/** Houses stand in the way; (x, y) is the middle of the front wall. The first is home. */
export const HOUSES: readonly { x: number; y: number; w: number }[] = [
  { x: 24.6, y: 78.6, w: 2.5 },
  { x: 10, y: 84.2, w: 2.2 },
  { x: 15.4, y: 90.6, w: 2.3 },
  { x: 29.6, y: 86.4, w: 2.3 },
  { x: 24, y: 94, w: 2.1 },
];
const VILLAGE_FIRE = { x: 21.4, y: 86.6 };

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export type WolfState = 'prowl' | 'tell' | 'lunge' | 'rest' | 'eat' | 'stunned' | 'drown' | 'frozen' | 'flee' | 'blank';

export interface Wolf extends Body {
  id: number;
  state: WolfState;
  /** Seconds left in the state. */
  t: number;
  /** Which way round it circles, and how far out. */
  turn: 1 | -1;
  ring: number;
  aimX: number;
  aimY: number;
  prey: 'signe' | 'lilja';
  hurt: number;
  face: number;
  bit: boolean;
}

export interface Thing extends Body {
  id: number;
  kind: 'crate' | 'brazier';
  broken: boolean;
  /** Brazier: seconds of fire left. */
  fire: number;
  /** Broken crate: fish the wolves have not eaten yet, in seconds of eating. */
  fish: number;
}

/** Ice strained this far is about to go: ground.ts shows black water in it. */
export const GIVES = 0.65;

const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;

interface Point {
  x: number;
  y: number;
}
/** Half of Lilja's width. */
const LILJA_R = 0.25;

export type Cause = 'cold' | 'icewater' | 'water' | 'wolves' | 'lilja';

export type Ev =
  | { k: 'crack' | 'break' | 'splash' | 'thud' | 'shatter' | 'light' | 'freeze'; x: number; y: number }
  | { k: 'cast'; spell: Spell; x: number; y: number }
  /** A spell with nothing to work on. It costs nothing. */
  | { k: 'wasted'; spell: Spell; water: boolean }
  | { k: 'bite'; who: 'signe' | 'lilja'; x: number; y: number }
  | { k: 'burn'; what: Keepsake }
  | { k: 'take'; who: 'wolf' | 'lilja'; x: number; y: number }
  | { k: 'howl' | 'found' | 'turn' | 'nopower' | 'call' | 'firedies' | 'power' | 'maren' }
  | { k: 'end'; won: boolean };

export interface Input {
  /** Where she wants to go, length 0..1. */
  mx: number;
  my: number;
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const len = Math.hypot;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Night {
  readonly ground = new Uint8Array(W * H);
  readonly ice = new Uint8Array(W * H);
  /** 0 whole .. 1 gives way. */
  readonly stress = new Float32Array(W * H);
  /** Recently strengthened: a glow for the picture. */
  readonly glow = new Float32Array(W * H);
  /** Where she has made ice out of water: it stays frosted, so that it can't be taken for water. */
  private readonly made = new Uint8Array(W * H);

  readonly signe: Body & { face: number; wet: number; under: number; safe: number } = { x: W / 2, y: HOME_Y + 2.2, vx: 0, vy: 0, face: -Math.PI / 2, wet: 0, under: 0, safe: 0 };
  readonly lilja: Body & { found: boolean; hollow: boolean; hurt: number; safe: number; face: number; stuck: number } = { x: 0, y: 0, vx: 0, vy: 0, found: false, hollow: false, hurt: 0, safe: 0, face: Math.PI / 2, stuck: 0 };
  readonly wolves: Wolf[] = [];
  readonly things: Thing[] = [];

  time = 0;
  warmth = 100;
  wounds = 0;
  power = TUNE.maxPower;
  /** Lives taken. Each leaves less room for her own Power. */
  echoes = 0;
  readonly kept = new Set<Keepsake>(['swim', 'coat', 'story', 'shame']);
  over: { won: boolean; cause: Cause | null } | null = null;
  events: Ev[] = [];

  private readonly rand: () => number;
  private nextId = 1;
  private powerT = 0;
  private spawnT = 45;
  private callT = 4;
  private goingT = 0;
  private woke = new Set<string>();

  /** Evening or morning: she only walks about, and nothing out there moves. */
  calm = false;
  /** Spruce sprigs along the hermit's way. */
  readonly markers: { x: number; y: number }[] = [];
  /** Where Father waits with his fire, once he has come out. */
  father: { x: number; y: number } | null = null;
  private marenCame = false;
  private routeIce: number[] = [];
  /** Signe's footsteps since Lilja last had a clear way to her. */
  private liljaPath: Point[] = [];
  private liljaThinks = 0;

  constructor(readonly seed: number, readonly prep: Prep = NO_PREP) {
    this.rand = rng(seed);
    this.build();
    this.prepare();
  }

  private prepare(): void {
    const p = this.prep;
    this.echoes = p.echoes;
    this.power = this.maxPower + p.reserve;
    if (p.farewell === 'reeds') this.callT = 2;
    const across = (y0: number, y1: number, x: number) => {
      for (let y = y0; y <= y1; y++) {
        for (let k = -1; k <= 1; k++) {
          const i = this.at(x + k + 0.5, y + 0.5);
          this.ground[i] = ICE;
          this.ice[i] = SOLID;
          this.routeIce.push(i);
        }
        if (y % 2 === 0) this.markers.push({ x: x - 1.1, y: y + 0.5 }, { x: x + 2.1, y: y + 0.5 });
      }
    };
    if (p.route >= 1) across(42, 54, 27);
    if (p.route === 2) across(20, 31, 25);
    if (p.braziers !== 'none') {
      const all = this.things.filter((t) => t.kind === 'brazier');
      for (const t of p.braziers === 'all' ? all : all.slice(0, 1)) {
        t.broken = false;
        t.fire = p.braziers === 'all' ? 260 : 110;
      }
    }
    if (p.crates) {
      for (const x of [18, 20.6, 23.2]) {
        const [px, py] = this.spotFor(x, 52.6);
        this.things.push({ id: this.nextId++, kind: 'crate', x: px, y: py, vx: 0, vy: 0, broken: false, fire: 0, fish: 0 });
      }
    }
    if (p.bait) {
      const x = 19;
      this.cells(x, 56, 1, (i) => {
        if (this.ground[i] === ICE) this.ice[i] = SOLID;
      });
      this.things.push({ id: this.nextId++, kind: 'crate', x, y: 56, vx: 0, vy: 0, broken: true, fire: 0, fish: 40 });
    }
  }

  // --- Reading the night ----------------------------------------------------------

  at(x: number, y: number): number {
    return clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(x), 0, W - 1);
  }

  /**
   * Water, with the same soft edge as in the picture (ground.ts blends the grid
   * the same way): what looks like ice is ice.
   */
  isOpen(x: number, y: number): boolean {
    const fx = x - 0.5 - Math.floor(x - 0.5);
    const fy = y - 0.5 - Math.floor(y - 0.5);
    let wet = 0;
    for (const [dx, dy] of CORNERS) {
      const i = this.at(x - 0.5 + dx, y - 0.5 + dy);
      if (this.ground[i] === ICE && this.ice[i] === OPEN) wet += (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy);
    }
    return wet > 0.5;
  }

  isRock(x: number, y: number): boolean {
    if (y > HOME_Y - 1 && HOUSES.some((h) => Math.abs(x - h.x) < h.w && y < h.y + 0.1 && y > h.y - 1.1)) return true;
    if (x < 0.4 || y < 0.4 || x > W - 0.4 || y > H - 0.4) return true;
    return this.ground[this.at(x, y)] === ROCK;
  }

  get maxPower(): number {
    return Math.max(0, TUNE.maxPower + this.prep.hearth - this.echoes);
  }

  get inWater(): boolean {
    return this.isOpen(this.signe.x, this.signe.y);
  }

  /** Fires burning now: home, and every lit brazier. */
  fires(): { x: number; y: number; r: number; home: boolean; left: number }[] {
    const out = this.prep.homeFire ? [{ x: W / 2 - 3, y: HOME_Y + 2.6, r: TUNE.fireRadius + 0.8, home: true, left: 999 }] : [];
    out.push({ ...VILLAGE_FIRE, r: TUNE.fireRadius, home: true, left: 999 });
    for (const t of this.things) if (t.kind === 'brazier' && t.fire > 0) out.push({ x: t.x, y: t.y, r: TUNE.fireRadius * clamp(0.45 + t.fire / 20, 0.45, 1), home: false, left: t.fire });
    return out;
  }

  byFire(x: number, y: number): boolean {
    return this.fires().some((f) => len(f.x - x, f.y - y) < f.r);
  }

  /** Someone within reach whose whole life she could take: a wolf that can't get away, or Lilja. */
  takeable(): { who: 'wolf'; wolf: Wolf } | { who: 'lilja' } | null {
    const s = this.signe;
    for (const w of this.wolves) {
      if ((w.state === 'stunned' || w.state === 'eat' || w.state === 'frozen' || w.state === 'rest') && len(w.x - s.x, w.y - s.y) < 1.7) return { who: 'wolf', wolf: w };
    }
    if (this.lilja.found && !this.lilja.hollow && len(this.lilja.x - s.x, this.lilja.y - s.y) < 1.7) return { who: 'lilja' };
    return null;
  }

  // --- What Signe does --------------------------------------------------------------

  /** Where a spell aimed at (x, y) lands: as far that way as she reaches. */
  aim(x: number, y: number): { x: number; y: number } {
    const dx = x - this.signe.x;
    const dy = y - this.signe.y;
    const d = len(dx, dy);
    if (d <= TUNE.range) return { x, y };
    return { x: this.signe.x + (dx / d) * TUNE.range, y: this.signe.y + (dy / d) * TUNE.range };
  }

  /** Whether a spell aimed there would do anything at all. */
  works(spell: Spell, tx: number, ty: number): boolean {
    if (spell === 'push') return this.pushed(tx, ty).length > 0;
    const { x, y } = this.aim(tx, ty);
    let found = false;
    if (spell === 'mend') {
      if (this.things.some((t) => len(t.x - x, t.y - y) <= TUNE.mendReach && (t.broken || (t.kind === 'brazier' && t.fire < TUNE.brazierBurns * 0.9)))) return true;
      // Aimed at water she wants ice, and closing the cracks beside it is not that.
      if (this.isOpen(x, y)) return false;
      this.cells(x, y, TUNE.mendArea, (i) => {
        if (this.ground[i] === ICE && this.ice[i] === THIN && this.stress[i]! > 0.05) found = true;
      });
      return found;
    }
    if (spell === 'weaken' && this.things.some((t) => !t.broken && len(t.x - x, t.y - y) < TUNE.area + 0.3)) return true;
    if (spell === 'strengthen' && this.wolves.some((w) => w.state === 'drown' && len(w.x - x, w.y - y) < TUNE.area + 0.5)) return true;
    this.cells(x, y, TUNE.area, (i) => {
      if (this.ground[i] === ICE && this.ice[i] !== (spell === 'strengthen' ? SOLID : OPEN)) found = true;
    });
    return found;
  }

  cast(spell: Spell, tx: number, ty: number): boolean {
    if (this.over) return false;
    if (!this.works(spell, tx, ty)) {
      const at = this.aim(tx, ty);
      this.events.push({ k: 'wasted', spell, water: this.isOpen(at.x, at.y) });
      return false;
    }
    const free = spell === 'mend' && this.prep.freeMend;
    if (this.power < 1 && !free) {
      this.events.push({ k: 'nopower' });
      return false;
    }
    if (!free) this.power--;
    const p = this.aim(tx, ty);
    this.signe.face = Math.atan2(ty - this.signe.y, tx - this.signe.x);
    this.events.push({ k: 'cast', spell, x: p.x, y: p.y });
    if (spell === 'push') this.push(tx, ty);
    else if (spell === 'mend') this.mend(p.x, p.y);
    else this.work(spell, p.x, p.y);
    return true;
  }

  private work(spell: 'strengthen' | 'weaken', x: number, y: number): void {
    if (spell === 'weaken') {
      // It goes into a thing if there is one, and then the ice under it holds (or the fish would sink).
      const hit = this.things.filter((t) => !t.broken && len(t.x - x, t.y - y) < TUNE.area + 0.3);
      for (const t of hit) this.shatter(t);
      if (hit.length > 0) return;
    }
    this.cells(x, y, TUNE.area, (i, cx, cy) => {
      if (this.ground[i] !== ICE) return;
      if (spell === 'strengthen') {
        if (this.ice[i] === OPEN) this.made[i] = 1;
        this.ice[i] = this.ice[i] === OPEN ? THIN : SOLID;
        this.stress[i] = 0;
        this.glow[i] = 1;
      } else if (this.ice[i] === SOLID) {
        this.ice[i] = THIN;
        this.stress[i] = Math.max(this.stress[i]!, 0.3);
      } else if (this.ice[i] === THIN) this.breakAt(i, cx, cy);
    });
    if (spell === 'strengthen') {
      // The water closes around whatever is in it.
      for (const w of this.wolves) {
        if (w.state === 'drown' && len(w.x - x, w.y - y) < TUNE.area + 0.5) {
          this.set(w, 'frozen', 9);
          w.vx = w.vy = 0;
          this.events.push({ k: 'freeze', x: w.x, y: w.y });
        }
      }
    }
  }

  private shatter(t: Thing): void {
    t.broken = true;
    if (t.kind === 'crate') t.fish = 11;
    else t.fire = 0;
    this.events.push({ k: 'shatter', x: t.x, y: t.y });
  }

  /** Made things in front of her slide away over the ice until something stops them. */
  private push(tx: number, ty: number): void {
    const d = len(tx - this.signe.x, ty - this.signe.y) || 1;
    for (const t of this.pushed(tx, ty)) {
      t.vx = ((tx - this.signe.x) / d) * 13;
      t.vy = ((ty - this.signe.y) / d) * 13;
    }
  }

  private pushed(tx: number, ty: number): Thing[] {
    const s = this.signe;
    const d = len(tx - s.x, ty - s.y) || 1;
    const ux = (tx - s.x) / d;
    const uy = (ty - s.y) / d;
    return this.things.filter((t) => {
      if (t.broken && t.kind === 'crate') return false;
      const rx = t.x - s.x;
      const ry = t.y - s.y;
      const along = rx * ux + ry * uy;
      const off = Math.abs(rx * uy - ry * ux);
      return along > -0.4 && along < 4.2 && off < 0.9 + along * 0.12;
    });
  }

  /** Mend: lights a brazier, makes a crate whole, closes cracks. */
  private mend(x: number, y: number): void {
    for (const t of this.things) {
      if (len(t.x - x, t.y - y) > TUNE.mendReach) continue;
      t.broken = false;
      t.fish = 0;
      if (t.kind === 'brazier') {
        t.fire = TUNE.brazierBurns;
        this.events.push({ k: 'light', x: t.x, y: t.y });
      }
    }
    this.cells(x, y, TUNE.mendArea, (i) => {
      this.stress[i] = 0;
      if (this.ice[i] !== OPEN) this.glow[i] = Math.max(this.glow[i]!, 0.6);
    });
  }

  burn(what: Keepsake): boolean {
    if (this.over || !this.kept.delete(what)) return false;
    this.power += TUNE.burn[what];
    this.events.push({ k: 'burn', what });
    return true;
  }

  take(): boolean {
    const target = this.over ? null : this.takeable();
    if (!target) return false;
    if (target.who === 'wolf') {
      this.set(target.wolf, 'blank', 999);
      this.power += 2;
      this.echoes++;
      this.events.push({ k: 'take', who: 'wolf', x: target.wolf.x, y: target.wolf.y });
    } else {
      this.lilja.hollow = true;
      this.power += 10;
      this.echoes++;
      this.events.push({ k: 'take', who: 'lilja', x: this.lilja.x, y: this.lilja.y });
    }
    return true;
  }

  // --- The night going on -------------------------------------------------------------

  step(dt: number, input: Input): void {
    if (this.over) return;
    if (this.calm) {
      this.moveSigne(dt, input);
      // The lake is not for now: she stops at the edge of the ice.
      this.signe.y = Math.max(HOME_Y - 0.4, this.signe.y);
      return;
    }
    this.time += dt;
    this.moveSigne(dt, input);
    this.moveThings(dt);
    this.moveLilja(dt);
    for (const w of this.wolves) this.moveWolf(w, dt);
    for (let i = this.wolves.length - 1; i >= 0; i--) {
      const w = this.wolves[i]!;
      if ((w.state === 'drown' && w.t <= 0) || ((w.state === 'flee' || w.state === 'blank') && len(w.x - this.signe.x, w.y - this.signe.y) > 17)) this.wolves.splice(i, 1);
    }
    this.wake(dt);
    this.weather(dt);
    if (this.lilja.found) {
      this.goingT += dt;
      if (this.goingT > 11) {
        this.goingT = 0;
        this.iceGoes(0.22);
      }
    }
    for (let i = 0; i < this.glow.length; i++) if (this.glow[i]! > 0) this.glow[i] = Math.max(this.made[i] && this.ice[i] === THIN ? 0.4 : 0, this.glow[i]! - dt * 0.7);
  }

  private moveSigne(dt: number, input: Input): void {
    const s = this.signe;
    const m = Math.min(1, len(input.mx, input.my));
    const onLand = this.ground[this.at(s.x, s.y)] === LAND;
    const water = this.inWater;
    const speed = water ? TUNE.swimSpeed : TUNE.walk;
    // She slides a little on the ice: stopping takes a moment.
    const grip = onLand ? 14 : water ? 5 : 6.5;
    const k = 1 - Math.exp(-grip * dt);
    const n = len(input.mx, input.my) || 1;
    s.vx += ((input.mx / n) * m * speed - s.vx) * k;
    s.vy += ((input.my / n) * m * speed - s.vy) * k;
    if (m > 0.1) s.face = Math.atan2(input.my, input.mx);
    this.slide(s, dt, 0.32, true);
    s.safe = Math.max(0, s.safe - dt);
    if (water) {
      if (s.under === 0) this.events.push({ k: 'splash', x: s.x, y: s.y });
      s.under += dt;
      s.wet = 6;
      if (!this.kept.has('swim') && s.under > 1.1) this.end(false, 'water');
    } else {
      s.under = 0;
      s.wet = Math.max(0, s.wet - dt * (this.byFire(s.x, s.y) ? 3 : 0.5));
      this.load(s.x, s.y, 1, dt);
    }
  }

  private weather(dt: number): void {
    const s = this.signe;
    const fire = this.byFire(s.x, s.y);
    if (this.inWater) this.warmth -= TUNE.coldWater * dt;
    else if (fire) this.warmth += TUNE.fireHeat * dt;
    else {
      const base = (this.kept.has('coat') ? TUNE.cold : TUNE.coldNoCoat) * (1 - TUNE.earlyMild * this.prep.early) * (this.prep.shawl ? 1 - TUNE.shawlMild : 1);
      this.warmth -= base * (1 + this.time / 420) * (this.lilja.found ? 1.25 : 1) * (s.wet > 0 ? 1.6 : 1) * dt;
    }
    this.warmth = clamp(this.warmth, 0, 100);
    if (this.warmth <= 0 && this.prep.maren && !this.marenCame) {
      this.marenCame = true;
      this.warmth = TUNE.marenWarmth;
      this.events.push({ k: 'maren' });
    }
    if (this.warmth <= 0) return this.end(false, this.inWater ? 'icewater' : 'cold');
    if (fire && this.power < this.maxPower) {
      this.powerT += dt;
      if (this.powerT >= TUNE.powerEvery) {
        this.powerT = 0;
        this.power++;
        this.events.push({ k: 'power' });
      }
    } else this.powerT = 0;
    for (const t of this.things) {
      if (t.fire > 0) {
        t.fire -= dt;
        if (t.fire <= 0) {
          t.fire = 0;
          t.broken = true;
          this.events.push({ k: 'firedies' });
        }
      }
    }
  }

  private moveThings(dt: number): void {
    for (const t of this.things) {
      const v = len(t.vx, t.vy);
      if (v < 0.05) {
        t.vx = t.vy = 0;
      } else {
        const px = t.x;
        const py = t.y;
        this.slide(t, dt, 0.4, false);
        // Stopped by rock or shore.
        if (len(t.x - px, t.y - py) < v * dt * 0.4) {
          t.vx *= -0.25;
          t.vy *= -0.25;
          if (v > 4) this.events.push({ k: 'thud', x: t.x, y: t.y });
        }
        const drag = Math.exp(-(this.ground[this.at(t.x, t.y)] === LAND ? 6 : 0.75) * dt);
        t.vx *= drag;
        t.vy *= drag;
        if (v > 3.5) {
          for (const w of this.wolves) {
            if (w.state !== 'stunned' && w.state !== 'drown' && len(w.x - t.x, w.y - t.y) < 1) this.strike(w, t.vx, t.vy);
          }
          for (const o of this.things) {
            if (o !== t && len(o.x - t.x, o.y - t.y) < 0.85) {
              o.vx = t.vx * 0.85;
              o.vy = t.vy * 0.85;
              t.vx *= 0.15;
              t.vy *= 0.15;
              this.events.push({ k: 'thud', x: t.x, y: t.y });
              break;
            }
          }
        }
      }
      if (t.fish <= 0 && t.broken && t.kind === 'crate') continue;
      if (this.isOpen(t.x, t.y)) {
        // It goes in, wedges, and freezes over: something to step on, once.
        this.cells(t.x, t.y, 1.25, (i) => {
          if (this.ground[i] === ICE && this.ice[i] === OPEN) {
            this.ice[i] = THIN;
            this.stress[i] = 0;
            this.made[i] = 1;
            this.glow[i] = 0.7;
          }
        });
        this.events.push({ k: 'splash', x: t.x, y: t.y });
        t.x = t.y = -50;
        t.vx = t.vy = 0;
      } else this.load(t.x, t.y, 1.6, dt);
    }
    for (let i = this.things.length - 1; i >= 0; i--) {
      const t = this.things[i]!;
      if (t.x < 0 || (t.kind === 'crate' && t.broken && t.fish <= 0 && len(t.x - this.signe.x, t.y - this.signe.y) > 25)) this.things.splice(i, 1);
    }
  }

  private strike(w: Wolf, vx: number, vy: number): void {
    w.vx = vx * 0.8;
    w.vy = vy * 0.8;
    w.hurt++;
    this.events.push({ k: 'thud', x: w.x, y: w.y });
    this.set(w, w.hurt >= 2 ? 'flee' : 'stunned', w.hurt >= 2 ? 30 : 3.2);
  }

  private moveLilja(dt: number): void {
    const l = this.lilja;
    const s = this.signe;
    const d = len(s.x - l.x, s.y - l.y);
    if (!l.found) {
      this.callT -= dt;
      if (this.callT <= 0) {
        this.callT = this.prep.farewell === 'reeds' ? 4 : 7;
        if (this.kept.has('swim')) this.events.push({ k: 'call' });
      }
      if (d < 2.4) {
        l.found = true;
        this.spawnT = 6;
        this.events.push({ k: 'found' }, { k: 'turn' });
        this.iceGoes(1);
        // Even the hermit's way: from now on it bears someone who keeps moving, and not for ever.
        for (const i of this.routeIce) if (this.ice[i] === SOLID) this.ice[i] = THIN;
        if (this.prep.father) this.fatherComes();
      }
      return;
    }
    l.safe = Math.max(0, l.safe - dt);
    // With the swim burned she is following a stranger: further back, and slower to trust.
    const knows = this.kept.has('swim');
    const gap = l.hollow ? 1.1 : knows ? 1.25 : 2.6;
    const speed = (l.hollow ? 3.7 : knows ? 4.35 : 3.8) + (knows && this.prep.farewell === 'find' ? 0.35 : 0);
    let tx = 0;
    let ty = 0;
    // Straight to her sister if the way is clear; otherwise round the water, or as near as she can get.
    l.stuck = Math.max(0, l.stuck);
    if (this.clearWay(l.x, l.y, s.x, s.y)) {
      this.liljaPath.length = 0;
      l.stuck = 0;
      if (d > gap) {
        tx = (s.x - l.x) / d;
        ty = (s.y - l.y) / d;
      }
    } else {
      this.liljaThinks -= dt;
      if (this.liljaThinks <= 0) {
        this.liljaThinks = 0.3;
        this.liljaPath = this.wayOver(l, s);
      }
      while (this.liljaPath.length > 0 && len(this.liljaPath[0]!.x - l.x, this.liljaPath[0]!.y - l.y) < 0.3) this.liljaPath.shift();
      // The furthest step she can walk straight to.
      const to = [...this.liljaPath].reverse().find((p) => this.clearWay(l.x, l.y, p.x, p.y)) ?? this.liljaPath[0];
      if (to) {
        const td = len(to.x - l.x, to.y - l.y) || 1;
        tx = (to.x - l.x) / td;
        ty = (to.y - l.y) / td;
      }
      const end = this.liljaPath.at(-1) ?? l;
      // Nowhere nearer to go, and still water between them.
      l.stuck = d > 2 && len(end.x - l.x, end.y - l.y) < 0.8 && !this.inWater ? l.stuck + dt : 0;
    }
    const k = 1 - Math.exp(-8 * dt);
    const hurry = d > gap + 1.5 ? 1.1 : 1;
    l.vx += (tx * speed * hurry - l.vx) * k;
    l.vy += (ty * speed * hurry - l.vy) * k;
    if (len(tx, ty) > 0) l.face = Math.atan2(ty, tx);
    this.slide(l, dt, LILJA_R, true);
    // She weighs almost nothing: thin ice carries her.
    if (this.isOpen(l.x, l.y)) {
      // The ice went from under her: she scrambles to the nearest edge.
      const e = this.nearestIce(l.x, l.y);
      if (e) {
        l.x += clamp(e.x - l.x, -dt * 3, dt * 3);
        l.y += clamp(e.y - l.y, -dt * 3, dt * 3);
      }
    }
    if (s.y > HOME_Y + 0.6 && l.y > HOME_Y - 0.2 && d < 5) this.end(true, null);
  }

  /** Dry steps from one to the other; if there is no way, to the nearest she can come. */
  private wayOver(from: Point, to: Point): Point[] {
    const round = this.search(from, to, true);
    const end = round.at(-1) ?? from;
    if (len(end.x - to.x, end.y - to.y) < 1.5) return round;
    // Only a crate or a brazier in the way: she squeezes past it.
    const past = this.search(from, to, false);
    const other = past.at(-1) ?? from;
    return len(other.x - to.x, other.y - to.y) < len(end.x - to.x, end.y - to.y) - 1 ? past : round;
  }

  private search(from: Point, to: Point, things: boolean): Point[] {
    const start = this.at(from.x, from.y);
    const came = new Int32Array(W * H).fill(-1);
    came[start] = start;
    const queue = [start];
    let best = start;
    let bd = len(to.x - from.x, to.y - from.y);
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q]!;
      const x = (i % W) + 0.5;
      const y = Math.floor(i / W) + 0.5;
      const d = len(to.x - x, to.y - y);
      if (d < bd - 0.01) {
        bd = d;
        best = i;
      }
      if (d < 0.8) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = this.at(nx, ny);
        if (came[j] !== -1 || !this.roomFor(nx, ny) || (things && this.inTheWay(nx, ny))) continue;
        came[j] = i;
        queue.push(j);
      }
    }
    const out: Point[] = [];
    for (let i = best; i !== start; i = came[i]!) out.unshift({ x: (i % W) + 0.5, y: Math.floor(i / W) + 0.5 });
    return out;
  }

  /** Room for Lilja's whole body, not just the middle of her. */
  private roomFor(x: number, y: number): boolean {
    if (this.isOpen(x, y)) return false;
    const r = LILJA_R + 0.03;
    for (const dx of [-r, r]) for (const dy of [-r, r]) if (this.isRock(x + dx, y + dy)) return false;
    return true;
  }

  private inTheWay(x: number, y: number): boolean {
    return this.things.some((t) => !(t.kind === 'crate' && t.broken) && len(t.x - x, t.y - y) < LILJA_R + 0.45);
  }

  private clearWay(x0: number, y0: number, x1: number, y1: number): boolean {
    const d = len(x1 - x0, y1 - y0);
    const steps = Math.ceil(d / 0.2);
    for (let i = 1; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = y0 + ((y1 - y0) * i) / steps;
      // Things right beside where she is going, she stops short of anyway.
      if (!this.roomFor(x, y) || (d * (1 - i / steps) > 1 && this.inTheWay(x, y))) return false;
    }
    return true;
  }

  /** He has walked out as far as his legs let him, with fire from the hearth. */
  private fatherComes(): void {
    const x = 22;
    const y = 64;
    this.cells(x, y, 1.8, (i) => {
      this.ground[i] = ICE;
      this.ice[i] = SOLID;
      this.stress[i] = 0;
    });
    this.things.push({ id: this.nextId++, kind: 'brazier', x, y, vx: 0, vy: 0, broken: false, fire: 400, fish: 0 });
    this.father = { x: x + 0.9, y: y + 0.3 };
  }

  // --- Wolves ----------------------------------------------------------------------------

  private set(w: Wolf, state: WolfState, t: number): void {
    w.state = state;
    w.t = t;
    w.bit = false;
  }

  addWolf(x: number, y: number): Wolf {
    const w: Wolf = { id: this.nextId++, x, y, vx: 0, vy: 0, state: 'prowl', t: 0.9 + this.rand() * 1.4, turn: this.rand() < 0.5 ? 1 : -1, ring: 3.9 + this.rand() * 1.6, aimX: 0, aimY: 0, prey: 'signe', hurt: 0, face: 0, bit: false };
    this.wolves.push(w);
    return w;
  }

  private moveWolf(w: Wolf, dt: number): void {
    w.t -= dt;
    const s = this.signe;
    const l = this.lilja;
    if (w.state !== 'drown' && w.state !== 'frozen' && this.isOpen(w.x, w.y)) {
      this.set(w, 'drown', 2.6);
      this.events.push({ k: 'splash', x: w.x, y: w.y });
    }
    const go = (dx: number, dy: number, speed: number, grip: number) => {
      const k = 1 - Math.exp(-grip * dt);
      w.vx += (dx * speed - w.vx) * k;
      w.vy += (dy * speed - w.vy) * k;
      if (len(w.vx, w.vy) > 0.4) w.face = Math.atan2(w.vy, w.vx);
    };
    switch (w.state) {
      case 'drown':
        go(0, 0, 0, 4);
        w.x += Math.sin(this.time * 9 + w.id) * dt * 0.4;
        return;
      case 'frozen':
        if (w.t <= 0) this.set(w, 'flee', 30);
        return;
      case 'stunned':
        go(0, 0, 0, 1.6);
        if (w.t <= 0) this.set(w, 'prowl', 1.5);
        break;
      case 'rest':
        go(0, 0, 0, 5);
        if (w.t <= 0) this.set(w, 'prowl', 0.6 + this.rand() * 1.4);
        break;
      case 'blank':
      case 'flee': {
        const d = len(w.x - s.x, w.y - s.y) || 1;
        const dir = this.steer(w, (w.x - s.x) / d, (w.y - s.y) / d, 0.9, true);
        go(dir?.x ?? 0, dir?.y ?? 0, w.state === 'blank' ? 1.1 : 5.4, 4);
        break;
      }
      case 'eat': {
        const f = this.fish(w);
        if (!f) {
          this.set(w, 'prowl', 1.5);
          break;
        }
        const d = len(f.x - w.x, f.y - w.y);
        if (d < 0.9) {
          f.fish -= dt;
          go(0, 0, 0, 9);
          w.face = Math.atan2(f.y - w.y, f.x - w.x);
        } else {
          const dir = this.steer(w, (f.x - w.x) / d, (f.y - w.y) / d, 0.9, true);
          go(dir?.x ?? 0, dir?.y ?? 0, 4.8, 5);
        }
        break;
      }
      case 'prowl': {
        if (this.fish(w)) {
          this.set(w, 'eat', 99);
          break;
        }
        const nearLilja = l.found && len(l.x - w.x, l.y - w.y) < len(s.x - w.x, s.y - w.y) - 1;
        w.prey = nearLilja ? 'lilja' : 'signe';
        const p = w.prey === 'lilja' ? l : s;
        const d = len(p.x - w.x, p.y - w.y) || 1;
        const ux = (p.x - w.x) / d;
        const uy = (p.y - w.y) / d;
        // Circle, keeping the ring's distance; close in when far away.
        const pull = clamp((d - w.ring) / 2, -1, 1);
        const dir = this.steer(w, ux * pull - uy * w.turn * 0.8, uy * pull + ux * w.turn * 0.8, 1, true);
        if (!dir) w.turn = w.turn === 1 ? -1 : 1;
        go(dir?.x ?? 0, dir?.y ?? 0, d > 7 ? 6 : 4.6, 4);
        const hunting = this.wolves.filter((o) => o.state === 'tell' || o.state === 'lunge').length;
        if (w.t <= 0 && d < w.ring + 1.8 && hunting < 2 && !this.byFire(p.x, p.y) && !this.isOpen(p.x, p.y)) {
          this.set(w, 'tell', TUNE.wolfTell);
          // It leaps for where its prey will be.
          w.aimX = p.x + p.vx * 0.35;
          w.aimY = p.y + p.vy * 0.35;
        }
        break;
      }
      case 'tell':
        go(0, 0, 0, 10);
        w.face = Math.atan2(w.aimY - w.y, w.aimX - w.x);
        if (w.t <= 0) this.set(w, 'lunge', 0.62);
        break;
      case 'lunge': {
        if (w.t > 0.55) {
          w.vx = Math.cos(w.face) * TUNE.wolfLunge;
          w.vy = Math.sin(w.face) * TUNE.wolfLunge;
        }
        if (!w.bit) {
          for (const who of ['signe', 'lilja'] as const) {
            const p = who === 'signe' ? s : l;
            if (who === 'lilja' && !l.found) continue;
            if (len(p.x - w.x, p.y - w.y) < 0.72 && p.safe <= 0) {
              w.bit = true;
              this.bite(who, w);
              break;
            }
          }
        }
        for (const t of this.things) {
          if (!(t.kind === 'crate' && t.broken) && len(t.x - w.x, t.y - w.y) < 0.8) {
            // Head first into something hard.
            this.events.push({ k: 'thud', x: w.x, y: w.y });
            t.vx += w.vx * 0.35;
            t.vy += w.vy * 0.35;
            w.vx *= -0.3;
            w.vy *= -0.3;
            this.set(w, 'stunned', 2.4);
            break;
          }
        }
        if (w.state === 'lunge' && w.t <= 0) this.set(w, 'rest', 1.3);
        break;
      }
    }
    const px = w.x;
    const py = w.y;
    const v = len(w.vx, w.vy);
    this.slide(w, dt, 0.35, false);
    if (w.state === 'lunge' && len(w.x - px, w.y - py) < v * dt * 0.4) {
      this.events.push({ k: 'thud', x: w.x, y: w.y });
      this.set(w, 'stunned', 2);
    }
    if (!this.isOpen(w.x, w.y)) this.load(w.x, w.y, 1.8, dt);
  }

  private fish(w: Wolf): Thing | undefined {
    return this.things.find((t) => t.fish > 0 && len(t.x - w.x, t.y - w.y) < 13 && !this.isOpen(t.x, t.y));
  }

  private bite(who: 'signe' | 'lilja', w: Wolf): void {
    const p = who === 'signe' ? this.signe : this.lilja;
    p.vx += w.vx * 0.7;
    p.vy += w.vy * 0.7;
    p.safe = 1.4;
    this.events.push({ k: 'bite', who, x: p.x, y: p.y });
    if (who === 'signe') {
      this.wounds++;
      if (this.wounds >= TUNE.maxWounds) this.end(false, 'wolves');
    } else {
      this.lilja.hurt++;
      if (this.lilja.hurt >= TUNE.liljaHurtMax) this.end(false, 'lilja');
    }
  }

  /** The nearest clear way to where it wants to go, round open water, rock and (for wolves) fire. */
  private steer(b: Body, dx: number, dy: number, ahead: number, wolf: boolean): { x: number; y: number } | null {
    const base = Math.atan2(dy, dx);
    if (len(dx, dy) < 0.05) return { x: 0, y: 0 };
    // A wolf knows ice, and keeps off the thin while it has a choice. It forgets when it leaps.
    for (const careful of wolf ? [true, false] : [false]) for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2]) {
      const x = Math.cos(base + off);
      const y = Math.sin(base + off);
      let clear = true;
      for (const k of [0.5, 1]) {
        const px = b.x + x * ahead * k;
        const py = b.y + y * ahead * k;
        const i = this.at(px, py);
        if (this.isRock(px, py) || this.isOpen(px, py)) clear = false;
        if (careful && this.ground[i] === ICE && this.ice[i] === THIN) clear = false;
        // Fire frightens them: none goes further into its light.
        if (clear && wolf) for (const f of this.fires()) if (len(f.x - px, f.y - py) < f.r + 0.5 && len(f.x - px, f.y - py) < len(f.x - b.x, f.y - b.y)) clear = false;
        if (clear && wolf && this.ground[this.at(px, py)] === LAND && py > HOME_Y) clear = false;
      }
      if (clear) return { x, y };
    }
    return null;
  }

  /** New wolves: a pair at each place that has them, and more from the dark once Lilja is found. */
  private wake(dt: number): void {
    const s = this.signe;
    const pair = (key: string, y: number, spots: [number, number][]) => {
      if (this.woke.has(key) || s.y > y) return;
      this.woke.add(key);
      for (const [x, yy] of spots) this.addWolf(...this.clearSpot(x, yy));
      this.events.push({ k: 'howl' });
    };
    pair('wreck', 65, [[8, 57], [32, 58]]);
    pair('island', 44, [[7, 35], [33, 36]]);
    pair('far', 22, [[7, 14], [33, 13]]);
    this.spawnT -= dt;
    const limit = this.lilja.found ? 5 : 3;
    if (this.spawnT <= 0 && s.y < HOME_Y - 3) {
      this.spawnT = this.lilja.found ? 20 : 50;
      if (this.wolves.filter((w) => w.state !== 'flee' && w.state !== 'blank').length < limit && this.woke.size > 0) {
        const side = this.rand() < 0.5 ? -1 : 1;
        this.addWolf(...this.clearSpot(clamp(s.x + side * 12, 3, W - 3), clamp(s.y + (this.rand() - 0.6) * 10, 4, HOME_Y - 4)));
        this.events.push({ k: 'howl' });
      }
    }
  }

  private clearSpot(x: number, y: number): [number, number] {
    for (let r = 0; r < 12; r++) {
      for (let a = 0; a < 8; a++) {
        const px = x + Math.cos(a * 0.785) * r;
        const py = y + Math.sin(a * 0.785) * r;
        const i = this.at(px, py);
        if (!this.isRock(px, py) && this.ground[i] === ICE && this.ice[i] === SOLID) return [px, py];
      }
    }
    return [x, y];
  }

  // --- Ice ----------------------------------------------------------------------------------

  /** Weight on the ice: thin ice complains, and then gives way. The strain stays for whoever comes next. */
  private load(x: number, y: number, weight: number, dt: number): void {
    let i = this.at(x, y);
    if (this.ground[i] === ICE && this.ice[i] === OPEN) {
      // On the rim of a hole: the ice beside it is what carries her.
      const rim = CORNERS.map(([dx, dy]) => this.at(x - 0.5 + dx, y - 0.5 + dy)).filter((c) => this.ground[c] !== ICE || this.ice[c] !== OPEN);
      const away = (c: number) => len((c % W) + 0.5 - x, Math.floor(c / W) + 0.5 - y);
      i = rim.sort((a, b) => away(a) - away(b))[0] ?? i;
    }
    if (this.ground[i] !== ICE || this.ice[i] !== THIN) return;
    const before = this.stress[i]!;
    const now = before + (weight * dt) / (TUNE.thinBears * (this.prep.iceSense && weight === 1 ? 2 : 1));
    this.stress[i] = now;
    if (Math.floor(before * 3) !== Math.floor(now * 3) || before === 0) this.events.push({ k: 'crack', x, y });
    if (now < 1) return;
    this.breakAt(i, x, y);
    // The hole is under her, not only under one square of the grid.
    const away = (c: number) => len((c % W) + 0.5 - x, Math.floor(c / W) + 0.5 - y);
    const beside = CORNERS.map(([dx, dy]) => this.at(x - 0.5 + dx, y - 0.5 + dy)).sort((a, b) => away(a) - away(b));
    for (const c of beside) if (!this.isOpen(x, y) && this.ground[c] === ICE && this.ice[c] === THIN) this.breakAt(c, x, y);
  }

  /** After the turn the lake is breaking up: thin ice at the water's edge goes, all of it at first, then bit by bit. */
  private iceGoes(share: number): void {
    const s = this.signe;
    const l = this.lilja;
    const goes: number[] = [];
    for (let i = W; i < W * (H - 1); i++) {
      if (this.ground[i] !== ICE || this.ice[i] !== THIN) continue;
      const x = (i % W) + 0.5;
      const y = Math.floor(i / W) + 0.5;
      if (len(x - s.x, y - s.y) < 2.5 || len(x - l.x, y - l.y) < 2.5) continue;
      const edge = [i - 1, i + 1, i - W, i + W].some((n) => this.ground[n] === ICE && this.ice[n] === OPEN);
      if (edge && this.rand() < share) goes.push(i);
      else this.stress[i] = Math.max(this.stress[i]!, Math.min(TUNE.strainMax, this.stress[i]! + 0.2 * share));
    }
    for (const i of goes) {
      this.ice[i] = OPEN;
      this.stress[i] = 0;
    }
    if (goes.length > 0) this.events.push({ k: 'break', x: s.x, y: s.y - 6 });
  }

  private breakAt(i: number, x: number, y: number): void {
    this.ice[i] = OPEN;
    this.stress[i] = 0;
    this.events.push({ k: 'break', x, y });
    for (const n of [i - 1, i + 1, i - W, i + W]) {
      if (this.ground[n] === ICE && this.ice[n] === THIN) this.stress[n] = Math.min(0.97, this.stress[n]! + TUNE.strainSpread);
    }
  }

  private cells(x: number, y: number, r: number, fn: (i: number, cx: number, cy: number) => void): void {
    for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(H - 1, Math.floor(y + r)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(W - 1, Math.floor(x + r)); cx++) {
        if (len(cx + 0.5 - x, cy + 0.5 - y) <= r) fn(cy * W + cx, cx + 0.5, cy + 0.5);
      }
    }
  }

  private nearestIce(x: number, y: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bd = 99;
    this.cells(x, y, 4, (i, cx, cy) => {
      const d = len(cx - x, cy - y);
      if (d < bd && this.ground[i] !== ROCK && (this.ground[i] === LAND || this.ice[i] !== OPEN)) {
        bd = d;
        best = { x: cx, y: cy };
      }
    });
    return best;
  }

  /** Moves a body, sliding along rock and round things. */
  private slide(b: Body, dt: number, r: number, solidThings: boolean): void {
    const nx = b.x + b.vx * dt;
    if (!this.isRock(nx + Math.sign(b.vx) * r, b.y)) b.x = nx;
    else b.vx = 0;
    const ny = b.y + b.vy * dt;
    if (!this.isRock(b.x, ny + Math.sign(b.vy) * r)) b.y = ny;
    else b.vy = 0;
    if (!solidThings) return;
    for (const t of this.things) {
      if (t.kind === 'crate' && t.broken) continue;
      const d = len(b.x - t.x, b.y - t.y);
      const min = r + 0.42;
      if (d < min && d > 0.001) {
        const x = t.x + ((b.x - t.x) / d) * min;
        const y = t.y + ((b.y - t.y) / d) * min;
        if (!this.isRock(x, y)) {
          b.x = x;
          b.y = y;
        }
      }
    }
  }

  private end(won: boolean, cause: Cause | null): void {
    if (this.over) return;
    this.over = { won, cause };
    this.events.push({ k: 'end', won });
  }

  // --- The lake, a little different every night -----------------------------------------------

  private build(): void {
    const r = this.rand;
    const gx = 9;
    const gy = 18;
    const grid = Array.from({ length: gx * gy }, () => r());
    const noise = (x: number, y: number) => {
      const fx = (x / W) * (gx - 1.001);
      const fy = (Math.min(y, LAKE - 1) / LAKE) * (gy - 1.001);
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const s = (t: number) => t * t * (3 - 2 * t);
      const u = s(fx - ix);
      const v = s(fy - iy);
      const g = (a: number, b: number) => grid[b * gx + a]!;
      return (g(ix, iy) * (1 - u) + g(ix + 1, iy) * u) * (1 - v) + (g(ix, iy + 1) * (1 - u) + g(ix + 1, iy + 1) * u) * v;
    };
    const p1 = r() * 6;
    // Two leads of open water, right across the lake.
    const leads = [(x: number) => 48 + Math.sin(x / 5 + p1) * 1.6, (x: number) => 25.5 + Math.sin(x / 6 + p1 * 2) * 1.8];
    const lx = 13 + r() * 14;
    const ly = 7.5;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const bankL = 2 + noise(3, y) * 3 + Math.sin(y / 6) * 0.8;
        const bankR = W - 2 - noise(35, y) * 3 - Math.sin(y / 7 + 2) * 0.8;
        const shore = HOME_Y + Math.sin(x / 4) * 0.7;
        this.ground[i] = y >= shore ? (x < 6 || x > W - 7 || y > H - 3 ? ROCK : LAND) : x < bankL || x > bankR || y < 2 ? ROCK : ICE;
        const c = Math.min(...leads.map((lead) => Math.abs(y + 0.5 - lead(x))));
        let ice = noise(x, y) > 0.56 ? THIN : SOLID;
        // The first dark patch, right in front of home: go round, or run.
        if (len((x - W / 2) / 2.2, y - 69.5) < 3.2) ice = THIN;
        if (y > 73) ice = SOLID;
        if (c < 3.4) ice = THIN;
        if (c < 2.1) ice = OPEN;
        const d = len(x + 0.5 - lx, y + 0.5 - ly);
        if (d < 6.2) ice = THIN;
        if (d < 1.9) ice = SOLID;
        if (len(x - lx + 4, y - ly - 3) < 1.2 || len(x - lx - 4, y - ly - 2) < 1.2) ice = OPEN;
        this.ice[i] = ice;
      }
    }
    // Rocks to hide behind and slide things into.
    const rocks: [number, number, number][] = [[9 + r() * 4, 65, 1.1], [29 + r() * 4, 63, 1.2], [15 + r() * 3, 55, 1], [18 + r() * 5, 38, 1.7], [9 + r() * 3, 40, 1.2], [30 + r() * 3, 37, 1.4], [26 + r() * 4, 16, 1.1], [9 + r() * 4, 18, 1.2]];
    for (const [x, y, rad] of rocks) this.cells(x, y, rad, (i) => (this.ground[i] = ROCK));
    const thing = (kind: Thing['kind'], x: number, y: number, broken = false) => {
      const [px, py] = this.spotFor(x, y);
      this.things.push({ id: this.nextId++, kind, x: px, y: py, vx: 0, vy: 0, broken, fire: 0, fish: 0 });
    };
    // The supply sled that never made it, and what fell off it.
    const wx = 21 + r() * 4;
    thing('brazier', wx, 60, true);
    for (const [dx, dy] of [[-2.2, -1], [1.8, 0.8], [-1, 1.6], [3, -1.4]]) thing('crate', wx + dx!, 60 + dy!);
    thing('crate', 12 + r() * 4, 53);
    thing('brazier', 14 + r() * 3, 35, true);
    thing('crate', 24 + r() * 3, 41);
    thing('crate', 11 + r() * 2, 31.5);
    thing('crate', 27 + r() * 3, 32);
    thing('brazier', 21 + r() * 4, 18, true);
    thing('crate', 14 + r() * 3, 20);
    this.lilja.x = lx;
    this.lilja.y = ly;
  }

  /** Solid ice near a spot, made solid if need be, so nothing starts out sinking. */
  private spotFor(x: number, y: number): [number, number] {
    let px = x;
    for (let k = 0; k < 12 && this.ground[this.at(px, y)] !== ICE; k++) px += k % 2 ? k * 0.7 : -k * 0.7;
    this.cells(px, y, 0.9, (i) => {
      if (this.ground[i] === ICE) this.ice[i] = SOLID;
    });
    return [px, y];
  }
}
