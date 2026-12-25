import near from '../../assets/maps/kallsjo-near.json';
import { ICE, LAND, OPEN, ROCK, SOLID, THIN, type Body, type Point } from '../look/scene';
import { type IsoMap, type MapObject, parseTiledMap, type TiledJson } from '../systems/tiledMap';

// Kallsjö for the new look: the Tiled map as ground to draw and to walk on.
// No DOM and no pictures in here, so it can be tested.

/** Ground frames (tileset order in scripts/generate-placeholders.mjs). */
const ICE_FRAMES = new Set([4, 5, 10, 11]); // ice, the ice road, and the ice under the jetty
const WATER = 6;
const ROCK_FRAME = 12;
const THIN_FRAME = 13;
export const PLANKS = 11;

/** How far round her feet Signe takes up room, in squares. */
const SIGNE_R = 0.3;
/** Squares a second, as in One Night. */
export const WALK = 4.3;

/** Round things one walks around. Everything else with a footprint is a block; the rest can be walked over. */
const ROUND: Record<string, number> = { 'tree-birch': 0.16, 'tree-spruce': 0.24, statue: 0.42, crate: 0.4, cairn: 0.5, firepit: 0.42 };
const FLAT = new Set(['ice-marker', 'reeds', 'net-ice', 'torch-burnt', 'npc']);

/**
 * How tall things are drawn, in squares: used to see through what she stands
 * behind, and to test that nothing worth finding is hidden.
 */
export const TALL: Record<string, number> = {
  house: 3.05, 'house-small': 3.05, hut: 3.05, boathouse: 3.05, shelter: 3.05,
  'tree-birch': 2.7, 'tree-spruce': 2.4, ruin: 1.2, statue: 2.2, cairn: 1.1, 'net-rack': 1.3,
};
/** Tilt of the ground (src/look/camera.ts): a thing this tall hides ground this far behind it. */
export const BEHIND = 1 / 0.76;

export interface Wild {
  x: number;
  y: number;
  size: number;
  /** 0 at the edge of the forest, up to 1 deep inside it. */
  mist: number;
}

/** How far the forest goes on past the edge of the map, as far as anyone can see from inside it. */
export const BEYOND = 16;
/** North of this row the mountains begin. */
const FOREST_ENDS = -3;
/** A spruce of size 1, in squares, as src/look/figures.ts draws it. */
const SPRUCE = { tall: 1.78, wide: 0.62 };

/** Whether a spruce covers someone standing at a point. */
export function wildHides(t: Wild, x: number, y: number): boolean {
  return Math.abs(x - t.x) < t.size * SPRUCE.wide + 0.2 && y < t.y && y > t.y - t.size * SPRUCE.tall * BEHIND;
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
  readonly map: IsoMap;
  readonly w: number;
  readonly h: number;
  readonly ground: Uint8Array;
  readonly ice: Uint8Array;
  readonly stress: Float32Array;
  readonly glow: Float32Array;
  readonly ways: Way[];
  /** The ground as it is drawn: under the forest that rings the valley lies snow. */
  readonly shown: Uint8Array;
  /** The forest nobody gets through, from the edge of the valley and on. The furthest away first. */
  readonly forest: Wild[];
  /** What is there now. Things that only come with a quest's ending wait for step 3. */
  readonly things: MapObject[];
  private readonly round: { x: number; y: number; r: number }[] = [];
  private readonly blocks: { x: number; y: number; w: number; h: number }[] = [];

  constructor(json: TiledJson = near as unknown as TiledJson) {
    this.map = parseTiledMap(json, 'orthogonal');
    this.w = this.map.width;
    this.h = this.map.height;
    const size = this.w * this.h;
    this.ground = new Uint8Array(size);
    this.ice = new Uint8Array(size).fill(SOLID);
    this.stress = new Float32Array(size);
    this.glow = new Float32Array(size);
    this.map.ground.forEach((frame, i) => {
      const lake = frame === WATER || frame === THIN_FRAME || ICE_FRAMES.has(frame);
      this.ground[i] = lake ? ICE : frame === ROCK_FRAME ? ROCK : LAND;
      if (frame === WATER) this.ice[i] = OPEN;
      if (frame === THIN_FRAME) {
        this.ice[i] = THIN;
        this.stress[i] = 0.32;
      }
    });
    this.shown = this.ground.map((k) => (k === ROCK ? LAND : k));
    this.things = this.map.objects.filter((o) => !o.show);
    for (const o of this.things) {
      const r = ROUND[o.type];
      if (r !== undefined) this.round.push({ ...footOf(o), r });
      else if (!FLAT.has(o.type)) this.blocks.push(o.footprint);
    }
    const paths = json.layers.find((l) => l.name === 'paths');
    const lines = paths && 'objects' in paths ? paths.objects : [];
    this.ways = lines.map((o) => ({ name: o.name, points: (o.polyline ?? []).map((p) => ({ x: (o.x + p.x) / json.tileheight, y: (o.y + p.y) / json.tileheight })) }));
    // The passes go on out of the valley.
    for (const { points } of this.ways) {
      const end = points.at(-1)!;
      if (end.y <= 0) points.push({ x: end.x + 0.4, y: -5 });
      if (end.y >= this.h) points.push({ x: end.x - 0.5, y: this.h + BEYOND });
    }
    this.forest = this.plant();
  }

  private plant(): Wild[] {
    const wall = (x: number, y: number) => this.ground[this.at(x, y)] === ROCK;
    const random = (x: number, y: number, k: number) => {
      let h = Math.imul(x + 64, 374761393) + Math.imul(y + 64, 668265263) + Math.imul(k, 982451653);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    // Nothing worth finding, and no road out, may be lost behind it.
    const keep = [...this.map.places.map((p) => ({ x: p.tile.x + 0.5, y: p.tile.y + 0.5 })), ...this.things.filter((o) => !o.type.startsWith('tree')).map(footOf)];
    for (const { points } of this.ways) {
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1]!, points[i]!];
        const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
        for (let s = 0; s <= n; s++) keep.push({ x: a.x + ((b.x - a.x) * s) / n, y: a.y + ((b.y - a.y) * s) / n });
      }
    }
    const trees: Wild[] = [];
    for (let y = FOREST_ENDS; y < this.h + BEYOND; y++) {
      for (let x = -BEYOND; x < this.w + BEYOND; x++) {
        if (!wall(x + 0.5, y + 0.5)) continue;
        let deep = 0;
        while (deep < 9 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => wall(x + 0.5 + dx! * (deep + 1), y + 0.5 + dy! * (deep + 1)))) deep++;
        // Tight at the edge, so that it reads as a wall; further in there is less to see.
        if (deep > 0 && (x + y) % 2) continue;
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

  onLand(x: number, y: number): boolean {
    return this.ground[this.at(x, y)] === LAND;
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
    for (const c of this.round) {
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
