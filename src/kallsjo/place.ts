import graslatten from '../../assets/maps/graslatten-near.json';
import jarnfors from '../../assets/maps/jarnfors-near.json';
import kronvall from '../../assets/maps/kronvall-near.json';
import near from '../../assets/maps/kallsjo-near.json';
import spring from '../../assets/maps/kallsjo-spring.json';
import runhem from '../../assets/maps/runhem-near.json';
import { ICE, LAND, OPEN, ROCK, SOLID, THIN, type Body, type Point } from '../look/scene';
import { type TiledMap, type MapObject, parseTiledMap, type TiledJson } from '../systems/tiledMap';
import { showing, type WorldModel } from '../systems/world';

// A district (Kallsjö, Järnfors, Runhem, Gråslätten, Kronvall): the Tiled map as ground to draw and to walk on.
// No DOM and no pictures in here, so it can be tested.

/** Ground frames (tileset order, as in assets/maps/tiles.png). */
const ICE_FRAMES = new Set([4, 5, 10, 11]); // ice, the ice road, and the ice under the jetty
const WATER = 6;
const ROCK_FRAME = 12;
const THIN_FRAME = 13;
export const PLANKS = 11;
/** Järnfors: paved streets, the dam's crest, the river that never freezes, and the dam's face. */
const STONE = 14;
const DAM = 15;
const RIVER = 16;
const FACE = 17;

/** How far round her feet Signe takes up room, in squares. */
const SIGNE_R = 0.3;
const PERSON_R = 0.24;
/** How cracked the ice across the lake looks. */
const THIN_STRESS = 0.32;
/** Squares a second, as in One Night. */
export const WALK = 4.3;

/** Round things one walks around. Everything else with a footprint is a block; the rest can be walked over. */
const ROUND: Record<string, number> = {
  'tree-birch': 0.16, 'tree-spruce': 0.24, statue: 0.42, crate: 0.4, cairn: 0.5, firepit: 0.42, 'sluice-cart': 0.42, 'windlass-cart': 0.42, 'tally-chest': 0.4, lantern: 0.14, 'letter-box': 0.14,
  'road-pole': 0.1, 'hall-bell': 0.5, well: 0.6, grave: 0.24, gatepost: 0.2, 'mark-stone': 0.5, goat: 0.36, boulder: 0.36,
  ranked: 0.2, 'rank-child': 0.18,
  'street-lamp': 0.14, 'gate-pier': 0.5, 'soup-kettle': 0.55, 'ledger-stack': 0.4, 'snow-child': 0.28, brooms: 0.4,
};
const FLAT = new Set(['ice-marker', 'reeds', 'net-ice', 'torch-burnt', 'npc', 'dam-crack', 'cramp', 'heather', 'burnt-coat', 'steps', 'rope']);

/**
 * How tall things are drawn, in squares: used to see through what she stands
 * behind, and to test that nothing worth finding is hidden.
 */
export const TALL: Record<string, number> = {
  house: 3.05, 'house-small': 3.05, hut: 3.05, boathouse: 3.05, shelter: 3.05,
  'tree-birch': 2.7, 'tree-spruce': 2.4, ruin: 1.2, statue: 2.2, cairn: 1.1, 'net-rack': 1.3,
  'hollow-house': 3.05, hall: 3.05, stonehouse: 3.05, 'stonehouse-big': 3.05, inn: 3.05, forge: 3.05, 'tithe-house': 3.05,
  longhall: 3.9, 'turf-house': 2.4, 'goat-shed': 1.4, 'mark-stone': 2.8, well: 2, 'hall-bell': 1.9,
  'town-house': 4.55, 'bake-house': 4.55, 'ledger-house': 4.55, 'guest-house': 4.55, 'children-house': 4.55, 'winter-hall': 5.5, 'hill-wall': 1.03, 'gate-pier': 2.8,
};
/** Tilt of the ground (src/look/camera.ts): a thing this tall hides ground this far behind it. */
export const BEHIND = 1 / 0.76;

/** The hermit's way is one row of thick ice; a step beside it holds too. */
export function onRoute(map: TiledMap, x: number): boolean {
  return Math.abs(x - (map.numbers.safeRouteX! + 0.5)) < 1.2;
}

export interface Wild {
  x: number;
  y: number;
  size: number;
  /** 0 at the edge of the forest, up to 1 deep inside it. */
  mist: number;
  /** Not a spruce but heaped snow, where a moor ends. */
  drift?: boolean;
}

