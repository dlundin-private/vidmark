import type { G, RGB, Standing } from '../look/brush';
import { Props } from '../look/props';
import type { Body, Scene, View } from '../look/scene';
import type { MapObject } from '../systems/tiledMap';
import { BEYOND, footOf, hides, type Place, PLANKS, wildHides } from './place';

// Kallsjö's things, from the map, and Signe walking among them.

const HOUSES: Record<string, { lamp: boolean; hue: RGB }> = {
  house: { lamp: true, hue: [128, 50, 40] },
  'house-small': { lamp: true, hue: [112, 78, 52] },
  hut: { lamp: true, hue: [96, 72, 56] },
  boathouse: { lamp: false, hue: [82, 78, 82] },
  shelter: { lamp: false, hue: [88, 72, 64] },
};

export class KallsjoFigures extends Props {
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

  draw(g: G, scene: Scene, signe: Body & { face: number }, v: View, w: number, h: number, dt: number, t: number, wind: number): void {
    this.begin(g, scene, v, w, h, t);
    this.stride += Math.hypot(signe.vx, signe.vy) * dt * 2.7;
    this.drawPeaks();
    this.drawWays();
    const j = this.jetty;
    this.drawJetty(j.x0, j.y0, j.x1, j.y1);
    const list: Standing[] = [{ y: signe.y, f: () => this.person(signe, this.stride, { size: 1, coat: [212, 44, 34], hood: [176, 32, 28], skin: [238, 200, 172], wide: 0.1, water: false, scarf: [240, 196, 120], shiver: 0 }) }];
    const left = v.camX - w / 2 / v.s - 4;
    const right = v.camX + w / 2 / v.s + 4;
    const top = v.camY - h / 2 / (v.s * v.ys) - 2;
    const bottom = v.camY + h / 2 / (v.s * v.ys) + 5;
    for (const o of this.place.things) {
      const foot = footOf(o);
      if (o.npc || foot.x < left || foot.x > right || foot.y < top || foot.y > bottom) continue;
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
      case 'net-rack': return this.drawRack(x, y);
      case 'boat': return this.drawBoat(x, y, o.broken);
      case 'sled': case 'tithe-sled': return this.drawSled(x, y);
      case 'crate': return this.drawCrate(x, y, false, 0);
      case 'reeds': return this.drawReeds(x, y, o.id);
      case 'ice-marker': return this.drawMarker(x, y);
      case 'firepit': return this.drawFire(x, y, 1.1);
    }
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
