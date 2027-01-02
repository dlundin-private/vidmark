import { TAU, type G, type RGB, type Standing } from '../look/brush';
import { Cast, type Villager } from '../look/cast';
import type { Trade } from '../look/city';
import type { Body, Scene, View } from '../look/scene';
import type { MapObject } from '../systems/tiledMap';
import { CRAFT, KIN, THOUGHT } from '../look/icons';
import type { Foe } from './foes';
import type { Person, Posted } from './life';
import type { Folk } from './plain';
import type { Walker } from './walkers';
import type { Aimed, KinAimed, ThoughtAimed, WantAimed, Magic } from './magic';
import { BEYOND, footOf, hides, type Place, PLANKS, wildHides } from './place';

// A district's things, from its map, and Signe and the others walking among them.

/** What shows on the outside of what Signe has kept and lost. */
export interface Kept {
  coat: boolean;
  /** She knows her sister. */
  swim: boolean;
}

/** What magic and its troubles add to the picture. */
export interface Stir {
  foes: readonly Foe[];
  /** What they are: wolves, or people with bars or staffs. */
  kind: 'wolf' | 'thief' | 'warden' | 'villager';
  /** Seconds a foe crouches before it leaps. */
  tell: number;
  /** Where she is aiming, with what, and how far she reaches. */
  aim: { spell: Magic; at: Aimed | KinAimed | ThoughtAimed | WantAimed; reach: number } | null;
  /** While she reads them: where those who prowl will leap, the next one first. */
  foreseen: readonly { f: Foe; x: number; y: number }[];
  /** Squares with the tracks of those that ran. */
  tracks: ReadonlySet<string>;
  /** Things with Craft in them, by id. */
  effect(id: number): 'strengthened' | 'weakened' | null;
  /** Whether the lamps are out at a point. */
  out(x: number, y: number): boolean;
  /** Lanterns that have gone out, by id. */
  dark(id: number): boolean;
}

/** The colour of what she is about to do. */
const colourOf = (spell: Magic): string => ('kin' in spell ? KIN[spell.kin] : 'thought' in spell ? THOUGHT[spell.thought] : spell.says ? THOUGHT.send : spell.wants ? KIN.calm : CRAFT[spell.action]).colour;

/** '#82e1ff' as '130,225,255'. */
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

const HOUSES: Record<string, { lamp: boolean; hue: RGB }> = {
  house: { lamp: true, hue: [128, 50, 40] },
  'house-small': { lamp: true, hue: [112, 78, 52] },
  hut: { lamp: true, hue: [96, 72, 56] },
  boathouse: { lamp: false, hue: [82, 78, 82] },
  shelter: { lamp: false, hue: [88, 72, 64] },
};

const STONE_HOUSES: Record<string, Parameters<Cast['drawStoneHouse']>[3]> = {
  'hollow-house': { hue: [132, 138, 148], lamp: true, smoke: true },
  hall: { hue: [122, 116, 112], lamp: false, marks: true },
  stonehouse: { hue: [116, 122, 134], lamp: true, smoke: true },
  'stonehouse-big': { hue: [108, 112, 126], lamp: true, smoke: true },
  inn: { hue: [142, 118, 98], lamp: true, smoke: true, sign: true },
  forge: { hue: [92, 88, 94], lamp: false, smoke: true, forge: true },
  'tithe-house': { hue: [84, 88, 106], lamp: false, bars: true },
};

/** Kronvall's houses, and what is done in them. */
const TRADES: Record<string, Trade> = { 'town-house': 'home', 'bake-house': 'bake', 'ledger-house': 'ledger', 'guest-house': 'guest', 'children-house': 'children' };

/** What tells them apart, on Gråslätten: a belt, a cord, a hem (content/data/rows.ts). */
const MARKS: Record<string, RGB> = {
  rank_erik: [206, 176, 92], rank_anders: [170, 178, 190], rank_olof: [214, 206, 186], rank_jons: [190, 52, 44], rank_tore: [120, 74, 52], rank_germund: [96, 128, 92],
  rank_hemming: [168, 124, 64], rank_sigrid: [92, 140, 170], rank_halvard: [160, 96, 120], rank_truls: [222, 214, 200], rank_rasmus: [128, 110, 170], rank_bjorn: [186, 142, 88],
};

export class KallsjoFigures extends Cast {
  private stride = 0;
  private wind = 0;
  /** How much she can be seen through what she is behind: 1 is not at all. */
  private readonly clear = new Map<number, number>();
  /** Everything laid with planks: jetties, bridges, the walk over the spillway. */
  private readonly planks: { x0: number; y0: number; x1: number; y1: number }[] = [];

