import { TAU, type G, type RGB } from '../look/brush';
import { Cast, type Villager } from '../look/cast';
import type { Fire, Point, Scene } from '../look/scene';

// Runhem's hall from the inside, in the evening. The words cover the lower half
// of the screen, so everything there is to see is above them: the bench, those
// on it, and the fire, which burns down as they tell.

export interface Sitting {
  who: Villager;
  hollow: boolean;
  /** Walked north: nobody sits there. */
  gone: boolean;
}

export interface Evening {
  /** From one end of the bench to the other. */
  bench: readonly Sitting[];
  /** Who is telling, if anyone. */
  speaker: string | null;
  /** 0..1: how much of the wood there is left. */
  fire: number;
  /** Signe still has the red coat. */
  coat: boolean;
  /** Where the bowl stands: at the empty place, or in front of her; or put away. */
  bowl: 'end' | 'hers' | 'none';
  /** She is not there any more. */
  left?: boolean;
  /** She sits by the door, and they have turned away. */
  shunned: boolean;
  /** Someone stands inside the door, and has not sat down. */
  door: Villager | null;
  /** People from Järnfors sleep on the floor, on the near side. */
  guests: boolean;
}

export class Hall extends Cast {
  private readonly focus: Point = { x: 0, y: 0 };
  private fires: Fire[] = [];
  private glow = 1;
  /** How far forward each of them leans to tell, 0..1. */
  private readonly lean = new Map<string, number>();

  constructor() {
    super();
    this.sky = [0.5, 0.5, 0.5, 0];
  }

  draw(g: G, e: Evening, w: number, h: number, dt: number, t: number): void {
    const s = Math.min(w / 6.3, h * 0.1);
    this.fires = [];
    const scene: Scene = { w: 1, h: 1, ground: [1], ice: [2], stress: [0], glow: [0], focus: this.focus, fires: this.fires };
    this.begin(g, scene, { camX: 0, camY: 0, s, ys: 0.76 }, w, h, t);
    const k = 1 - Math.exp(-1.2 * dt);
    this.glow += (0.3 + 0.7 * e.fire - this.glow) * k;
    const at = (px: number, py: number): Point => ({ x: (px - w / 2) / s, y: (py - h / 2) / (s * 0.76) });
    const flicker = 1 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 12.7 + 1);
    const seat = h * 0.27;
    const hearth = at(w / 2, h * 0.36);
    Object.assign(this.focus, hearth);
    this.fires.push({ ...hearth, r: 1.9 * this.glow * flicker }, { x: hearth.x - 2.2, y: hearth.y, r: 0.8 * this.glow }, { x: hearth.x + 2.2, y: hearth.y, r: 0.8 * this.glow });

    this.room(w, h, s, seat, flicker);

    // The bench, and those on it.
    const gap = Math.min(s * 1.05, (w * 0.96) / (e.bench.length + 1.2));
    const wide = gap * (e.bench.length + 1);
    const x0 = w / 2 - wide / 2 + gap * 0.5;
    this.plank(x0 - gap * 0.5, seat - s * 0.3, wide, s);
    const place = (i: number) => x0 + gap * i;
    const talks = e.bench.findIndex((b) => b.who === e.speaker);
    e.bench.forEach((b, i) => {
      if (b.gone) return;
      const wants = i === talks ? 1 : 0;
      const l = (this.lean.get(b.who) ?? 0) + (wants - (this.lean.get(b.who) ?? 0)) * (1 - Math.exp(-5 * dt));
      this.lean.set(b.who, l);
      const p = at(place(i), seat + s * 0.2 * l);
      // They look at whoever is telling, and else into the fire.
      const to = talks >= 0 && i !== talks ? { x: at(place(talks), 0).x, y: p.y + 1.6 } : hearth;
      const face = Math.atan2(to.y - p.y + 0.6, to.x - p.x);
      if (l > 0.02) this.fires.push({ x: p.x, y: p.y + 1.1, r: 0.75 * l });
      this.seated(p, s, () => this.villager(b.who, { ...p, vx: 0, vy: 0, face }, 0, b.hollow));
      if (l > 0.02) this.fires.pop();
    });
    const end = at(place(e.bench.length), seat);
    if (e.bowl === 'end') this.bowl(end.x, end.y, s, false);

    if (e.door) {
      const p = at(Math.min(w - s * 0.45, x0 + wide + s * 0.35), seat + s * 0.35);
      this.fires.push({ x: p.x, y: p.y + 1.1, r: 0.5 });
      this.villager(e.door, { ...p, vx: 0, vy: 0, face: Math.PI * 0.75 }, 0, false, true);
      this.fires.pop();
    }
    this.hearth(hearth, s, flicker);
    // Ansgar's chair, on the near side of the fire. They all walk round it.
    this.chair(at(w / 2 + s * 1.9, h * 0.44), s);
    // She sits across from it, or by the door.
    const her = at(e.shunned ? w / 2 - Math.min(w * 0.42, s * 5) : w / 2 - s * 1.7, h * 0.44);
    if (!e.left) this.seated(her, s, () => this.signe({ ...her, vx: 0, vy: 0, face: -0.45 }, 0, { coat: e.coat, water: false, cold: false }));
    if (e.bowl === 'hers') this.bowl(her.x + 0.62, her.y, s, true);

