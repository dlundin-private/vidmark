import { Brush, TAU, type RGB } from './brush';
import type { Body } from './scene';

// People, wolves, houses, trees and things, drawn as simple shapes with a
// strong outline of their own, lit by the same sky and fires as the ground.
// Who they are, and when they are drawn, is up to the game that uses them.

/** How someone is built and dressed. */
export interface Dress {
  size: number;
  coat: RGB;
  hood: RGB;
  skin: RGB;
  /** How wide the coat is at the hem, beyond the usual. */
  wide: number;
  /** Swimming: only head and shoulders show. */
  water: boolean;
  scarf?: RGB;
  shiver: number;
  /** Nobody left inside. */
  blank?: boolean;
}

export interface WolfLook extends Body {
  id: number;
  face: number;
  /** 'tell', 'lunge', 'eat', 'stunned', 'drown', 'frozen' and 'blank' look different; anything else is a wolf on its feet. */
  state: string;
  /** Seconds left in the state. */
  t: number;
}

const hyp = Math.hypot;

export class Figures extends Brush {
  protected person(b: Body & { face: number }, stride: number, o: Dress): void {
    const { g } = this;
    const u = this.v.s * o.size;
    const run = Math.min(1, hyp(b.vx, b.vy) / 4);
    const x = this.sx(b.x) + (Math.random() - 0.5) * o.shiver * u * 0.05;
    const y = this.sy(b.y);
    const c = (k: RGB, a = 1) => this.lit(k, b.x, b.y, a);
    if (o.water) {
      const bob = Math.sin(this.t * 5) * u * 0.03;
      g.strokeStyle = 'rgba(170,215,230,0.45)';
      g.lineWidth = u * 0.03;
      for (const k of [0.32, 0.5]) {
        g.beginPath();
        g.ellipse(x, y, u * (k + 0.05 * Math.sin(this.t * 4 + k * 9)), u * k * 0.5, 0, 0, TAU);
        g.stroke();
      }
      this.blob(x, y - u * 0.1 + bob, u * 0.2, u * 0.14, c(o.coat));
      this.blob(x, y - u * 0.27 + bob, u * 0.155, u * 0.165, c(o.hood));
      this.blob(x + Math.cos(b.face) * u * 0.06, y - u * 0.25 + bob, u * 0.09, u * 0.1, c(o.skin));
      return;
    }
    this.blob(x + u * 0.1, y + u * 0.02, u * 0.34, u * 0.13, 'rgba(2,8,16,0.42)');
    const lean = b.vx * u * 0.022;
    const hop = Math.abs(Math.sin(stride)) * run * u * 0.07;
    const base = y - hop;
    // Legs.
    g.lineCap = 'round';
    g.strokeStyle = c([38, 34, 38]);
    g.lineWidth = u * 0.12;
    for (const side of [-1, 1]) {
      const sw = Math.sin(stride + (side > 0 ? Math.PI : 0)) * run * u * 0.2;
      g.beginPath();
      g.moveTo(x + side * u * 0.08, base - u * 0.42);
      g.lineTo(x + side * u * 0.09 + Math.cos(b.face) * sw, base - u * 0.03 + Math.sin(b.face) * sw * 0.5);
      g.stroke();
    }
    // The scarf, streaming behind her.
    if (o.scarf) {
      g.strokeStyle = c(o.scarf);
      g.lineWidth = u * 0.085;
      g.beginPath();
      let px = x + lean;
      let py = base - u * 0.98;
      g.moveTo(px, py);
      for (let i = 1; i <= 4; i++) {
        px += -b.vx * u * 0.032 - u * 0.04;
        py += u * 0.07 * (1 - run * 0.8) - b.vy * u * 0.012 + Math.sin(this.t * 7 - i * 1.1) * u * 0.028 * (0.4 + run);
        g.lineTo(px, py);
      }
      g.stroke();
    }
    // The coat: narrow at the shoulders, wide at the hem, swinging.
    const hem = u * (0.27 + o.wide + run * 0.05);
    const swing = -b.vx * u * 0.026 + Math.sin(stride) * run * u * 0.04;
    const grad = g.createLinearGradient(x - hem, 0, x + hem, 0);
    const dark: RGB = [o.coat[0] * 0.52, o.coat[1] * 0.52, o.coat[2] * 0.58];
    grad.addColorStop(0, c(o.coat));
    grad.addColorStop(0.45, c(o.coat));
    grad.addColorStop(1, c(dark));
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x + lean - u * 0.15, base - u * 1.0);
    g.quadraticCurveTo(x - hem * 0.8 + swing * 0.3, base - u * 0.62, x - hem + swing, base - u * 0.2);
    g.quadraticCurveTo(x + swing, base - u * 0.1, x + hem + swing, base - u * 0.2);
    g.quadraticCurveTo(x + hem * 0.8 + swing * 0.3, base - u * 0.62, x + lean + u * 0.15, base - u * 1.0);
    g.closePath();
    g.fill();
    // Hood and face.
    const hx = x + lean * 1.5;
    const hy = base - u * 1.14;
    this.blob(hx, hy, u * 0.205, u * 0.22, c(o.hood));
    if (Math.sin(b.face) > -0.75) {
      const fx = hx + Math.cos(b.face) * u * 0.075;
      this.blob(fx, hy + u * 0.035, u * 0.12, u * 0.13, c(o.skin));
      if (!o.blank) {
        g.fillStyle = 'rgba(20,18,24,0.9)';
        for (const e of [-1, 1]) g.fillRect(fx + e * u * 0.05 - u * 0.014, hy + u * 0.02, u * 0.028, u * 0.045);
      }
    }
  }

  /** `mist` 0..1 fades it into the air, deep in a forest. */
  protected drawSpruce(wx: number, wy: number, size: number, mist = 0): void {
    const { g } = this;
    const u = this.v.s * size;
    const x = this.sx(wx);
    const y = this.sy(wy);
    if (x < -u * 2 || x > this.w + u * 2) return;
    this.blob(x, y, u * 0.5, u * 0.18, 'rgba(2,8,16,0.35)');
    const bare = this.scene.spring;
    const dark = this.lit(bare ? [34 + 76 * mist, 66 + 72 * mist, 44 + 84 * mist] : [34 + 100 * mist, 58 + 92 * mist, 56 + 126 * mist], wx, wy);
    const snow = this.lit(bare ? [62 + 60 * mist, 100 + 50 * mist, 54 + 84 * mist] : [190 - 30 * mist, 206 - 30 * mist, 222 - 18 * mist], wx, wy);
    for (let i = 0; i < 3; i++) {
      const by = y - u * (0.12 + i * 0.42);
      const r = u * (0.62 - i * 0.16);
      const top = by - u * 0.82;
      for (const [fill, k] of [[dark, 1], [snow, 0.42]] as const) {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(x, top);
        g.lineTo(x - r * (k === 1 ? 1 : 0.62), top + (by - top) * (k === 1 ? 1 : 0.62));
        g.lineTo(x + r * k * (k === 1 ? 1 : 0.2), top + (by - top) * (k === 1 ? 1 : 0.5));
        g.fill();
      }
    }
  }

  protected drawRack(wx: number, wy: number, whole = false): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    g.strokeStyle = this.lit([116, 84, 56], wx, wy);
    g.lineWidth = u * 0.09;
    g.beginPath();
    for (const k of [-1, 1]) {
      g.moveTo(x + k * u * 0.95, y);
      g.lineTo(x + k * u * 0.95, y - u * 1.25);
    }
    g.moveTo(x - u * 1.05, y - u * 1.18);
    g.lineTo(x + u * 1.05, y - u * 1.18);
    g.stroke();
    // A net, with a hole in it nobody knows how to close, until somebody does.
    g.strokeStyle = this.lit([170, 172, 160], wx, wy, 0.75);
    g.lineWidth = Math.max(0.8, u * 0.025);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = x - u * 0.85 + i * u * 0.24;
      const cut = !whole && (i === 3 || i === 4) ? 0.4 : 0.92;
      g.moveTo(a, y - u * 1.16);
      g.lineTo(a + u * 0.12, y - u * (1.16 - cut));
      g.moveTo(a + u * 0.12, y - u * 1.16);
      g.lineTo(a, y - u * (1.16 - cut));
    }
    g.stroke();
  }

  /** A sled, with its lamps. */
  protected drawSled(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 1.2, u * 0.25, 'rgba(2,8,16,0.4)');
    g.fillStyle = this.lit([66, 50, 44], wx, wy);
    g.fillRect(x - u, y - u * 0.55, u * 2, u * 0.4);
    g.fillStyle = this.lit([120, 34, 34], wx, wy);
    g.fillRect(x - u * 0.8, y - u * 0.95, u * 1.3, u * 0.42);
    g.strokeStyle = this.lit([52, 38, 32], wx, wy);
    g.lineWidth = u * 0.09;
    g.beginPath();
    g.moveTo(x - u * 1.1, y);
    g.lineTo(x + u * 1.05, y);
    g.quadraticCurveTo(x + u * 1.35, y - u * 0.05, x + u * 1.3, y - u * 0.4);
    g.stroke();
    this.blob(x + u * 0.8, y - u * 0.75, u * 0.1, u * 0.14, 'rgba(255,205,110,0.95)');
  }

  protected drawWolf(w: WolfLook): void {
    const { g } = this;
    const u = this.v.s * 1.08;
    const x = this.sx(w.x) + (w.state === 'tell' ? (Math.random() - 0.5) * u * 0.05 : 0);
    const y = this.sy(w.y);
    const c = (k: RGB, a = 1) => this.lit(k, w.x, w.y, a);
    const fx = Math.cos(w.face);
    // Foreshortened: a wolf seen from behind is a short shape, not a standing one.
    const fy = Math.sin(w.face) * 0.5;
    const blank = w.state === 'blank';
    const fur: RGB = blank ? [150, 152, 158] : [64, 68, 80];
    const back: RGB = blank ? [172, 174, 180] : [96, 100, 112];
    const sink = w.state === 'drown' ? 0.36 + (2.6 - w.t) * 0.12 : w.state === 'frozen' ? 0.34 : 0;
    const low = w.state === 'tell' ? 0.13 : w.state === 'stunned' ? 0.2 : 0;
    const body = y - u * (0.46 - low - sink);
    if (sink > 0) {
      this.blob(x, y, u * 0.62, u * 0.36, w.state === 'frozen' ? 'rgba(150,215,235,0.5)' : 'rgba(2,10,16,0.75)');
      g.save();
      g.beginPath();
      g.rect(x - u * 2, y - u * 3, u * 4, u * 3);
      g.clip();
    } else this.blob(x + u * 0.1, y + u * 0.03, u * 0.5, u * 0.17, 'rgba(2,8,16,0.45)');
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const v = hyp(w.vx, w.vy);
    const gait = this.t * (5 + v * 2.4) + w.id;
    if (w.state !== 'stunned') {
      g.strokeStyle = c([44, 46, 56]);
      g.lineWidth = u * 0.085;
      for (const [along, side, ph] of [[0.3, -1, 0], [0.3, 1, Math.PI], [-0.32, -1, Math.PI], [-0.32, 1, 0]] as const) {
        const sw = Math.sin(gait + ph) * Math.min(1, v / 3) * 0.17;
        const lx = x + fx * u * along - fy * side * u * 0.1;
        const ly = body + fy * u * along + Math.abs(fx) * side * u * 0.045;
        g.beginPath();
        g.moveTo(lx, ly);
        g.lineTo(lx + fx * u * sw, y + fy * u * (along + sw) + side * Math.abs(fx) * u * 0.05);
        g.stroke();
      }
    }
    const along = (k: number, up: number): [number, number] => [x + fx * u * k, body + fy * u * k - u * up];
    if (Math.abs(fx) < 0.5) {
      this.wolfEndOn(w, x, body, u, fy < 0, sink > 0, c, fur, back, blank);
      if (sink > 0) g.restore();
      return;
    }
    // Tail, body, the ruff, the head.
    g.strokeStyle = c(fur);
    g.lineWidth = u * 0.1;
    g.beginPath();
    g.moveTo(...along(-0.42, 0.02));
    g.quadraticCurveTo(...along(-0.62, 0.02), ...along(-0.78, w.state === 'lunge' ? 0.12 : -0.16));
    g.stroke();
    g.lineWidth = u * (0.27 + 0.08 * Math.abs(fy));
    g.beginPath();
    g.moveTo(...along(-0.36, 0));
    g.lineTo(...along(0.26, 0.05));
    g.stroke();
    g.strokeStyle = c(back);
    g.lineWidth = u * 0.12;
    g.beginPath();
    g.moveTo(...along(-0.36, 0.08));
    g.lineTo(...along(0.24, 0.15));
    g.stroke();
    const [hx, hy] = along(0.52, w.state === 'eat' ? -0.28 : 0.16);
    this.blob(hx, hy, u * 0.17, u * 0.155, c(fur));
    g.strokeStyle = c(fur);
    g.lineWidth = u * 0.1;
    g.beginPath();
    g.moveTo(hx, hy + u * 0.03);
    g.lineTo(hx + fx * u * 0.24, hy + fy * u * 0.2 + u * 0.06);
    g.stroke();
    g.fillStyle = c(back);
    for (const side of [-1, 1]) {
      const ex = hx - fy * side * u * 0.1 - fx * u * 0.05 + (Math.abs(fx) > 0.8 ? side * u * 0.05 : 0);
      g.beginPath();
      g.moveTo(ex - u * 0.055, hy - u * 0.09);
      g.lineTo(ex, hy - u * 0.27);
      g.lineTo(ex + u * 0.055, hy - u * 0.09);
      g.fill();
    }
    if (sink > 0) g.restore();
    if (!blank && w.state !== 'stunned' && sink === 0 && fy > -0.36) {
      // Eyes catch every light there is.
      const hot = w.state === 'tell' || w.state === 'lunge';
      g.fillStyle = hot ? '#fff1b0' : '#e8c860';
      g.shadowColor = hot ? '#ffb020' : '#c89020';
      g.shadowBlur = u * (hot ? 0.35 : 0.18);
      for (const side of [-1, 1]) this.blob(hx + fx * u * 0.09 - fy * side * u * 0.075 + (Math.abs(fx) > 0.85 ? 0 : side * u * 0.02), hy - u * 0.02 + fy * u * 0.05, u * 0.032, u * 0.032, g.fillStyle);
      g.shadowBlur = 0;
    }
    if (w.state === 'stunned') {
      for (let i = 0; i < 3; i++) {
        const a = this.t * 5 + (i * TAU) / 3;
        this.blob(hx + Math.cos(a) * u * 0.24, hy - u * 0.28 + Math.sin(a) * u * 0.08, u * 0.035, u * 0.035, 'rgba(255,240,190,0.9)');
      }
    }
  }

  /** A wolf coming straight at you, or going away: broad and low, all chest or all tail. */
  protected wolfEndOn(w: WolfLook, x: number, body: number, u: number, away: boolean, sunk: boolean, c: (k: RGB, a?: number) => string, fur: RGB, back: RGB, blank: boolean): void {
    const { g } = this;
    const sway = Math.sin(this.t * 6 + w.id) * u * 0.02 * Math.min(1, hyp(w.vx, w.vy));
    const head = (cx: number, cy: number) => {
      g.fillStyle = c(back);
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + side * u * 0.17, cy - u * 0.05);
        g.lineTo(cx + side * u * 0.15, cy - u * 0.27);
        g.lineTo(cx + side * u * 0.03, cy - u * 0.12);
        g.fill();
      }
      this.blob(cx, cy, u * 0.17, u * 0.15, c(fur));
    };
    if (away) head(x - sway, body - u * 0.22);
    this.blob(x, body - u * 0.02, u * 0.23, u * 0.25, c(fur));
    this.blob(x, body - u * (away ? 0.1 : 0.02), u * 0.13, u * 0.16, c(back));
    if (away) {
      g.strokeStyle = c(fur);
      g.lineWidth = u * 0.1;
      g.beginPath();
      g.moveTo(x, body);
      g.quadraticCurveTo(x + u * 0.1, body + u * 0.12, x + sway * 4, body + u * 0.27);
      g.stroke();
      return;
    }
    const hy = body - u * (w.state === 'eat' ? -0.16 : w.state === 'tell' ? 0 : 0.14);
    head(x + sway, hy);
    this.blob(x + sway, hy + u * 0.1, u * 0.075, u * 0.085, c(back));
    this.blob(x + sway, hy + u * 0.13, u * 0.035, u * 0.028, 'rgba(12,12,16,0.95)');
    if (blank || w.state === 'stunned' || sunk) return;
    const hot = w.state === 'tell' || w.state === 'lunge';
    g.shadowColor = hot ? '#ffb020' : '#c89020';
    g.shadowBlur = u * (hot ? 0.35 : 0.18);
    for (const side of [-1, 1]) this.blob(x + sway + side * u * 0.075, hy - u * 0.02, u * 0.032, u * 0.032, hot ? '#fff1b0' : '#e8c860');
    g.shadowBlur = 0;
  }

  protected drawCrate(wx: number, wy: number, broken: boolean, fish: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const c = (k: RGB) => this.lit(k, wx, wy);
    if (broken) {
      g.strokeStyle = c([128, 90, 56]);
      g.lineWidth = u * 0.1;
      for (const [a, b, d, e] of [[-0.5, 0, -0.1, 0.18], [0.1, -0.16, 0.52, 0.02], [-0.2, 0.26, 0.3, 0.2]] as const) {
        g.beginPath();
        g.moveTo(x + a * u, y + b * u);
        g.lineTo(x + d * u, y + e * u);
        g.stroke();
      }
      for (let i = 0; i < Math.ceil(fish / 2.2); i++) {
        const a = i * 2.4;
        const fxx = x + Math.cos(a) * u * 0.3;
        const fyy = y + Math.sin(a) * u * 0.17;
        this.blob(fxx, fyy, u * 0.13, u * 0.055, c([190, 212, 224]));
        this.blob(fxx + u * 0.13, fyy, u * 0.04, u * 0.06, c([160, 182, 196]));
      }
      return;
    }
    const r = u * 0.42;
    const hgt = u * 0.62;
    const d = r * 1.1 * this.v.ys;
    this.blob(x + u * 0.12, y + u * 0.08, u * 0.55, u * 0.22, 'rgba(2,8,16,0.42)');
    g.fillStyle = c([122, 84, 50]);
    g.fillRect(x - r, y + d / 2 - hgt, r * 2, hgt);
    g.fillStyle = c([176, 130, 82]);
    g.fillRect(x - r, y - d / 2 - hgt, r * 2, d);
    g.strokeStyle = c([74, 48, 28]);
    g.lineWidth = Math.max(1, u * 0.045);
    g.strokeRect(x - r, y + d / 2 - hgt, r * 2, hgt);
    g.beginPath();
    g.moveTo(x - r, y + d / 2);
    g.lineTo(x + r, y + d / 2 - hgt);
    g.moveTo(x - r, y - d / 2 - hgt + d * 0.5);
    g.lineTo(x + r, y - d / 2 - hgt + d * 0.5);
    g.stroke();
    if (!this.scene.spring) this.blob(x - r * 0.3, y - hgt - d * 0.12, r * 0.55, d * 0.2, c([212, 224, 236]));
  }

  protected drawBrazier(wx: number, wy: number, fire: number, id: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y + u * 0.02, u * 0.36, u * 0.15, 'rgba(2,8,16,0.42)');
    g.strokeStyle = this.lit([70, 66, 70], wx, wy);
    g.lineWidth = u * 0.07;
    g.lineCap = 'round';
    for (const k of [-0.22, 0, 0.22]) {
      g.beginPath();
      g.moveTo(x + k * u * 0.7, y - u * 0.5);
      g.lineTo(x + k * u * 1.3, y);
      g.stroke();
    }
    g.fillStyle = this.lit([92, 84, 84], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.3, y - u * 0.74);
    g.lineTo(x + u * 0.3, y - u * 0.74);
    g.lineTo(x + u * 0.2, y - u * 0.44);
    g.lineTo(x - u * 0.2, y - u * 0.44);
    g.fill();
    if (fire > 0) this.flames(x, y - u * 0.72, u * Math.min(1, 0.45 + fire / 30), id);
    else {
      // Cold: nothing but a dull ember to say what it could be.
      this.blob(x, y - u * 0.74, u * 0.13, u * 0.04, `rgba(200,80,40,${0.35 + 0.2 * Math.sin(this.t * 2 + id)})`);
    }
  }

  protected drawFire(wx: number, wy: number, size: number): void {
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.g.strokeStyle = this.lit([92, 62, 40], wx, wy);
    this.g.lineWidth = u * 0.15;
    this.g.lineCap = 'round';
    for (const k of [-1, 1]) {
      this.g.beginPath();
      this.g.moveTo(x - k * u * 0.4, y + u * 0.08);
      this.g.lineTo(x + k * u * 0.34, y - u * 0.14);
      this.g.stroke();
    }
    this.flames(x, y - u * 0.02, u * size, 1);
  }

  protected flames(x: number, y: number, u: number, seed: number): void {
    const { g } = this;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(x, y - u * 0.3, 0, x, y - u * 0.3, u * 2);
    halo.addColorStop(0, 'rgba(255,150,50,0.32)');
    halo.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = halo;
    g.fillRect(x - u * 2, y - u * 2.3, u * 4, u * 4);
    for (const [wd, ht, col] of [[0.3, 0.95, 'rgba(255,84,20,0.75)'], [0.2, 0.7, 'rgba(255,160,40,0.85)'], [0.1, 0.42, 'rgba(255,236,170,0.95)']] as const) {
      for (let i = -1; i <= 1; i++) {
        const f = 0.75 + 0.25 * Math.sin(this.t * (9 + i * 2) + seed + i * 2 + wd * 20);
        const lean = Math.sin(this.t * 5 + i + seed) * u * 0.07;
        const bx = x + i * u * wd * 0.62;
        const hh = u * ht * f * (i === 0 ? 1 : 0.68);
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(bx - u * wd * 0.62, y);
        g.quadraticCurveTo(bx - u * wd * 0.6, y - hh * 0.5, bx + lean, y - hh);
        g.quadraticCurveTo(bx + u * wd * 0.6, y - hh * 0.5, bx + u * wd * 0.62, y);
        g.fill();
      }
    }
    g.restore();
    if (Math.random() < 0.25) {
      const wx = this.v.camX + (x - this.w / 2) / this.v.s;
      const wy = this.v.camY + (y - this.h / 2) / (this.v.s * this.v.ys);
      this.bits.push({ x: wx, y: wy, z: 0.4, vx: (Math.random() - 0.7) * 0.8, vy: 0, vz: 1.6 + Math.random(), t: 0, life: 1.3, size: 0.04, c: [255, 170, 80], glow: true });
    }
  }

  protected drawHouse(wx: number, wy: number, width: number, lamp: boolean, hue: RGB): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const c = (k: RGB) => this.lit(k, wx - 2, wy);
    const w = u * width;
    const wall = u * 1.7;
    this.blob(x, y + u * 0.05, w * 1.1, u * 0.4, 'rgba(2,8,16,0.4)');
    g.fillStyle = c(hue);
    g.fillRect(x - w, y - wall, w * 2, wall);
    g.strokeStyle = c([hue[0] * 0.75, hue[1] * 0.75, hue[2] * 0.75]);
    g.lineWidth = Math.max(1, u * 0.04);
    for (let i = 1; i < 8; i++) {
      g.beginPath();
      g.moveTo(x - w, y - (wall * i) / 8);
      g.lineTo(x + w, y - (wall * i) / 8);
      g.stroke();
    }
    // Snowed-in roof; under it, turf.
    g.fillStyle = c(this.snow([206, 218, 232], [112, 122, 66]));
    g.beginPath();
    g.moveTo(x - w * 1.14, y - wall + u * 0.1);
    g.lineTo(x - w * 0.86, y - wall - u * 1.35);
    g.lineTo(x + w * 0.86, y - wall - u * 1.35);
    g.lineTo(x + w * 1.14, y - wall + u * 0.1);
    g.fill();
    g.fillStyle = c([46, 30, 26]);
    g.fillRect(x - u * 1.5, y - u * 1.15, u * 0.7, u * 1.15);
    g.fillStyle = lamp ? `rgba(255,196,96,${0.86 + 0.08 * Math.sin(this.t * 3)})` : c([40, 44, 58]);
    g.shadowColor = '#ff9a30';
    g.shadowBlur = lamp ? u * 0.7 : 0;
    g.fillRect(x + u * 0.1, y - u * 1.18, u * 0.62, u * 0.58);
    g.fillRect(x + u * 1.2, y - u * 1.18, u * 0.62, u * 0.58);
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(70,34,24,0.95)';
    g.lineWidth = u * 0.06;
    for (const k of [0.41, 1.51]) {
      g.beginPath();
      g.moveTo(x + u * k, y - u * 1.18);
      g.lineTo(x + u * k, y - u * 0.6);
      g.stroke();
    }
  }
}
