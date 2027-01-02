import type { Scene, Sky, View } from './scene';

// The brush everything standing on the ground is painted with: ground to
// screen, the light at a place, and what flies through the air. What is
// painted is in figures.ts.

export type G = CanvasRenderingContext2D;
export type RGB = readonly [number, number, number];

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  life: number;
  size: number;
  c: RGB;
  glow: boolean;
}

export const TAU = Math.PI * 2;

/** Something to draw, and where its feet are. */
export interface Standing {
  y: number;
  f: () => void;
}

export class Brush {
  protected bits: Bit[] = [];
  protected rings: { x: number; y: number; t: number; c: RGB; r: number }[] = [];
  private flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), d: 0.4 + Math.random() * 0.9 }));
  protected v!: View;
  protected g!: G;
  protected scene!: Scene;
  protected w = 0;
  protected h = 0;
  protected t = 0;
  /** 0..1: how much colour there is left. The same as the ground's. */
  colour = 1;
  sky: Sky = [1, 1, 1, 0];

  /** A clean sheet for one frame. */
  protected begin(g: G, scene: Scene, v: View, w: number, h: number, t: number): void {
    Object.assign(this, { g, scene, v, w, h, t });
    g.clearRect(0, 0, w, h);
  }

  /** Draws everything that stands on the ground, the furthest away first. */
  protected stand(list: Standing[]): void {
    list.sort((a, b) => a.y - b.y).forEach((d) => d.f());
  }

  /** Ground to screen. */
  protected sx(x: number): number {
    return this.w / 2 + (x - this.v.camX) * this.v.s;
  }

  protected sy(y: number): number {
    return this.h / 2 + (y - this.v.camY) * this.v.s * this.v.ys;
  }

  reset(): void {
    this.bits = [];
    this.rings = [];
  }

  protected spray(x: number, y: number, count: number, c: RGB, o: { up?: number; out?: number; life?: number; size?: number; glow?: boolean } = {}): void {
    for (let i = 0; i < count && this.bits.length < 420; i++) {
      const a = Math.random() * TAU;
      const sp = (o.out ?? 2.5) * (0.3 + Math.random());
      this.bits.push({ x, y, z: 0.1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (o.up ?? 3) * (0.4 + Math.random()), t: 0, life: (o.life ?? 0.7) * (0.6 + Math.random() * 0.8), size: (o.size ?? 0.07) * (0.6 + Math.random()), c, glow: o.glow ?? false });
    }
  }

  /** Snow lying on something, or what is there when it has gone. */
  protected snow(c: RGB, bare: RGB): RGB {
    return this.scene.spring ? bare : c;
  }

  /** A colour as the light at a place shows it. */
  protected lit(c: RGB, x: number, y: number, a = 1): string {
    const day = this.sky[3];
    let r = 0.62 + (this.sky[0] - 0.62) * day;
    let g = 0.74 + (this.sky[1] - 0.74) * day;
    let b = 0.92 + (this.sky[2] - 0.92) * day;
    for (const f of this.scene.fires) {
      const d = Math.hypot(x - f.x, y - f.y);
      const k = ((f.r * 0.42) / (0.7 + d * d * 0.42)) * (1 - 0.65 * day);
      r += k * 1.2;
      g += k * 0.62;
      b += k * 0.25;
    }
    const far = Math.hypot(x - this.scene.focus.x, y - this.scene.focus.y);
    const seen = day + (1 - day) * Math.max(0.3, 1 - Math.max(0, far - 5) * 0.09);
    let R = c[0] * r * seen;
    let G2 = c[1] * g * seen;
    let B = c[2] * b * seen;
    const grey = R * 0.32 + G2 * 0.5 + B * 0.18;
    const k = 0.25 + this.colour * 0.75;
    R = grey + (R - grey) * k;
    G2 = grey + (G2 - grey) * k;
    B = grey + (B - grey) * k;
    return `rgba(${Math.min(255, R) | 0},${Math.min(255, G2) | 0},${Math.min(255, B) | 0},${a})`;
  }

  protected blob(x: number, y: number, rx: number, ry: number, style: string): void {
    this.g.fillStyle = style;
    this.g.beginPath();
    this.g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
    this.g.fill();
  }

  protected ringAt(x: number, y: number, r: number, style: string): void {
    const { g, v } = this;
    g.strokeStyle = style;
    g.lineWidth = Math.max(2, v.s * 0.055);
    g.beginPath();
    g.ellipse(this.sx(x), this.sy(y), r * v.s, r * v.s * v.ys, 0, 0, TAU);
    g.stroke();
  }

  protected drawRings(dt: number): void {
    const { g, v } = this;
    const u = v.s;
    for (const r of this.rings) {
      r.t += dt * 1.7;
      const k = 1 - (1 - Math.min(1, r.t)) ** 3;
      g.strokeStyle = `rgba(${r.c[0]},${r.c[1]},${r.c[2]},${(1 - Math.min(1, r.t)) * 0.9})`;
      g.lineWidth = u * 0.09 * (1.4 - Math.min(1, r.t));
      g.beginPath();
      g.ellipse(this.sx(r.x), this.sy(r.y), r.r * u * k, r.r * u * v.ys * k, 0, 0, TAU);
      g.stroke();
    }
    this.rings = this.rings.filter((r) => r.t < 1);
  }

  protected drawBits(dt: number): void {
    for (const b of this.bits) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (!b.glow) b.vz -= (b.size > 0.12 ? 0 : 11) * dt;
      else {
        b.vx *= 1 - 1.5 * dt;
        b.vy *= 1 - 1.5 * dt;
        b.vz *= 1 - 0.9 * dt;
      }
      if (b.z < 0) {
        b.z = 0;
        b.vx *= 0.8;
        b.vy *= 0.8;
      }
      const a = Math.max(0, 1 - b.t / b.life);
      const breath = !b.glow && b.size > 0.12;
      const r = Math.max(0.8, b.size * this.v.s * (breath ? 0.8 + b.t : 1));
      this.blob(this.sx(b.x), this.sy(b.y) - b.z * this.v.s, r, r, b.glow ? `rgba(${b.c[0]},${b.c[1]},${b.c[2]},${a})` : this.lit(b.c, b.x, b.y, breath ? a * 0.16 : a));
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
  }

  protected drawSnow(dt: number, storm: number): void {
    const { g, w, h } = this;
    g.fillStyle = `rgba(225,236,248,${0.5 + storm * 0.3})`;
    const count = Math.round(this.flakes.length * (0.35 + storm * 0.65));
    for (let i = 0; i < count; i++) {
      const f = this.flakes[i]!;
      f.y += (0.05 + 0.10 * storm) * f.d * dt;
      f.x -= (0.03 + 0.42 * storm) * f.d * dt;
      const x = (((f.x - (this.v.camX * this.v.s * f.d * 0.55) / w) % 1) + 1) % 1;
      const y = (((f.y - (this.v.camY * this.v.s * f.d * 0.42) / h) % 1) + 1) % 1;
      const r = 0.7 + f.d * 1.3;
      if (storm > 0.4) g.fillRect(x * w, y * h, r * 4 * storm, r * 0.8);
      else g.fillRect(x * w, y * h, r, r);
    }
  }
}
