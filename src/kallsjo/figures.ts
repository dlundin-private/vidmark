import { TAU, type G, type RGB, type Standing } from '../look/brush';
import { Cast, type Villager } from '../look/cast';
import type { Body, Scene, View } from '../look/scene';
import type { MapObject } from '../systems/tiledMap';
import type { Person } from './life';
import { BEYOND, footOf, hides, type Place, PLANKS, wildHides } from './place';

// Kallsjö's things, from the map, and Signe and the others walking among them.

/** What shows on the outside of what Signe has kept and lost. */
export interface Kept {
  coat: boolean;
  /** She knows her sister. */
  swim: boolean;
}

const HOUSES: Record<string, { lamp: boolean; hue: RGB }> = {
  house: { lamp: true, hue: [128, 50, 40] },
  'house-small': { lamp: true, hue: [112, 78, 52] },
  hut: { lamp: true, hue: [96, 72, 56] },
  boathouse: { lamp: false, hue: [82, 78, 82] },
  shelter: { lamp: false, hue: [88, 72, 64] },
};

export class KallsjoFigures extends Cast {
  private stride = 0;
  /** How much she can be seen through what she is behind: 1 is not at all. */
  private readonly clear = new Map<number, number>();
  private readonly jetty: { x0: number; y0: number; x1: number; y1: number };

  constructor(private readonly place: Place) {
    super();
    const planks = place.map.ground.flatMap((f, i) => (f === PLANKS ? [[i % place.w, Math.floor(i / place.w)] as const] : []));
    const xs = planks.map((p) => p[0]);
    const ys = planks.map((p) => p[1]);
    this.jetty = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs) + 1, y1: Math.max(...ys) + 1.4 };
  }

  draw(g: G, scene: Scene, signe: Body & { face: number }, people: readonly Person[], kept: Kept, v: View, w: number, h: number, dt: number, t: number, wind: number): void {
    this.begin(g, scene, v, w, h, t);
    this.stride += Math.hypot(signe.vx, signe.vy) * dt * 2.7;
    this.drawPeaks();
    this.drawWays();
    const j = this.jetty;
    this.drawJetty(j.x0, j.y0, j.x1, j.y1);
    const list: Standing[] = [{ y: signe.y, f: () => this.signe(signe, this.stride, { coat: kept.coat, water: false, cold: false }) }];
    const left = v.camX - w / 2 / v.s - 4;
    const right = v.camX + w / 2 / v.s + 4;
    const top = v.camY - h / 2 / (v.s * v.ys) - 2;
    const bottom = v.camY + h / 2 / (v.s * v.ys) + 5;
    for (const p of people) {
      if (p.x < left || p.x > right || p.y < top || p.y > bottom) continue;
      list.push({ y: p.y, f: () => (p.id === 'lilja' ? this.lilja(p, p.stride, { known: kept.swim, hollow: p.hollow, water: false, cold: false }) : this.villager(p.id as Villager, p, p.stride, p.hollow)) });
    }
    for (const o of this.place.things) {
      const foot = footOf(o);
      if (foot.x < left || foot.x > right || foot.y < top || foot.y > bottom) continue;
      const a = this.glass(o.id, hides(o, signe.x, signe.y), dt);
      list.push({
        y: foot.y,
        f: () => {
          g.globalAlpha = a;
          this.drawThing(o, foot.x, foot.y);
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
          this.drawSpruce(tree.x, tree.y, tree.size, tree.mist);
          g.globalAlpha = 1;
        },
      });
    });
    this.stand(list);
    this.drawBits(dt);
    this.drawSnow(dt, wind);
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

  private drawThing(o: MapObject, x: number, y: number): void {
    const house = HOUSES[o.type];
    if (house) return this.drawHouse(x, y, o.footprint.w / 2, house.lamp, house.hue);
    switch (o.type) {
      case 'tree-birch': return this.drawBirch(x, y, o.id);
      case 'tree-spruce': return this.drawSpruce(x, y, 1.3 + (o.id % 5) * 0.08);
      case 'ruin': return this.drawRuin(x, y, o.footprint.w / 2, o.id);
      case 'statue': return this.drawStatue(x, y);
      case 'cairn': return this.drawCairn(x, y);
      case 'net-rack': return this.drawRack(x, y, !o.broken);
      case 'boat': return this.drawBoat(x, y, o.broken);
      case 'sled': case 'tithe-sled': return this.drawSled(x, y);
      case 'crate': return this.drawCrate(x, y, false, 0);
      case 'reeds': return this.drawReeds(x, y, o.id);
      case 'ice-marker': return this.drawMarker(x, y);
      case 'firepit': return this.drawFire(x, y, 1.1);
      case 'net-ice': return this.drawNetHole(x, y);
      case 'torch-burnt': return this.drawTorch(x, y);
    }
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
          if (x > -9 && x < this.w + 9 && y > -9 && y < this.h + 9) this.blob(x, y, u * 0.08, u * 0.052, 'rgba(34,46,76,0.32)');
        }
      }
    });
  }
}