  constructor(private readonly place: Place) {
    super();
    const { w, h } = place;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (place.map.ground[y * w + x] !== PLANKS || (x > 0 && place.map.ground[y * w + x - 1] === PLANKS)) continue;
      let x1 = x;
      while (x1 < w && place.map.ground[y * w + x1] === PLANKS) x1++;
      const above = this.planks.find((q) => q.x0 === x && q.x1 === x1 && q.y1 === y);
      if (above) above.y1 = y + 1;
      else this.planks.push({ x0: x, y0: y, x1, y1: y + 1 });
    }
    // A jetty comes a little way up on the shore.
    for (const q of this.planks) if (place.map.ground[q.y1 * w + q.x0] === 0) q.y1 += 0.4;
  }

  draw(g: G, scene: Scene, signe: Body & { face: number }, people: readonly (Person | Posted | Walker | Folk)[], kept: Kept, v: View, w: number, h: number, dt: number, t: number, wind: number, stir: Stir): void {
    this.begin(g, scene, v, w, h, t);
    this.wind = wind;
    const moor = this.place.map.numbers.moor !== undefined;
    this.stride += Math.hypot(signe.vx, signe.vy) * dt * 2.7;
    if (!moor) this.drawPeaks();
    this.drawWays();
    this.drawDam();
    for (const j of this.planks) this.drawPlanks(j);
    for (const o of this.place.things) if (o.type === 'steps') this.drawSteps(o.footprint.x + o.footprint.w / 2, o.footprint.y + o.footprint.h, o.footprint.w / 2);
    this.drawMarks();
    this.drawTracks(stir.tracks);
    for (const f of stir.foes) if (f.state === 'tell') this.drawTell(f, stir.tell);
    stir.foreseen.forEach((q, i) => this.drawForeseen(q, i === 0));
    const list: Standing[] = [{ y: signe.y, f: () => this.signe(signe, this.stride, { coat: kept.coat, water: false, cold: false }) }];
    const left = v.camX - w / 2 / v.s - 4;
    const right = v.camX + w / 2 / v.s + 4;
    const top = v.camY - h / 2 / (v.s * v.ys) - 2;
    const bottom = v.camY + h / 2 / (v.s * v.ys) + 5;
    for (const p of people) {
      if (p.x < left || p.x > right || p.y < top || p.y > bottom) continue;
      const sits = 'sits' in p && p.sits;
      const person = () => (p.id === 'lilja' || ('look' in p && p.look === 'lilja') ? this.lilja(p, p.stride, { known: kept.swim, hollow: p.hollow, water: 'swims' in p && !!p.swims, cold: false }) : this.villager('look' in p ? (p.look as Villager) : (p.id as Villager), p, p.stride, p.hollow, sits));
      list.push({ y: p.y, f: () => {
        if (!sits) return person();
        this.seated(p, person);
        if ('blanket' in p && p.blanket) this.shawl(p);
      } });
    }
    for (const f of stir.foes) list.push({ y: f.y, f: () => this.drawFoe(f, stir.kind) });
    for (const o of this.place.things) {
      if (o.type === 'steps') continue;
      const rest = footOf(o);
      const drift = this.place.drift.get(o.id);
      const foot = drift ? { x: rest.x + drift.x, y: rest.y + drift.y } : rest;
      const reach = o.type === 'hill-wall' || o.type === 'winter-hall' ? o.footprint.w / 2 : 0;
      if (foot.x < left - reach || foot.x > right + reach || foot.y < top || foot.y > bottom) continue;
      const a = this.glass(o.id, hides(o, signe.x, signe.y), dt);
      list.push({
        y: foot.y,
        f: () => {
          const effect = stir.effect(o.id);
          if (effect) this.drawWorked(o, foot.x, foot.y, effect);
          g.globalAlpha = a;
          if (o.type === 'lantern' && stir.dark(o.id)) this.drawLantern(foot.x, foot.y, true);
          else this.drawThing(o, foot.x, foot.y, !stir.out(foot.x, foot.y - 0.2));
          g.globalAlpha = 1;
        },
      });
    }
    this.place.forest.forEach((tree, i) => {
      if (tree.x < left || tree.x > right || tree.y < top || tree.y > bottom) return;
      const a = this.glass(-1 - i, wildHides(tree, signe.x, signe.y), dt);
      list.push({
        y: tree.y,
        f: () => {
          g.globalAlpha = a;
          if (tree.drift) this.drawDrift(tree.x, tree.y, tree.size, tree.mist, i);
          else this.drawSpruce(tree.x, tree.y, tree.size, tree.mist);
          g.globalAlpha = 1;
        },
      });
    });
    this.stand(list);
    if (moor) this.drawDistance(this.place.w, this.place.h);
    this.drawRings(dt);
    this.drawBits(dt);
    if (stir.aim) this.drawAim(signe, stir.aim.spell, stir.aim.at, stir.aim.reach);
    if (!scene.spring) this.drawSnow(dt, wind);
  }

  /** A spell takes hold. */
  cast(spell: Magic, at: { x: number; y: number; r: number }): void {
    const c = channels(colourOf(spell)).split(',').map(Number) as unknown as RGB;
    this.rings.push({ x: at.x, y: at.y, t: 0, c, r: at.r + 0.5 });
    this.spray(at.x, at.y, 18, c, { up: 2.4, out: 1.8, size: 0.05, glow: true, life: 0.9 });
  }

  /** Teeth, or something hard. */
  blow(x: number, y: number, hers: boolean): void {
    if (hers) this.spray(x, y, 12, [170, 26, 22], { up: 3, out: 2, size: 0.06 });
    else this.spray(x, y, 14, [214, 226, 238], { up: 3.4, out: 2.6, size: 0.07 });
  }

  protected drawFoe(f: Foe, kind: Stir['kind']): void {
    if (kind !== 'wolf') return this.thief(kind === 'villager' ? (f.id % 2 ? 'west-armed' : 'east-armed') : kind === 'thief' ? (f.id === 0 ? 'knut' : 'thief') : f.id === 0 ? 'vidar' : 'warden', f, f.stride, f.state, f.state === 'drown' ? Math.min(1, (2.6 - f.t) * 1.6) : 0);
    this.drawWolf(f.state === 'yield' || f.state === 'calm' ? { ...f, state: 'rest' } : f);
  }

  /** Where one that crouches is about to go. */
  private drawTell(f: Foe, tell: number): void {
    const { g } = this;
    const k = Math.max(0, Math.min(1, 1 - f.t / tell));
    const x = this.sx(f.x);
    const y = this.sy(f.y);
    const reach = 5.4 * this.v.s * Math.min(1, 0.35 + k * 1.3);
    const ex = x + Math.cos(f.face) * reach;
    const ey = y + Math.sin(f.face) * reach * this.v.ys;
    const grad = g.createLinearGradient(x, y, ex, ey);
    grad.addColorStop(0, `rgba(225,45,30,${0.3 + k * 0.5})`);
    grad.addColorStop(1, 'rgba(225,45,30,0)');
    g.strokeStyle = grad;
    g.lineWidth = this.v.s * (0.75 - k * 0.3);
    g.lineCap = 'butt';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(ex, ey);
    g.stroke();
  }

  /** What one of them means to do, before it does it. */
  private drawForeseen({ f, x, y }: { f: Foe; x: number; y: number }, next: boolean): void {
    const { g, v } = this;
    g.strokeStyle = `rgba(${channels(THOUGHT.read.colour)},${next ? 0.85 : 0.28})`;
    g.lineWidth = v.s * (next ? 0.09 : 0.05);
    g.setLineDash([v.s * 0.2, v.s * 0.16]);
    g.beginPath();
    g.moveTo(this.sx(f.x), this.sy(f.y));
    g.lineTo(this.sx(x), this.sy(y));
    g.stroke();
    g.setLineDash([]);
  }

  /** Ice she has laid to break looks whole to everyone but her. */
  private drawMarks(): void {
    const { g, v } = this;
    g.setLineDash([v.s * 0.12, v.s * 0.12]);
    for (const m of this.place.marks) if (m.kind === 'armed') this.ringAt(m.x + 0.5, m.y + 0.5, 0.32, 'rgba(255,120,95,0.75)');
    g.setLineDash([]);
  }

  /** Paw prints north, from where they turned. */
  private drawTracks(tracks: ReadonlySet<string>): void {
    const u = this.v.s;
    for (const key of tracks) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      if (Math.abs(x - this.v.camX) > 20 || Math.abs(y - this.v.camY) > 24) continue;
      for (let i = 0; i < 4; i++) this.blob(this.sx(x + 0.36 + (i % 2) * 0.26), this.sy(y + 0.12 + i * 0.25), u * 0.055, u * 0.045, 'rgba(24,36,62,0.5)');
    }
  }

  /** Something with Craft in it, before it wears off. */
  private drawWorked(o: MapObject, x: number, y: number, effect: 'strengthened' | 'weakened'): void {
    this.ringAt(x, y - (o.footprint.h > 1 ? o.footprint.h / 2 : 0), o.footprint.w / 2 + 0.2, effect === 'strengthened' ? 'rgba(130,225,255,0.55)' : 'rgba(255,120,95,0.55)');
  }

  private drawAim(from: { x: number; y: number }, spell: Magic, at: Aimed | KinAimed | ThoughtAimed | WantAimed, reach: number): void {
    const { g, v } = this;
    const u = v.s;
    const c = at.plan.ok ? channels(colourOf(spell)) : '176,180,190';
    g.lineWidth = 1.5;
    g.strokeStyle = `rgba(${c},0.4)`;
    g.setLineDash([5, 7]);
    g.beginPath();
    g.ellipse(this.sx(from.x), this.sy(from.y), reach * u, reach * u * v.ys, 0, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    if ('way' in at && at.way !== undefined) {
      const way = at.way;
      g.fillStyle = `rgba(${c},0.28)`;
      g.beginPath();
      for (const [f, o] of [[0.4, 0.4], [3.4, 0.5], [3.4, 0.95], [4.5, 0], [3.4, -0.95], [3.4, -0.5], [0.4, -0.4]] as const) {
        g.lineTo(this.sx(from.x + Math.cos(way) * f - Math.sin(way) * o), this.sy(from.y + Math.sin(way) * f + Math.cos(way) * o));
      }
      g.closePath();
      g.fill();
      if (at.plan.ok) this.ringAt(at.x, at.y, at.r, `rgba(${c},0.95)`);
      return;
    }
    g.fillStyle = `rgba(${c},0.2)`;
    g.beginPath();
    g.ellipse(this.sx(at.x), this.sy(at.y), at.r * u, at.r * u * v.ys, 0, 0, TAU);
    g.fill();
    this.ringAt(at.x, at.y, at.r, `rgba(${c},0.95)`);
  }

  /** Someone goes through the ice. */
  splash(x: number, y: number): void {
    this.spray(x, y, 26, [120, 175, 195], { up: 5, out: 2.4, size: 0.07 });
    this.spray(x, y, 9, [200, 232, 244], { up: 3.4, out: 2.2, size: 0.1 });
  }

  /** What she walks behind turns to glass, so she is never lost. */
  private glass(id: number, hiding: boolean, dt: number): number {
    const was = this.clear.get(id) ?? 1;
    if (!hiding && was > 0.995) return 1;
    const a = was + ((hiding ? 0.38 : 1) - was) * (1 - Math.exp(-9 * dt));
    this.clear.set(id, a);
    return a;
  }

  /** The mountains north of the valley, range behind range. The road north goes in between them. */
  private drawPeaks(): void {
    if (this.sy(0) < 0) return;
    for (let row = 5; row >= 0; row--) {
      const step = 8.5;
      for (let i = -2; i * step < this.place.w + BEYOND; i++) {
        const seed = row * 31 + i * 7 + 40;
        const x = i * step + (row % 2) * 4.2 + ((seed * 5) % 7) * 0.3;
        if (row < 2 && Math.abs(x - 37.6) < 6.4) continue;
        this.drawPeak(x, -1.6 - row * 2.6, 13 + (seed % 4), 5.6 + ((seed * 3) % 5) * 0.55, seed, Math.min(0.85, 0.1 + row * 0.15));
      }
    }
  }

  /** `on`: there is light in its windows, if it has any. */
  private drawThing(o: MapObject, x: number, y: number, on: boolean): void {
    const trade = TRADES[o.type];
    if (trade) return this.drawTownHouse(x, y, o.footprint.w / 2, o.id, on, trade);
    const stone = STONE_HOUSES[o.type];
    const { g } = this;
    const under = this.place.flooded(o.footprint.x + 0.5, o.footprint.y + o.footprint.h - 0.5);
    if (under && o.footprint.w > 2) {
      // Rooftops in brown water: it stands to the sills.
      const u = this.v.s;
      g.save();
      g.beginPath();
      g.rect(this.sx(x) - u * 4, this.sy(y) - u * 6, u * 8, u * 6);
      g.clip();
      g.translate(0, u * 1.25);
      if (stone) this.drawStoneHouse(x, y, o.footprint.w / 2, { ...stone, lamp: false, smoke: false, forge: false });
      else this.drawHouse(x, y, o.footprint.w / 2, false, HOUSES[o.type]?.hue ?? [96, 72, 56]);
      g.restore();
      this.blob(this.sx(x), this.sy(y), o.footprint.w * 0.56 * u, u * 0.1, 'rgba(150,170,180,0.35)');
      return;
    }
    if (stone) return this.drawStoneHouse(x, y, o.footprint.w / 2, stone);
    const house = HOUSES[o.type];
    if (house) return this.drawHouse(x, y, o.footprint.w / 2, house.lamp && !this.scene.spring, house.hue);
    switch (o.type) {
      case 'tree-birch': return this.drawBirch(x, y, o.id);
      case 'tree-spruce': return this.drawSpruce(x, y, 1.3 + (o.id % 5) * 0.08);
      case 'ruin': return this.drawRuin(x, y, o.footprint.w / 2, o.id);
      case 'statue': return this.drawStatue(x, y);
      case 'cairn': return o.broken ? this.drawFallenCairn(x, y) : this.drawCairn(x, y);
      case 'net-rack': return this.drawRack(x, y, !o.broken);
      case 'boat': return this.drawBoat(x, y, o.broken);
      case 'sled': case 'tithe-sled': return this.drawSled(x, y);
      case 'crate': return this.drawCrate(x, y, o.broken, 0);
      case 'reeds': return this.drawReeds(x, y, o.id);
      case 'ice-marker': return this.drawMarker(x, y);
      case 'rope': return this.drawRope(x, y);
      case 'letter-box': return this.drawLetterBox(x, y);
      case 'firepit': return this.drawFire(x, y, 1.1);
      case 'net-ice': return this.drawNetHole(x, y);
      case 'torch-burnt': return this.drawTorch(x, y);
      case 'lantern':
        this.drawLantern(x, y);
        return this.drawFarLight(x, y - 1.6);
      case 'sluice-cart': return this.drawCart(x, y, [120, 126, 138], false);
      case 'windlass-cart': return this.drawCart(x, y, [92, 70, 52], true);
      case 'relief-plug': return under ? undefined : this.drawBlocks(x, y, 2, 1.5, 'H');
      case 'cut-wall': return this.drawBlocks(x, y, 0.95, 0.9);
      case 'gallery-door': return this.drawGalleryDoor(x, y, !o.broken);
      case 'drawing-table': return this.drawTable(x, y, o.broken);
      case 'tally-chest': return this.drawChest(x, y);
      case 'cot': return this.drawCot(x, y, o.broken);
      case 'dam-crack': return this.drawCrack(x, y);
      case 'cramp': return this.drawCramp(x, y);
      case 'longhall': return this.drawLonghall(x, y, o.footprint.w / 2);
      case 'turf-house': return this.drawTurfHouse(x, y, o.footprint.w / 2, o.id, !!o.changed);
      case 'road-pole': return this.drawPole(x, y, o.id, this.wind);
      case 'hall-bell': return this.drawBell(x, y, o.broken);
      case 'well': return this.drawWell(x, y);
      case 'grave': return this.drawGrave(x, y, o.id, !!o.changed);
      case 'milk-pail': return this.drawPail(x, y);
      case 'goat-bell': return this.drawGoatBell(x, y);
      case 'mark-stone': return this.drawMarkStone(x, y);
      case 'gatepost': return this.drawGatepost(x, y, o.footprint.x < this.place.map.numbers.gateX0! ? 1 : -1);
      case 'dyke': return this.drawDyke(x, y, o.footprint.w / 2, o.id);
      case 'fence': return this.drawFence(x, y, o.footprint.w / 2);
      case 'goat-shed': return this.drawGoatShed(x, y, o.footprint.w / 2);
      case 'goat': return this.drawGoat(x, y, o.id);
      case 'ranked': return this.drawRanked(x, y, o.id, x < 40 ? 1 : -1, { fallen: o.broken, ...(MARKS[o.inspect ?? ''] ? { mark: MARKS[o.inspect!]! } : {}) });
      case 'rank-child': return this.drawRanked(x, y, o.id, 1, { child: true, mitten: !o.changed });
      case 'weapons': return this.drawWeapons(x, y, o.id);
      case 'burnt-coat': return this.drawBurntCoat(x, y);
      case 'winter-hall': return this.drawWinterHall(x, y, o.footprint.w / 2);
      case 'street-lamp': return this.drawStreetLamp(x, y, on);
      case 'hill-wall': return this.drawHillWall(x, y, o.footprint.w / 2, o.id);
      case 'gate-pier': return this.drawGatePier(x, y, on);
      case 'soup-kettle': return this.drawKettle(x, y, on);
      case 'long-bench': return this.drawLongBench(x, y, o.footprint.w / 2);
      case 'brooms': return this.drawBrooms(x, y);
      case 'bread-rack': return this.drawBreadRack(x, y, o.footprint.w / 2);
      case 'ledger-stack': return this.drawLedgers(x, y, o.id);
      case 'snow-child': return this.drawSnowChild(x, y);
      case 'boulder': return this.drawBoulder(x, y, o.id);
      case 'heather': return this.drawHeather(x, y, o.id);
    }
  }

  /** Planks, but not where they have gone. */
  private drawPlanks(j: { x0: number; y0: number; x1: number; y1: number }): void {
    if (this.sx(j.x1) < 0 || this.sx(j.x0) > this.w || this.sy(j.y1) < 0 || this.sy(j.y0) > this.h) return;
    const { g, v } = this;
    const gone: [number, number][] = [];
    for (let y = j.y0; y < Math.floor(j.y1); y++) for (let x = j.x0; x < j.x1; x++) if (this.place.ice[y * this.place.w + x] === 0) gone.push([x, y]);
    if (gone.length === (j.x1 - j.x0) * Math.floor(j.y1 - j.y0)) return;
    this.drawJetty(j.x0, j.y0, j.x1, j.y1);
    for (const [x, y] of gone) {
      g.fillStyle = 'rgb(3,9,16)';
      const s = v.s;
      g.fillRect(this.sx(x) - 1, this.sy(y) - 1, s + 2, s * v.ys + 2);
      // Broken ends.
      g.fillStyle = this.lit([150, 118, 84], x, y);
      for (let i = 0; i < 3; i++) {
        if (!gone.some(([gx, gy]) => gx === x - 1 && gy === y)) g.fillRect(this.sx(x) - 1, this.sy(y + i / 3) + 1, s * (0.1 + ((i * 7 + x) % 3) * 0.06), s * 0.16);
        if (!gone.some(([gx, gy]) => gx === x + 1 && gy === y)) g.fillRect(this.sx(x + 1) - s * (0.08 + ((i * 5 + y) % 3) * 0.06), this.sy(y + i / 3) + 1, s * 0.22, s * 0.16);
      }
    }
  }

  /** Maren's Dam, seen from the city: a wall of blocks across the whole gorge, stairs up either end, and the spillway's ice down the middle. */
  private drawDam(): void {
    const n = this.place.map.numbers;
    if (n.crestY1 === undefined || n.faceY1 === undefined) return;
    const { g } = this;
    const u = this.v.s;
    const top = this.sy(n.crestY1 + 1);
    const foot = this.sy(n.faceY1 + 1);
    if (foot < -u || this.sy(n.crestY0!) > this.h) return;
    const x0 = Math.max(-u, this.sx(6.6));
    const x1 = Math.min(this.w + u, this.sx(59));
    const at = this.scene.focus;
    const c = (k: RGB, a = 1) => this.lit(k, at.x, n.faceY1! + 1, a);
    const wall = g.createLinearGradient(0, top, 0, foot);
    wall.addColorStop(0, c([132, 138, 150]));
    wall.addColorStop(1, c([78, 84, 100]));
    g.fillStyle = wall;
    g.fillRect(x0, top, x1 - x0, foot - top);
    const rows = 8;
    const row = (foot - top) / rows;
    g.strokeStyle = c([58, 62, 78], 0.8);
    g.lineWidth = Math.max(1, u * 0.045);
    g.beginPath();
    for (let r = 0; r < rows; r++) {
      g.moveTo(x0, top + r * row);
      g.lineTo(x1, top + r * row);
      for (let k = Math.floor(this.v.camX - this.w / 2 / u) - 1; this.sx(k) < x1; k += 1.25) {
        const bx = this.sx(Math.round(k / 1.25) * 1.25 + (r % 2 ? 0.62 : 0));
        if (bx < x0) continue;
        g.moveTo(bx, top + r * row);
        g.lineTo(bx, top + (r + 1) * row);
      }
    }
    g.stroke();
    // A hundred years of seeping.
    for (let i = 0; i < 17; i++) {
      const wx = 11 + i * 2.9 + ((i * 7) % 5) * 0.3;
      if (Math.abs(wx - 33) < 3.6 || Math.abs(wx - 55.5) < 2.4) continue;
      const w = u * (0.16 + ((i * 3) % 4) * 0.07);
      g.fillStyle = c([190, 210, 224], 0.32);
      g.beginPath();
      g.moveTo(this.sx(wx) - w, top);
      g.lineTo(this.sx(wx) + w, top);
      g.lineTo(this.sx(wx) + w * 0.2, top + (foot - top) * (0.35 + ((i * 5) % 6) * 0.1));
      g.fill();
    }
    // The stairs.
    for (const s of [n.stairWX!, n.stairEX!]) {
      const steps = 13;
      const h = (foot - top) / steps;
      for (let i = 0; i < steps; i++) {
        g.fillStyle = c([150, 156, 168]);
        g.fillRect(this.sx(s), top + i * h, u * 3, h * 0.62);
        g.fillStyle = c([64, 68, 84]);
        g.fillRect(this.sx(s), top + i * h + h * 0.62, u * 3, h * 0.38 + 0.5);
      }
      g.fillStyle = c([176, 184, 198]);
      for (const k of [-0.16, 2.96]) g.fillRect(this.sx(s + k), top - u * 0.1, u * 0.2, foot - top + u * 0.16);
    }
    this.drawSpill(n.spillX0!, n.spillX1! + 1, top, foot);
    // Its lip, with snow on.
    g.fillStyle = c([206, 216, 230]);
    const gap = this.place.flooded(n.spillX0! - 1.5, n.crestY1) ? [n.spillX0! - 2, n.spillX1! + 2] as const : [n.spillX0!, n.spillX1! + 1] as const;
    for (const [a, b] of [[6.6, n.stairWX!], [n.stairWX! + 3, gap[0]], [gap[1], n.stairEX!], [n.stairEX! + 3, 59]] as const) g.fillRect(this.sx(a), top - u * 0.14, (b - a) * u, u * 0.2);
  }

  /** Over the spillway: ice with a little water behind it. If the dam has gone, all of the lake. */
  private drawSpill(x0: number, x1: number, top: number, foot: number): void {
    const { g, t } = this;
    const u = this.v.s;
    const gone = this.place.flooded(x0 - 1.5, this.place.map.numbers.crestY1!);
    const [a, b] = gone ? [x0 - 2, x1 + 1] : [x0 + 0.5, x1 - 0.5];
    const left = this.sx(a);
    const w = (b - a) * u;
    if (left > this.w || left + w < 0) return;
    const fall = g.createLinearGradient(0, top, 0, foot);
    fall.addColorStop(0, gone ? 'rgb(28,52,62)' : 'rgb(104,146,166)');
    fall.addColorStop(1, gone ? 'rgb(126,150,160)' : 'rgb(176,208,222)');
    g.fillStyle = fall;
    g.fillRect(left, top - (gone ? u * 0.1 : 0), w, foot - top + u * 0.1);
    const strands = gone ? 26 : 15;
    for (let i = 0; i < strands; i++) {
      const x = left + ((i + 0.5) / strands) * w + Math.sin(i * 5.1) * u * 0.1;
      const speed = gone ? 1.9 : 0.35;
      const k = (t * speed * (0.7 + ((i * 3) % 5) * 0.12) + i * 0.37) % 1;
      g.fillStyle = `rgba(232,244,250,${gone ? 0.5 : 0.35})`;
      // Icicles hold still; what runs between them doesn't.
      if (!gone && i % 2) g.fillRect(x - u * 0.07, top, u * 0.14, (foot - top) * (0.5 + ((i * 7) % 5) * 0.12));
      else g.fillRect(x - u * 0.03, top + (foot - top) * k * 0.8, u * 0.06, (foot - top) * 0.2);
    }
    for (let i = 0; i < (gone ? 9 : 4); i++) this.blob(left + w * ((i + 0.5) / (gone ? 9 : 4)), foot + u * 0.05, u * (0.5 + 0.1 * Math.sin(t * 5 + i * 2)), u * 0.18, 'rgba(226,240,246,0.5)');
  }

  private drawGalleryDoor(x: number, y: number, open: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const px = this.sx(x);
    const py = this.sy(y);
    g.fillStyle = 'rgb(8,10,16)';
    g.fillRect(px - u * 0.42, py - u * 1.35, u * 0.84, u * 1.35);
    g.strokeStyle = this.lit([150, 156, 168], x, y);
    g.lineWidth = u * 0.12;
    g.strokeRect(px - u * 0.48, py - u * 1.4, u * 0.96, u * 1.44);
    // The iron door, half open; or, with the roof mended, wide.
    g.fillStyle = this.lit([104, 66, 50], x, y);
    g.fillRect(px + u * (open ? 0.3 : -0.02), py - u * 1.35, u * (open ? 0.14 : 0.44), u * 1.35);
    if (!open) for (const [a, b] of [[-0.24, 0.12], [-0.02, 0.1], [-0.14, 0.28]] as const) this.blob(px + a * u, py - b * u, u * 0.16, u * 0.12, this.lit([88, 92, 104], x, y));
  }

  private drawTable(x: number, y: number, broken: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const px = this.sx(x);
    const py = this.sy(y);
    this.blob(px, py, u * 0.6, u * 0.16, 'rgba(2,8,16,0.4)');
    g.strokeStyle = this.lit([92, 66, 46], x, y);
    g.lineWidth = u * 0.08;
    g.beginPath();
    for (const k of [-0.42, 0.42]) {
      g.moveTo(px + k * u, py);
      g.lineTo(px + k * u * 0.8, py - u * 0.6);
    }
    g.stroke();
    g.fillStyle = this.lit([168, 128, 84], x, y);
    for (const [k, tilt] of broken ? [[-1, 0.2], [1, -0.1]] as const : [[-1, 0], [1, 0]] as const) {
      g.save();
      g.translate(px + k * u * 0.29, py - u * 0.68);
      g.rotate(tilt);
      g.fillRect(-u * 0.3, -u * 0.14, u * 0.6, u * 0.28);
      g.restore();
    }
  }

  private drawChest(x: number, y: number): void {
    const { g } = this;
    const u = this.v.s;
    const px = this.sx(x);
    const py = this.sy(y) + u * 0.15;
    this.blob(px, py, u * 0.5, u * 0.15, 'rgba(2,8,16,0.4)');
    g.fillStyle = this.lit([112, 78, 50], x, y);
    g.fillRect(px - u * 0.4, py - u * 0.4, u * 0.8, u * 0.4);
    g.fillStyle = this.lit([140, 102, 66], x, y);
    g.fillRect(px - u * 0.42, py - u * 0.54, u * 0.84, u * 0.17);
    g.fillStyle = this.lit([210, 184, 130], x, y);
    for (let i = 0; i < 5; i++) g.fillRect(px - u * 0.28 + i * u * 0.13, py - u * (0.72 + (i % 2) * 0.08), u * 0.05, u * 0.24);
  }

  private drawCot(x: number, y: number, broken: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const px = this.sx(x);
    const py = this.sy(y);
    this.blob(px, py, u * 0.62, u * 0.14, 'rgba(2,8,16,0.4)');
    g.save();
    g.translate(px, py - u * 0.26);
    if (broken) g.rotate(0.24);
    g.fillStyle = this.lit([104, 76, 52], x, y);
    g.fillRect(-u * 0.56, 0, u * 1.12, u * 0.1);
    g.fillRect(-u * 0.52, 0, u * 0.08, u * 0.26);
    if (!broken) g.fillRect(u * 0.44, 0, u * 0.08, u * 0.26);
    g.fillStyle = this.lit([176, 170, 156], x, y);
    g.fillRect(-u * 0.54, -u * 0.14, u * 1.08, u * 0.16);
    g.restore();
  }

  /** Wide enough for a hand, across the whole crest, with water breathing in it. */
  private drawCrack(x: number, y: number): void {
    const { g } = this;
    const u = this.v.s;
    const line = (w: number, colour: string) => {
      g.strokeStyle = colour;
      g.lineWidth = w;
      g.lineJoin = 'round';
      g.beginPath();
      for (const [dx, dy] of [[-0.5, -1.45], [0.12, -0.9], [-0.22, -0.35], [0.3, 0.2], [-0.05, 0.75], [0.35, 1.4], [0.1, 2.3], [0.5, 3.4]] as const) g.lineTo(this.sx(x + dx), this.sy(y + dy));
      g.stroke();
    };
    line(u * 0.3, 'rgba(150,215,235,0.25)');
    line(u * 0.19, 'rgb(4,10,18)');
    if (Math.random() < 0.3) this.spray(x, y + Math.random() - 0.5, 1, [170, 214, 230], { up: 1.6, out: 0.4, size: 0.05 });
  }

  /** An iron tie, let into the stone across a joint. */
  private drawCramp(x: number, y: number): void {
    const { g } = this;
    const u = this.v.s;
    g.strokeStyle = this.lit([92, 62, 50], x, y);
    g.lineCap = 'butt';
    g.lineWidth = u * 0.13;
    g.beginPath();
    g.moveTo(this.sx(x - 0.36), this.sy(y - 0.18));
    g.lineTo(this.sx(x - 0.36), this.sy(y + 0.18));
    g.moveTo(this.sx(x - 0.36), this.sy(y));
    g.lineTo(this.sx(x + 0.36), this.sy(y));
    g.moveTo(this.sx(x + 0.36), this.sy(y - 0.18));
    g.lineTo(this.sx(x + 0.36), this.sy(y + 0.18));
    g.stroke();
  }

  /** A hole in the ice with a net let down through it, once Ebbe's nets fish again. */
  private drawNetHole(x: number, y: number): void {
    const { g } = this;
    const u = this.v.s;
    this.blob(this.sx(x), this.sy(y), u * 0.42, u * 0.27, 'rgba(8,20,32,0.92)');
    g.strokeStyle = this.lit([150, 112, 70], x, y);
    g.lineWidth = u * 0.07;
    g.beginPath();
    g.moveTo(this.sx(x - 0.55), this.sy(y) - u * 0.04);
    g.lineTo(this.sx(x + 0.55), this.sy(y) - u * 0.1);
    g.stroke();
    g.strokeStyle = this.lit([190, 196, 186], x, y, 0.8);
    g.lineWidth = Math.max(0.8, u * 0.025);
    g.beginPath();
    for (let i = -2; i <= 2; i++) {
      g.moveTo(this.sx(x + i * 0.12), this.sy(y) - u * 0.07);
      g.lineTo(this.sx(x + i * 0.08), this.sy(y) + u * 0.18);
    }
    g.stroke();
  }

  /** What is left of the torches after Maren's Winter. */
  private drawTorch(x: number, y: number): void {
    const { g } = this;
    const u = this.v.s;
    g.strokeStyle = this.lit([92, 66, 46], x, y);
    g.lineWidth = u * 0.07;
    g.beginPath();
    g.moveTo(this.sx(x), this.sy(y));
    g.lineTo(this.sx(x) + u * 0.05, this.sy(y) - u * 0.95);
    g.stroke();
    g.fillStyle = this.lit([30, 28, 30], x, y);
    g.beginPath();
    g.arc(this.sx(x) + u * 0.05, this.sy(y) - u * 1.0, u * 0.09, 0, TAU);
    g.fill();
  }

  /** Several people's steps along the ways they usually go, none of them quite in a line. */
  private drawWays(): void {
    const u = this.v.s;
    this.place.ways.forEach(({ points }, w) => {
      let n = 0;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1]!;
        const b = points[i]!;
        const steps = Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 4.5);
        for (let s = 0; s < steps; s++, n++) {
          const k = s / steps;
          const x = this.sx(a.x + (b.x - a.x) * k + Math.sin(n * 12.9 + w * 7) * 0.34 + (n % 2 ? 0.12 : -0.12));
          const y = this.sy(a.y + (b.y - a.y) * k + Math.sin(n * 7.3 + w * 3) * 0.28);
          if (x > -9 && x < this.w + 9 && y > -9 && y < this.h + 9) this.blob(x, y, u * 0.08, u * 0.052, this.scene.spring ? 'rgba(84,62,38,0.5)' : 'rgba(34,46,76,0.32)');
        }
      }
    });
  }
}