/** How far the forest goes on past the edge of the map, as far as anyone can see from inside it. */
export const BEYOND = 16;
/** North of this row the mountains begin. */
const FOREST_ENDS = -3;
/** A spruce of size 1, in squares, as src/look/figures.ts draws it. */
const SPRUCE = { tall: 1.78, wide: 0.62 };
const DRIFT = { tall: 0.8, wide: 0.9 };

/** Whether a spruce, or a drift, covers someone standing at a point. */
export function wildHides(t: Wild, x: number, y: number): boolean {
  const { tall, wide } = t.drift ? DRIFT : SPRUCE;
  return Math.abs(x - t.x) < t.size * wide + 0.2 && y < t.y && y > t.y - t.size * tall * BEHIND;
}

export interface Way {
  name: string;
  points: Point[];
}

/** Where a thing touches the ground nearest the viewer. */
export function footOf(o: MapObject): Point {
  const { x, y, w, h } = o.footprint;
  return ROUND[o.type] !== undefined || FLAT.has(o.type) ? { x: x + 0.5, y: y + 0.5 } : { x: x + w / 2, y: y + h };
}

/** Whether a thing, as drawn, covers someone standing at a point. */
export function hides(o: MapObject, x: number, y: number): boolean {
  const tall = TALL[o.type];
  if (!tall) return false;
  const foot = footOf(o);
  const wide = ROUND[o.type] !== undefined ? 0.7 : (o.footprint.w / 2) * 1.14;
  return Math.abs(x - foot.x) < wide && y < foot.y && y > foot.y - tall * BEHIND;
}

export class Place {
  readonly map: TiledMap;
  readonly w: number;
  readonly h: number;
  readonly ground: Uint8Array;
  readonly ice: Uint8Array;
  readonly stress: Float32Array;
  readonly glow: Float32Array;
  readonly ways: Way[];
  /** The ground as it is drawn: under the forest that rings the valley lies snow. */
  readonly shown: Uint8Array;
  /** The ground before any water came over it. */
  private readonly dry: Uint8Array;
  /** Where it is laid with stone (255) or not. */
  readonly paved: Uint8Array;
  /** The forest nobody gets through, from the edge of the valley and on; or a moor's drifts. The furthest away first. */
  readonly forest: Wild[];
  /** What is there now, where it is now, but not the people. */
  things: readonly MapObject[] = [];
  /** Where people stand, for Signe to walk round. */
  people: readonly Point[] = [];
  /** How far a thing that is still sliding has left to go, by its id. */
  readonly drift = new Map<number, Point>();
  /** Squares where something she did to the ice or the planks can be seen: laid to break, or made to hold. */
  marks: readonly { x: number; y: number; kind: 'armed' | 'held' }[] = [];
  /** Light left in the ground by magic just now, on top of what stays. */
  private readonly flash: Float32Array;
  private readonly lit: Float32Array;
  private round: { x: number; y: number; r: number }[] = [];
  private blocks: { x: number; y: number; w: number; h: number }[] = [];

  constructor(json: TiledJson = near as unknown as TiledJson) {
    this.map = parseTiledMap(json);
    this.w = this.map.width;
    this.h = this.map.height;
    const size = this.w * this.h;
    this.ground = new Uint8Array(size);
    this.ice = new Uint8Array(size).fill(SOLID);
    this.stress = new Float32Array(size);
    this.glow = new Float32Array(size);
    this.flash = new Float32Array(size);
    this.lit = new Float32Array(size);
    this.map.ground.forEach((frame, i) => {
      const lake = frame === WATER || frame === RIVER || frame === THIN_FRAME || ICE_FRAMES.has(frame);
      this.ground[i] = lake ? ICE : frame === ROCK_FRAME || frame === FACE ? ROCK : LAND;
      if (frame === WATER || frame === RIVER) this.ice[i] = OPEN;
      if (frame === THIN_FRAME) {
        this.ice[i] = THIN;
        this.stress[i] = THIN_STRESS;
      }
    });
    this.dry = this.ground.slice();
    this.paved = Uint8Array.from(this.map.ground, (f) => (f === STONE || f === DAM || f === FACE ? 255 : 0));
    // A gorge has walls of rock; a valley has forest.
    const gorge = this.map.numbers.crestY0 !== undefined;
    this.shown = this.ground.map((k, i) => (k === ROCK && !(gorge && this.map.ground[i] === ROCK_FRAME) ? LAND : k));
    this.put(this.map.objects.filter((o) => showing(o.show, {})));
    const paths = json.layers.find((l) => l.name === 'paths');
    const lines = paths && 'objects' in paths ? paths.objects : [];
    this.ways = lines.map((o) => ({ name: o.name, points: (o.polyline ?? []).map((p) => ({ x: (o.x + p.x) / json.tileheight, y: (o.y + p.y) / json.tileheight })) }));
    // The passes go on out of the valley.
    for (const { points } of this.ways) {
      const end = points.at(-1)!;
      if (end.y <= 0) points.push({ x: end.x + 0.4, y: -5 });
      if (end.y >= this.h) points.push({ x: end.x - 0.5, y: this.h + BEYOND });
    }
    this.forest = gorge ? [] : this.plant(this.map.numbers.moor !== undefined);
  }