    if (e.guests) for (let i = 0; i < 4; i++) this.sleeper(at(w / 2 + (i - 1.5) * s * 1.5, h * 0.5 + (i % 2) * s * 0.22), i);

    const dark = g.createLinearGradient(0, h * 0.42, 0, h * 0.62);
    dark.addColorStop(0, 'rgba(6,5,8,0)');
    dark.addColorStop(1, 'rgba(6,5,8,0.9)');
    g.fillStyle = dark;
    g.fillRect(0, h * 0.42, w, h * 0.58);
    this.drawBits(dt);
    if (Math.random() < dt * 5 * this.glow) this.spray(hearth.x + (Math.random() - 0.5) * 2, hearth.y, 1, [255, 180, 90], { up: 1.8, out: 0.3, life: 1.6, size: 0.035, glow: true });
  }

  /** The wall behind them, its posts, the door, and the peg with nothing on it. */
  private room(w: number, h: number, s: number, seat: number, flicker: number): void {
    const { g } = this;
    g.fillStyle = '#0b0807';
    g.fillRect(0, 0, w, h);
    const foot = seat - s * 0.2;
    // Firelight on the boards, strongest in the middle.
    const wall = g.createRadialGradient(w / 2, foot + s * 0.8, s * 0.4, w / 2, foot + s * 0.8, s * 6.5);
    const l = this.glow * flicker;
    wall.addColorStop(0, `rgb(${116 * l + 22},${62 * l + 14},${30 * l + 12})`);
    wall.addColorStop(0.5, `rgb(${54 * l + 16},${30 * l + 11},${17 * l + 10})`);
    wall.addColorStop(1, 'rgb(14,10,9)');
    g.fillStyle = wall;
    g.fillRect(0, 0, w, foot);
    g.fillStyle = 'rgba(8,4,2,0.4)';
    for (let x = (w / 2) % (s * 0.52) - s * 0.52; x < w; x += s * 0.52) g.fillRect(x, 0, s * 0.03, foot);
    // The floor: trodden earth and straw.
    const floor = g.createRadialGradient(w / 2, h * 0.36, s * 0.5, w / 2, h * 0.36, s * 6);
    floor.addColorStop(0, `rgb(${150 * l + 16},${92 * l + 12},${48 * l + 12})`);
    floor.addColorStop(0.45, `rgb(${66 * l + 14},${42 * l + 11},${26 * l + 11})`);
    floor.addColorStop(1, 'rgb(15,11,10)');
    g.fillStyle = floor;
    g.fillRect(0, foot, w, h - foot);
    g.fillStyle = 'rgba(6,3,2,0.55)';
    g.fillRect(0, foot - s * 0.05, w, s * 0.1);
    // Posts, and the beam they carry.
    for (let i = -4; i <= 4; i++) {
      const x = w / 2 + (i + 0.5) * s * 2.6;
      if (x < -s || x > w + s) continue;
      g.fillStyle = `rgba(20,11,7,0.94)`;
      g.fillRect(x - s * 0.11, 0, s * 0.22, foot);
      g.fillStyle = `rgba(255,170,90,${0.12 * l})`;
      g.fillRect(x + (i < 0 ? s * 0.05 : -s * 0.11), 0, s * 0.05, foot);
    }
    g.fillStyle = 'rgba(16,9,6,0.96)';
    g.fillRect(0, foot - s * 2.55, w, s * 0.2);
    // The peg.
    const px = w / 2 - s * 1.95;
    g.fillStyle = `rgb(${120 * l + 30},${86 * l + 22},${54 * l + 18})`;
    g.fillRect(px, foot - s * 1.72, s * 0.24, s * 0.07);
    this.blob(px + s * 0.25, foot - s * 1.7, s * 0.05, s * 0.06, `rgb(${150 * l + 30},${108 * l + 24},${70 * l + 20})`);
  }

  private plank(x: number, y: number, wide: number, s: number): void {
    const { g } = this;
    const c = this.lit([124, 84, 52], 0, this.focus.y - 1.4);
    g.fillStyle = 'rgba(4,2,2,0.45)';
    g.fillRect(x, y + s * 0.1, wide, s * 0.3);
    g.fillStyle = c;
    g.fillRect(x, y, wide, s * 0.13);
    for (const k of [0.03, 0.5, 0.95]) g.fillRect(x + wide * k, y, s * 0.1, s * 0.34);
  }

  private chair(p: Point, s: number): void {
    const { g } = this;
    const x = this.sx(p.x);
    const y = this.sy(p.y);
    const wood = this.lit([112, 76, 48], p.x, p.y);
    const shade = this.lit([64, 42, 28], p.x, p.y);
    this.blob(x, y, s * 0.4, s * 0.12, 'rgba(4,2,2,0.45)');
    g.fillStyle = shade;
    for (const k of [-0.27, 0.2]) g.fillRect(x + s * k, y - s * 0.36, s * 0.07, s * 0.36);
    g.fillStyle = wood;
    g.fillRect(x - s * 0.3, y - s * 0.43, s * 0.6, s * 0.11);
    // Its back is to whoever looks in from here.
    for (const k of [-0.3, -0.035, 0.23]) g.fillRect(x + s * k, y - s * 1.08, s * 0.07, s * 0.68);
    g.beginPath();
    g.roundRect(x - s * 0.34, y - s * 1.18, s * 0.68, s * 0.17, s * 0.06);
    g.fill();
  }

  /** The lower half of someone sitting is folded away. */
  private seated(p: Point, s: number, f: () => void): void {
    const { g } = this;
    const y = this.sy(p.y);
    this.blob(this.sx(p.x), y, s * 0.36, s * 0.12, 'rgba(4,2,2,0.4)');
    g.save();
    g.beginPath();
    g.rect(this.sx(p.x) - s * 2, y - s * 3, s * 4, s * 3.06);
    g.clip();
    g.translate(0, s * 0.27);
    f();
    g.restore();
  }

  private sleeper(p: Point, i: number): void {
    const s = this.v.s;
    const c: RGB = [[88, 78, 92], [74, 84, 92], [96, 80, 66], [70, 76, 70], [92, 74, 74]][i % 5] as unknown as RGB;
    this.blob(this.sx(p.x), this.sy(p.y), s * 0.52, s * 0.17, this.lit(c, p.x, p.y));
    this.blob(this.sx(p.x) + (i % 2 ? -1 : 1) * s * 0.5, this.sy(p.y) - s * 0.02, s * 0.13, s * 0.12, this.lit([206, 176, 152], p.x, p.y));
  }

  private bowl(x: number, y: number, s: number, full: boolean): void {
    const px = this.sx(x);
    const py = this.sy(y) - s * (full ? 0.1 : 0.34);
    this.blob(px, py, s * 0.17, s * 0.1, this.lit([188, 150, 106], x, y));
    this.blob(px, py - s * 0.035, s * 0.13, s * 0.055, this.lit(full ? [232, 206, 150] : [92, 66, 46], x, y));
  }

  /** A long fire down the middle of the hall, between stones. */
  private hearth(p: Point, s: number, flicker: number): void {
    const { g, t } = this;
    const x = this.sx(p.x);
    const y = this.sy(p.y);
    const k = this.glow;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(x, y - s * 0.2, 0, x, y - s * 0.2, s * 3.6);
    halo.addColorStop(0, `rgba(255,150,60,${0.34 * k * flicker})`);
    halo.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = halo;
    g.fillRect(x - s * 3.6, y - s * 3.8, s * 7.2, s * 7.2);
    g.restore();
    this.blob(x, y, s * 1.6, s * 0.3, 'rgba(12,7,6,0.95)');
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      this.blob(x + Math.cos(a) * s * 1.6, y + Math.sin(a) * s * 0.3, s * 0.13, s * 0.09, `rgb(${70 + 40 * k},${58 + 22 * k},${54 + 8 * k})`);
    }
    this.blob(x, y, s * 1.35, s * 0.17, `rgba(255,${84 + 40 * k},30,${0.35 + 0.4 * k})`);
    // Logs, fewer of them as the evening goes.
    g.lineCap = 'round';
    g.strokeStyle = '#2a1811';
    g.lineWidth = s * 0.15;
    for (let i = 0; i < Math.round(1 + 4 * k); i++) {
      const lx = x + (i - 2) * s * 0.42;
      g.beginPath();
      g.moveTo(lx - s * 0.3, y + s * 0.06);
      g.lineTo(lx + s * 0.34, y - s * 0.08);
      g.stroke();
    }
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 15; i++) {
      const out = Math.abs(i - 7) / 7;
      const fx = x + (i - 7) * s * 0.155 + Math.sin(i * 5.1) * s * 0.05;
      const tall = s * (0.25 + 0.8 * k) * (0.5 + 0.28 * Math.sin(i * 2.7) + 0.22 * Math.sin(t * (4 + (i % 4)) + i * 2.1)) * (1 - 0.55 * out * out);
      const wide = s * 0.21;
      const sway = Math.sin(t * 3.1 + i * 1.3) * s * 0.09;
      const c = g.createLinearGradient(0, y, 0, y - tall);
      c.addColorStop(0, `rgba(255,190,96,${0.42 * k + 0.08})`);
      c.addColorStop(0.5, `rgba(255,122,36,${0.34 * k + 0.06})`);
      c.addColorStop(1, 'rgba(220,50,20,0)');
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(fx - wide, y);
      g.bezierCurveTo(fx - wide * 1.25, y - tall * 0.45, fx - wide * 0.1 + sway, y - tall * 0.55, fx + sway, y - tall);
      g.bezierCurveTo(fx + wide * 0.35 + sway, y - tall * 0.55, fx + wide * 1.25, y - tall * 0.45, fx + wide, y);
      g.fill();
    }
    g.restore();
  }
}
