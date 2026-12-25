import { HOME_Y, HOUSES, type Body, type Ev, type Night, type Spell, TUNE, type Wolf } from './sim';
import type { Sky, View } from './ground';
import { PEOPLE, type Who } from './village';

// Everything that stands on the ice, drawn as simple shapes with a strong
// outline of their own: a red coat, an orange one, low dark wolves with bright
// eyes. Lit by the same moon and fires as the ground.

type G = CanvasRenderingContext2D;
type RGB = readonly [number, number, number];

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

export interface Aim {
  spell: Spell;
  x: number;
  y: number;
}

const TAU = Math.PI * 2;
const hyp = Math.hypot;

export class Figures {
  private bits: Bit[] = [];
  private rings: { x: number; y: number; t: number; c: RGB; r: number }[] = [];
  private flakes = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), d: 0.4 + Math.random() * 0.9 }));
  private stride = 0;
  private liljaStride = 0;
  private call = 0;
  private v!: View;
  private g!: G;
  private n!: Night;
  private w = 0;
  private h = 0;
  private t = 0;
  colour = 1;
  sky: Sky = [1, 1, 1, 0];
  /** Who is in the village, and who has nobody left inside. */
  people = new Map<Who, { blank: boolean }>();
  /** Seconds left of someone walking beside her. */
  ghost = 0;

  /** Ground to screen. */
  private sx(x: number): number {
    return this.w / 2 + (x - this.v.camX) * this.v.s;
  }

  private sy(y: number): number {
    return this.h / 2 + (y - this.v.camY) * this.v.s * this.v.ys;
  }

  reset(): void {
    this.bits = [];
    this.rings = [];
    this.call = 0;
  }

  private spray(x: number, y: number, count: number, c: RGB, o: { up?: number; out?: number; life?: number; size?: number; glow?: boolean } = {}): void {
    for (let i = 0; i < count && this.bits.length < 420; i++) {
      const a = Math.random() * TAU;
      const sp = (o.out ?? 2.5) * (0.3 + Math.random());
      this.bits.push({ x, y, z: 0.1, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (o.up ?? 3) * (0.4 + Math.random()), t: 0, life: (o.life ?? 0.7) * (0.6 + Math.random() * 0.8), size: (o.size ?? 0.07) * (0.6 + Math.random()), c, glow: o.glow ?? false });
    }
  }

  react(e: Ev): void {
    const ice: RGB = [200, 232, 244];
    if (e.k === 'crack') this.spray(e.x, e.y, 2, ice, { up: 1, out: 1, size: 0.04 });
    if (e.k === 'break') this.spray(e.x, e.y, 9, ice, { up: 3.4, out: 2.2, size: 0.1 });
    if (e.k === 'splash') this.spray(e.x, e.y, 26, [120, 175, 195], { up: 5, out: 2.4, size: 0.07 });
    if (e.k === 'thud') this.spray(e.x, e.y, 10, [225, 235, 245], { up: 2, out: 3 });
    if (e.k === 'shatter') this.spray(e.x, e.y, 20, [150, 104, 62], { up: 4.5, out: 3.6, size: 0.11 });
    if (e.k === 'light') this.spray(e.x, e.y, 40, [255, 170, 70], { up: 6, out: 2, life: 1.1, glow: true });
    if (e.k === 'freeze') this.spray(e.x, e.y, 24, [170, 235, 255], { up: 3, out: 2, glow: true });
    if (e.k === 'bite') this.spray(e.x, e.y, 16, [190, 30, 28], { up: 2.4, out: 2.6, size: 0.06 });
    if (e.k === 'take') {
      this.rings.push({ x: e.x, y: e.y, t: 0, c: [255, 255, 255], r: 7 });
      this.spray(e.x, e.y, 34, [235, 240, 255], { up: 2, out: 5, life: 1.2, glow: true });
    }
    if (e.k === 'cast') {
      const c: Record<Spell, RGB> = { strengthen: [130, 225, 255], weaken: [255, 120, 95], push: [235, 235, 245], mend: [255, 205, 110] };
      this.rings.push({ x: e.x, y: e.y, t: 0, c: c[e.spell], r: e.spell === 'push' ? 1.2 : TUNE.area });
      this.spray(e.x, e.y, 14, c[e.spell], { up: 2.6, out: 2, glow: true });
    }
    if (e.k === 'burn') {
      const s = this.n.signe;
      this.rings.push({ x: s.x, y: s.y, t: 0, c: [255, 190, 110], r: 11 });
      this.spray(s.x, s.y, 80, [255, 175, 80], { up: 8, out: 3, life: 1.8, glow: true, size: 0.06 });
    }
    if (e.k === 'call') this.call = 2.4;
  }

  /** A colour as the light at a place shows it. */
  private lit(c: RGB, x: number, y: number, a = 1): string {
    const day = this.sky[3];
    let r = 0.62 + (this.sky[0] - 0.62) * day;
    let g = 0.74 + (this.sky[1] - 0.74) * day;
    let b = 0.92 + (this.sky[2] - 0.92) * day;
    for (const f of this.n.fires()) {
      const d = hyp(x - f.x, y - f.y);
      const k = ((f.r * 0.42) / (0.7 + d * d * 0.42)) * (1 - 0.65 * day);
      r += k * 1.2;
      g += k * 0.62;
      b += k * 0.25;
    }
    const far = hyp(x - this.n.signe.x, y - this.n.signe.y);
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

  private blob(x: number, y: number, rx: number, ry: number, style: string): void {
    this.g.fillStyle = style;
    this.g.beginPath();
    this.g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
    this.g.fill();
  }

  draw(g: G, n: Night, v: View, w: number, h: number, dt: number, t: number, storm: number, aim: Aim | null): void {
    Object.assign(this, { g, n, v, w, h, t });
    g.clearRect(0, 0, w, h);
    const u = v.s;
    const s = n.signe;
    this.stride += hyp(s.vx, s.vy) * dt * 2.7;
    this.liljaStride += hyp(n.lilja.vx, n.lilja.vy) * dt * 3.6;
    this.call = Math.max(0, this.call - dt);

    this.drawPaths();
    if (aim) this.drawAim(aim);
    // The shame: she has run from things all her life, and knows what they are about to do.
    if (n.kept.has('shame')) for (const wolf of n.wolves) if (wolf.state === 'tell') this.drawTell(wolf);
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

    const list: { y: number; f: () => void }[] = [
      { y: s.y, f: () => this.drawSigne() },
      { y: n.lilja.y, f: () => this.drawLilja() },
    ];
    for (const f of n.fires()) if (f.home) list.push({ y: f.y, f: () => this.drawFire(f.x, f.y, 1.1) });
    this.addVillage(list);
    if (this.ghost > 0) {
      this.ghost -= dt;
      list.push({ y: s.y - 0.1, f: () => this.drawGhost() });
    }
    for (const m of n.markers) list.push({ y: m.y, f: () => this.drawSprig(m.x, m.y) });
    if (n.father) {
      const f = n.father;
      list.push({ y: f.y, f: () => this.drawVillager('torvald', f.x, f.y, false) });
    }
    for (const th of n.things) list.push({ y: th.y, f: () => (th.kind === 'crate' ? this.drawCrate(th.x, th.y, th.broken, th.fish) : this.drawBrazier(th.x, th.y, th.fire, th.id)) });
    for (const wolf of n.wolves) list.push({ y: wolf.y, f: () => this.drawWolf(wolf) });
    list.sort((a, b) => a.y - b.y).forEach((d) => d.f());

    this.drawBits(dt);
    this.drawSnow(dt, storm);
    this.drawSenses();
  }

  // --- People ----------------------------------------------------------------------

  private person(b: Body & { face: number }, stride: number, o: { size: number; coat: RGB; hood: RGB; skin: RGB; wide: number; water: boolean; scarf?: RGB; shiver: number; blank?: boolean }): void {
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

  private drawSigne(): void {
    const n = this.n;
    const s = n.signe;
    if (s.safe > 0 && Math.floor(this.t * 16) % 2 === 0 && s.safe > 0.5) return;
    const coat = n.kept.has('coat');
    this.person(s, this.stride, { size: 1, coat: coat ? [212, 44, 34] : [112, 118, 134], hood: coat ? [176, 32, 28] : [96, 70, 48], skin: [238, 200, 172], wide: coat ? 0.1 : -0.05, water: n.inWater, ...(coat ? { scarf: [240, 196, 120] as RGB } : {}), shiver: n.warmth < 35 ? 1 : 0 });
    if (!n.inWater && Math.random() < 0.05) this.bits.push({ x: s.x + Math.cos(s.face) * 0.2, y: s.y, z: 1.1, vx: Math.cos(s.face) * 0.5 - 0.5, vy: 0, vz: 0.3, t: 0, life: 1.1, size: 0.13, c: [200, 215, 230], glow: false });
  }

  private drawLilja(): void {
    const n = this.n;
    const l = n.lilja;
    const known = n.kept.has('swim');
    const grey = l.hollow;
    this.person(l, this.liljaStride, { size: 0.74, coat: grey ? [120, 120, 126] : known ? [240, 138, 40] : [124, 116, 112], hood: grey ? [150, 150, 156] : known ? [250, 208, 80] : [146, 140, 130], skin: [240, 205, 180], wide: 0.1, water: n.isOpen(l.x, l.y), shiver: l.found ? 0 : 1, blank: grey || !known });
    if (known && !l.found && !grey) {
      // Found by someone who knows her: a little warmth of her own.
      const g = this.g;
      const x = this.sx(l.x);
      const y = this.sy(l.y) - this.v.s * 0.5;
      const r = this.v.s * (1.5 + 0.12 * Math.sin(this.t * 2.4));
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,205,110,0.30)');
      grad.addColorStop(1, 'rgba(255,205,110,0)');
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  // --- The village ---------------------------------------------------------------------

  private addVillage(list: { y: number; f: () => void }[]): void {
    const near = (y: number) => this.sy(y) > -this.v.s * 3 && this.sy(y - 4) < this.h;
    const owner: (Who | null)[] = ['torvald', 'ebbe', 'gerda', 'olle', null];
    const hues: RGB[] = [[112, 58, 48], [84, 74, 62], [96, 66, 52], [70, 80, 92], [104, 70, 50]];
    HOUSES.forEach((h, i) => {
      const who = owner[i] ?? null;
      const lamp = who === null || !this.people.get(who)?.blank;
      if (near(h.y)) list.push({ y: h.y, f: () => this.drawHouse(h.x, h.y, h.w, lamp, hues[i]!) });
    });
    if (!near(HOME_Y + 1) && !near(98)) return;
    for (const p of PEOPLE) {
      const state = this.people.get(p.id);
      if (state && near(p.y)) list.push({ y: p.y, f: () => this.drawVillager(p.id, p.x, p.y, state.blank) });
    }
    list.push({ y: 85.8, f: () => this.drawRack(6.9, 85.8) }, { y: 87.6, f: () => this.drawRack(7.6, 87.6) }, { y: 87.2, f: () => this.drawSled(31.2, 88.9) });
    // The forest stands close behind the houses.
    for (let i = 0; i < 46; i++) {
      const a = (i * 0.618) % 1;
      const x = i < 14 ? 5.4 - a * 4 : i < 28 ? 34.6 + a * 4 : 3 + ((i - 28) / 18) * 35;
      const y = i < 28 ? 78.5 + (i % 14) * 1.45 : 97.6 + a * 2;
      if (near(y)) list.push({ y, f: () => this.drawSpruce(x, y, 1.5 + ((i * 0.37) % 1) * 0.9) });
    }
  }

  /** Where people walk, between the doors, the fires and the lake. */
  private drawPaths(): void {
    if (this.sy(HOME_Y) > this.h) return;
    const u = this.v.s;
    const ways = [[20, 77.5, 20.2, 81, 20.6, 85.4], [23.4, 79.4, 20.2, 81, 15, 80.6], [20.2, 83, 13, 85.6, 9.8, 87], [20.6, 85.4, 17.4, 89.4, 16, 91.6], [21, 85.6, 26, 87.2, 29, 88.4], [21, 88, 22.4, 92, 22.8, 94.6]] as const;
    ways.forEach(([x0, y0, x1, y1, x2, y2], w) => {
      const steps = Math.round(hyp(x2 - x0, y2 - y0) * 4.2);
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const k = 1 - t;
        // Several people's steps, none of them quite in a line.
        const jx = Math.sin(i * 12.9 + w * 7) * 0.3 + (i % 2 ? 0.12 : -0.12);
        const jy = Math.sin(i * 7.3 + w * 3) * 0.24;
        const x = this.sx(k * k * x0 + 2 * k * t * x1 + t * t * x2 + jx);
        const y = this.sy(k * k * y0 + 2 * k * t * y1 + t * t * y2 + jy);
        if (y > -9 && y < this.h + 9) this.blob(x, y, u * 0.075, u * 0.05, 'rgba(34,46,76,0.3)');
      }
    });
  }

  private drawVillager(who: Who, x: number, y: number, blank: boolean): void {
    const s = this.n.signe;
    const d = hyp(s.x - x, s.y - y);
    // They look up when she comes. A Hollow doesn't.
    const face = !blank && d < 5 ? Math.atan2(s.y - y, s.x - x) : Math.PI / 2;
    const looks: Record<Who, { size: number; coat: RGB; hood: RGB; wide: number }> = {
      torvald: { size: 1.14, coat: [176, 128, 58], hood: [92, 70, 48], wide: 0.06 },
      ebbe: { size: 1.02, coat: [74, 104, 134], hood: [150, 150, 150], wide: 0 },
      hermit: { size: 1.05, coat: [96, 76, 58], hood: [120, 100, 80], wide: 0.14 },
      gerda: { size: 0.86, coat: [104, 62, 100], hood: [198, 190, 184], wide: 0.12 },
      olle: { size: 1.1, coat: [40, 42, 52], hood: [24, 25, 32], wide: 0.03 },
    };
    const k = looks[who];
    const grey = (c: RGB): RGB => (blank ? [c[0] * 0.3 + 78, c[1] * 0.3 + 80, c[2] * 0.3 + 86] : c);
    this.person({ x, y, vx: 0, vy: 0, face }, 0, { size: k.size, coat: grey(k.coat), hood: grey(k.hood), skin: blank ? [186, 180, 178] : [232, 196, 170], wide: k.wide, water: false, shiver: 0, blank });
    if (blank) return;
    const { g } = this;
    const u = this.v.s * k.size;
    const px = this.sx(x);
    const py = this.sy(y);
    if (who === 'olle') {
      // The book.
      g.fillStyle = this.lit([150, 40, 34], x, y);
      g.fillRect(px - u * 0.17, py - u * 0.72, u * 0.34, u * 0.22);
      g.fillStyle = this.lit([232, 222, 200], x, y);
      g.fillRect(px - u * 0.14, py - u * 0.75, u * 0.28, u * 0.07);
    }
    if (who === 'torvald' || who === 'hermit') {
      g.strokeStyle = this.lit([110, 80, 50], x, y);
      g.lineWidth = u * 0.055;
      g.beginPath();
      g.moveTo(px + u * 0.42, py);
      g.lineTo(px + u * 0.36, py - u * 1.35);
      g.stroke();
    }
  }

  /** Maren, or an old woman's memory of an older one. */
  private drawGhost(): void {
    const s = this.n.signe;
    const { g } = this;
    g.save();
    g.globalAlpha = 0.5 * Math.min(1, this.ghost, (9 - this.ghost) * 2);
    this.person({ ...s, x: s.x - 0.95, y: s.y - 0.1 }, this.stride + 1, { size: 0.95, coat: [205, 225, 245], hood: [160, 130, 100], skin: [240, 225, 215], wide: -0.06, water: false, shiver: 0 });
    g.restore();
  }

  private drawSprig(wx: number, wy: number): void {
    const u = this.v.s;
    this.drawSpruce(wx, wy, 0.42);
    // A rag tied round it, to be seen by.
    this.blob(this.sx(wx), this.sy(wy) - u * 0.34, u * 0.07, u * 0.05, this.lit([230, 90, 60], wx, wy));
  }

  private drawSpruce(wx: number, wy: number, size: number): void {
    const { g } = this;
    const u = this.v.s * size;
    const x = this.sx(wx);
    const y = this.sy(wy);
    if (x < -u * 2 || x > this.w + u * 2) return;
    this.blob(x, y, u * 0.5, u * 0.18, 'rgba(2,8,16,0.35)');
    const dark = this.lit([34, 58, 56], wx, wy);
    const snow = this.lit([190, 206, 222], wx, wy);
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

  private drawRack(wx: number, wy: number): void {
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
    // A net, with a hole in it nobody knows how to close.
    g.strokeStyle = this.lit([170, 172, 160], wx, wy, 0.75);
    g.lineWidth = Math.max(0.8, u * 0.025);
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = x - u * 0.85 + i * u * 0.24;
      const cut = i === 3 || i === 4 ? 0.4 : 0.92;
      g.moveTo(a, y - u * 1.16);
      g.lineTo(a + u * 0.12, y - u * (1.16 - cut));
      g.moveTo(a + u * 0.12, y - u * 1.16);
      g.lineTo(a, y - u * (1.16 - cut));
    }
    g.stroke();
  }

  /** The Tithe's sled, with its lamps. */
  private drawSled(wx: number, wy: number): void {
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

  // --- Wolves ------------------------------------------------------------------------

  private drawWolf(w: Wolf): void {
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
  private wolfEndOn(w: Wolf, x: number, body: number, u: number, away: boolean, sunk: boolean, c: (k: RGB, a?: number) => string, fur: RGB, back: RGB, blank: boolean): void {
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

  private drawTell(w: Wolf): void {
    const { g } = this;
    const k = 1 - w.t / TUNE.wolfTell;
    const x = this.sx(w.x);
    const y = this.sy(w.y);
    const reach = 5.4 * this.v.s * Math.min(1, 0.35 + k * 1.3);
    const ex = x + Math.cos(w.face) * reach;
    const ey = y + Math.sin(w.face) * reach * this.v.ys;
    const grad = g.createLinearGradient(x, y, ex, ey);
    grad.addColorStop(0, `rgba(255,60,40,${0.25 + k * 0.5})`);
    grad.addColorStop(1, 'rgba(255,60,40,0)');
    g.strokeStyle = grad;
    g.lineWidth = this.v.s * (0.75 - k * 0.3);
    g.lineCap = 'butt';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(ex, ey);
    g.stroke();
  }

  // --- Things ---------------------------------------------------------------------------

  private drawCrate(wx: number, wy: number, broken: boolean, fish: number): void {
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
    // Snow on its lid.
    this.blob(x - r * 0.3, y - hgt - d * 0.12, r * 0.55, d * 0.2, c([212, 224, 236]));
  }

  private drawBrazier(wx: number, wy: number, fire: number, id: number): void {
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

  private drawFire(wx: number, wy: number, size: number): void {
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

  private flames(x: number, y: number, u: number, seed: number): void {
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

  private drawHouse(wx: number, wy: number, width: number, lamp: boolean, hue: RGB): void {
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
    // Snowed-in roof.
    g.fillStyle = c([206, 218, 232]);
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

  // --- Aiming, and what she knows ----------------------------------------------------------

  private drawAim(a: Aim): void {
    const { g, n, v } = this;
    const u = v.s;
    const s = n.signe;
    const c = !n.works(a.spell, a.x, a.y) ? '150,155,165' : { strengthen: '130,225,255', weaken: '255,120,95', push: '240,240,250', mend: '255,205,110' }[a.spell];
    const sx = this.sx(s.x);
    const sy = this.sy(s.y);
    g.strokeStyle = `rgba(${c},0.30)`;
    g.lineWidth = 1.5;
    g.setLineDash([5, 7]);
    g.beginPath();
    g.ellipse(sx, sy, TUNE.range * u, TUNE.range * u * v.ys, 0, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    if (a.spell === 'push') {
      const ang = Math.atan2(a.y - s.y, a.x - s.x);
      const len = 4.2;
      g.fillStyle = `rgba(${c},0.20)`;
      g.beginPath();
      for (const [f, o] of [[0, 0.7], [len, 1.4], [len + 0.9, 0], [len, -1.4], [0, -0.7]] as const) g.lineTo(this.sx(s.x + Math.cos(ang) * f - Math.sin(ang) * o), this.sy(s.y + Math.sin(ang) * f + Math.cos(ang) * o));
      g.closePath();
      g.fill();
      for (const t of n.things) {
        if (t.broken && t.kind === 'crate') continue;
        const along = (t.x - s.x) * Math.cos(ang) + (t.y - s.y) * Math.sin(ang);
        const off = Math.abs((t.x - s.x) * Math.sin(ang) - (t.y - s.y) * Math.cos(ang));
        if (along > -0.4 && along < 4.2 && off < 0.9 + along * 0.12) this.ringAt(t.x, t.y, 0.62, `rgba(${c},0.95)`);
      }
      return;
    }
    const p = n.aim(a.x, a.y);
    const r = a.spell === 'mend' ? TUNE.mendReach : TUNE.area;
    g.fillStyle = `rgba(${c},0.17)`;
    g.beginPath();
    g.ellipse(this.sx(p.x), this.sy(p.y), r * u, r * u * v.ys, 0, 0, TAU);
    g.fill();
    this.ringAt(p.x, p.y, r, `rgba(${c},0.95)`);
    for (const t of n.things) if (Math.hypot(t.x - p.x, t.y - p.y) < r + 0.2 && (a.spell === 'mend' || (a.spell === 'weaken' && !t.broken))) this.ringAt(t.x, t.y, 0.6, `rgba(${c},0.95)`);
  }

  private ringAt(x: number, y: number, r: number, style: string): void {
    const { g, v } = this;
    g.strokeStyle = style;
    g.lineWidth = Math.max(2, v.s * 0.055);
    g.beginPath();
    g.ellipse(this.sx(x), this.sy(y), r * v.s, r * v.s * v.ys, 0, 0, TAU);
    g.stroke();
  }

  /** At the edge of the picture: wolves she can feel (the shame), and Lilja calling (the swim). */
  private drawSenses(): void {
    const { g, n, w, h } = this;
    const m = 30;
    const edge = (x: number, y: number): { x: number; y: number; a: number } | null => {
      const px = this.sx(x);
      const py = this.sy(y);
      if (px > 0 && px < w && py > 0 && py < h) return null;
      const dx = px - w / 2;
      const dy = py - h / 2;
      const k = Math.min((w / 2 - m) / Math.abs(dx || 1), (h / 2 - m - 40) / Math.abs(dy || 1));
      return { x: w / 2 + dx * k, y: h / 2 + dy * k, a: Math.atan2(dy, dx) };
    };
    if (n.kept.has('shame')) {
      for (const wolf of n.wolves) {
        if (wolf.state === 'flee' || wolf.state === 'blank' || wolf.state === 'drown') continue;
        const e = edge(wolf.x, wolf.y);
        if (!e) continue;
        const near = Math.max(0.25, 1 - Math.hypot(wolf.x - n.signe.x, wolf.y - n.signe.y) / 22);
        for (const side of [-4, 4]) this.blob(e.x - Math.sin(e.a) * side, e.y + Math.cos(e.a) * side, 2.4, 2.4, `rgba(255,90,60,${near})`);
      }
    }
    if (this.call > 0 && n.kept.has('swim') && !n.lilja.found) {
      const e = edge(n.lilja.x, n.lilja.y) ?? { x: this.sx(n.lilja.x), y: this.sy(n.lilja.y) - this.v.s * 1.4, a: 0 };
      const a = Math.min(1, this.call) * Math.min(1, (2.4 - this.call) * 3);
      g.font = 'italic 600 17px Georgia, serif';
      g.textAlign = 'center';
      g.fillStyle = `rgba(255,214,130,${a})`;
      g.shadowColor = 'rgba(0,0,0,0.8)';
      g.shadowBlur = 6;
      g.fillText('Signe!', Math.max(38, Math.min(w - 38, e.x)), Math.max(74, e.y));
      g.shadowBlur = 0;
    }
  }

  private drawBits(dt: number): void {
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

  private drawSnow(dt: number, storm: number): void {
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