  /** The squares of a rectangle the map names by its corners, but for rock: what goes under when the water comes. */
  region(name: string): Point[] {
    const n = this.map.numbers;
    const [x0, y0, x1, y1] = [n[`${name}X0`], n[`${name}Y0`], n[`${name}X1`], n[`${name}Y1`]];
    const out: Point[] = [];
    if (x0 === undefined || y0 === undefined || x1 === undefined || y1 === undefined) return out;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.dry[y * this.w + x] !== ROCK) out.push({ x, y });
    return out;
  }

  private put(things: readonly MapObject[]): void {
    this.things = things.filter((o) => !o.npc);
    this.round = [];
    this.blocks = [];
    for (const o of this.things) {
      if (o.type === 'ranked' && o.broken) continue; // fallen: one steps over
      const r = ROUND[o.type];
      if (r !== undefined) this.round.push({ ...footOf(o), r });
      else if (!FLAT.has(o.type)) this.blocks.push(o.footprint);
    }
  }

  /** Makes the place what the game's state says it is: things moved, mended or come with a quest's ending, and the ice. */
  sync(world: WorldModel, knowsRoute: boolean): void {
    this.put(this.map.objects.filter((o) => world.isShown(o)).map((o) => ({ ...o, footprint: world.footprintOf(o), broken: world.isBroken(o), changed: world.isChanged(o) })));
    const marks: { x: number; y: number; kind: 'armed' | 'held' }[] = [];
    this.map.ground.forEach((frame, i) => {
      const x = i % this.w;
      const y = Math.floor(i / this.w);
      if (this.dry[i] !== ICE) {
        // Streets with the river in them.
        const under = world.isBrokenIce(x, y);
        this.shown[i] = under ? ICE : this.dry[i] === ROCK && this.map.ground[i] === FACE ? LAND : this.shown[i] === ICE ? this.dry[i]! : this.shown[i]!;
        if (this.dry[i] === LAND) this.ground[i] = under ? ICE : LAND;
        this.ice[i] = under ? OPEN : SOLID;
        return;
      }
      const thin = world.isThinIce(x, y);
      this.ice[i] = frame === WATER || frame === RIVER || world.isBrokenIce(x, y) ? OPEN : thin && world.isDangerousIce(x, y, false) ? THIN : SOLID;
      this.stress[i] = this.ice[i] === THIN ? THIN_STRESS : 0;
      // The way the hermit remembered: she can see it.
      const effect = world.tileEffect(x, y);
      this.lit[i] = thin && knowsRoute && onRoute(this.map, x + 0.5) ? 0.3 : effect?.kind === 'strengthened' ? 0.22 : 0;
      this.glow[i] = Math.max(this.lit[i]!, this.flash[i]!);
      if (effect) marks.push({ x, y, kind: effect.kind === 'strengthened' ? 'held' : 'armed' });
    });
    this.marks = marks;
  }

  /** The ground lights up where magic touches it. */
  flare(squares: readonly Point[]): void {
    for (const { x, y } of squares) this.flash[this.at(x, y)] = 1;
  }

  /** That light dies down again. */
  settle(dt: number): void {
    for (let i = 0; i < this.flash.length; i++) {
      if (this.flash[i] === 0) continue;
      this.flash[i] = Math.max(0, this.flash[i]! - dt * 0.8);
      this.glow[i] = Math.max(this.lit[i]!, this.flash[i]!);
    }
  }

  /** The squares of a kind of ground whose middles are within r of a point. */
  squares(x: number, y: number, r: number): Point[] {
    const out: Point[] = [];
    for (let cy = Math.max(0, Math.floor(y - r)); cy <= Math.min(this.h - 1, Math.floor(y + r)); cy++) {
      for (let cx = Math.max(0, Math.floor(x - r)); cx <= Math.min(this.w - 1, Math.floor(x + r)); cx++) {
        if (Math.hypot(cx + 0.5 - x, cy + 0.5 - y) <= r) out.push({ x: cx, y: cy });
      }
    }
    // However small the patch, the square aimed at is in it.
    const at = { x: Math.floor(x), y: Math.floor(y) };
    return out.some((s) => s.x === at.x && s.y === at.y) || at.x < 0 || at.y < 0 || at.x >= this.w || at.y >= this.h ? out : [...out, at];
  }

  /** Something nobody gets through: rock, a wall, the edge of the map. */
  solid(x: number, y: number, r: number): boolean {
    if (x < r || y < r || x > this.w - r || y > this.h - r) return true;
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) if (this.ground[this.at(x + dx, y + dy)] === ROCK) return true;
    return this.blocks.some((b) => Math.hypot(x - Math.max(b.x, Math.min(b.x + b.w, x)), y - Math.max(b.y, Math.min(b.y + b.h, y))) < r);
  }

  /** A tree, stone or crate within r of a point. */
  bump(x: number, y: number, r: number): boolean {
    return this.round.some((c) => Math.hypot(x - c.x, y - c.y) < r + c.r);
  }

  /** Ice that cracks under weight. */
  isThin(x: number, y: number): boolean {
    const i = this.at(x, y);
    return this.ground[i] === ICE && this.ice[i] === THIN;
  }

  /** Whether a thing would have room at a spot: on the ground, off the water, and clear of everything else. */
  roomFor(o: MapObject, to: Point): boolean {
    const { w, h } = o.footprint;
    for (let y = to.y; y < to.y + h; y++) for (let x = to.x; x < to.x + w; x++) {
      if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return false;
      const i = y * this.w + x;
      if (this.ground[i] === ROCK || (this.ground[i] === ICE && this.ice[i] !== SOLID)) return false;
    }
    return this.map.objects.every((q) => q.id === o.id || q.footprint.x >= to.x + w || to.x >= q.footprint.x + q.footprint.w || q.footprint.y >= to.y + h || to.y >= q.footprint.y + q.footprint.h);
  }

  private plant(moor: boolean): Wild[] {
    const wall = (x: number, y: number) => this.ground[this.at(x, y)] === ROCK;
    const random = (x: number, y: number, k: number) => {
      let h = Math.imul(x + 64, 374761393) + Math.imul(y + 64, 668265263) + Math.imul(k, 982451653);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    // Nothing worth finding, and no road out, may be lost behind it.
    const keep = [...this.map.places.map((p) => ({ x: p.tile.x + 0.5, y: p.tile.y + 0.5 })), ...this.map.objects.filter((o) => !o.type.startsWith('tree')).map(footOf)];
    for (const { points } of this.ways) {
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1]!, points[i]!];
        const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
        for (let s = 0; s <= n; s++) keep.push({ x: a.x + ((b.x - a.x) * s) / n, y: a.y + ((b.y - a.y) * s) / n });
      }
    }
    const trees: Wild[] = [];
    for (let y = moor ? -BEYOND : FOREST_ENDS; y < this.h + BEYOND; y++) {
      for (let x = -BEYOND; x < this.w + BEYOND; x++) {
        if (!wall(x + 0.5, y + 0.5)) continue;
        let deep = 0;
        while (deep < 9 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => wall(x + 0.5 + dx! * (deep + 1), y + 0.5 + dy! * (deep + 1)))) deep++;
        // Tight at the edge, so that it reads as a wall; further in there is less to see.
        if (deep > 0 && (x + y) % 2) continue;
        if (moor) {
          if (deep < 6 && (deep === 0 || y % 2 === 0)) trees.push({ x: x + 0.5 + (random(x, y, 1) - 0.5) * 0.8, y: y + 0.7 + (random(x, y, 2) - 0.5) * 0.6, size: 0.8 + Math.min(3, deep) * 0.16 + random(x, y, 3) * 0.5, mist: Math.min(0.9, deep * 0.2), drift: true });
          continue;
        }
        const t: Wild = { x: x + 0.5 + (random(x, y, 1) - 0.5) * 0.9, y: y + 0.6 + (random(x, y, 2) - 0.5) * 0.8, size: 1.15 + Math.min(4, deep) * 0.14 + random(x, y, 3) * 0.75, mist: Math.min(0.92, Math.max(0, deep - 0.5) * 0.115 + random(x, y, 4) * 0.08) };
        while (t.size > 0.45 && keep.some((p) => wildHides(t, p.x, p.y))) t.size -= 0.1;
        trees.push(t);
      }
    }
    return trees.sort((a, b) => a.y - b.y);
  }

  private at(x: number, y: number): number {
    const cx = Math.max(0, Math.min(this.w - 1, Math.floor(x)));
    const cy = Math.max(0, Math.min(this.h - 1, Math.floor(y)));
    return cy * this.w + cx;
  }

  /** Water, with the same soft edge as in the picture (src/look/ground.ts). */
  isWater(x: number, y: number): boolean {
    const fx = x - 0.5 - Math.floor(x - 0.5);
    const fy = y - 0.5 - Math.floor(y - 0.5);
    let wet = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
      const i = this.at(x - 0.5 + dx, y - 0.5 + dy);
      if (this.ground[i] === ICE && this.ice[i] === OPEN) wet += (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy);
    }
    return wet > 0.4;
  }

  /** Ground that doesn't slide away under one's feet: land, and planks. */
  onLand(x: number, y: number): boolean {
    const i = this.at(x, y);
    return this.ground[i] === LAND || this.map.ground[i] === PLANKS;
  }

  /** Land, or a street, that has gone under. */
  flooded(x: number, y: number): boolean {
    const i = this.at(x, y);
    return this.dry[i] === LAND && this.ground[i] === ICE;
  }

  /** Whether there is no room for her here because of the ground, a wall or the edge of the map. */
  private walled(x: number, y: number): boolean {
    const r = SIGNE_R;
    if (x < r || y < r || x > this.w - r || y > this.h - r) return true;
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) if (this.ground[this.at(x + dx, y + dy)] === ROCK) return true;
    if (this.isWater(x, y)) return true;
    return this.blocks.some((b) => Math.hypot(x - Math.max(b.x, Math.min(b.x + b.w, x)), y - Math.max(b.y, Math.min(b.y + b.h, y))) < r);
  }

  isFree(x: number, y: number): boolean {
    return !this.walled(x, y) && !this.round.some((c) => Math.hypot(x - c.x, y - c.y) < SIGNE_R + c.r);
  }

  /** Moves someone for a moment: she slides along walls, and round trees and stones. */
  move(b: Body, mx: number, my: number, dt: number): void {
    const n = Math.hypot(mx, my) || 1;
    const speed = Math.min(1, n) * WALK;
    // She slides a little on the ice: stopping takes a moment.
    const k = 1 - Math.exp(-(this.onLand(b.x, b.y) ? 14 : 6.5) * dt);
    b.vx += ((mx / n) * speed - b.vx) * k;
    b.vy += ((my / n) * speed - b.vy) * k;
    const x = b.x + b.vx * dt;
    if (!this.walled(x, b.y)) b.x = x;
    else b.vx = 0;
    const y = b.y + b.vy * dt;
    if (!this.walled(b.x, y)) b.y = y;
    else b.vy = 0;
    for (const c of [...this.round, ...this.people.map((p) => ({ x: p.x, y: p.y, r: PERSON_R }))]) {
      const d = Math.hypot(b.x - c.x, b.y - c.y);
      const min = SIGNE_R + c.r;
      if (d >= min || d < 0.001) continue;
      const ox = c.x + ((b.x - c.x) / d) * min;
      const oy = c.y + ((b.y - c.y) / d) * min;
      if (!this.walled(ox, oy)) {
        b.x = ox;
        b.y = oy;
      }
    }
  }
}

export type Places = Record<string, Place>;

/** Every district there is, by its map's name. */
export function makePlaces(): Places {
  return { kallsjo: new Place(), jarnfors: new Place(jarnfors as unknown as TiledJson), runhem: new Place(runhem as unknown as TiledJson), graslatten: new Place(graslatten as unknown as TiledJson), kronvall: new Place(kronvall as unknown as TiledJson), spring: new Place(spring as unknown as TiledJson) };
}
