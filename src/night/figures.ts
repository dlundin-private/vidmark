import { TAU, type G, type RGB, type Standing } from '../look/brush';
import { Figures } from '../look/figures';
import type { Scene, View } from '../look/scene';
import { HOME_Y, HOUSES, type Ev, type Night, type Spell, TUNE, type Wolf } from './sim';
import { PEOPLE, type Who } from './village';

// One Night's own figures: who everyone is, where the village stands, aiming,
// and what Signe knows. How a person or a wolf is drawn is in src/look.

export interface Aim {
  spell: Spell;
  x: number;
  y: number;
}

const hyp = Math.hypot;

export class NightFigures extends Figures {
  private stride = 0;
  private liljaStride = 0;
  private call = 0;
  private n!: Night;
  /** Who is in the village, and who has nobody left inside. */
  people = new Map<Who, { blank: boolean }>();
  /** Seconds left of someone walking beside her. */
  ghost = 0;

  override reset(): void {
    super.reset();
    this.call = 0;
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

  draw(g: G, n: Night, scene: Scene, v: View, w: number, h: number, dt: number, t: number, storm: number, aim: Aim | null): void {
    this.begin(g, scene, v, w, h, t);
    this.n = n;
    const s = n.signe;
    this.stride += hyp(s.vx, s.vy) * dt * 2.7;
    this.liljaStride += hyp(n.lilja.vx, n.lilja.vy) * dt * 3.6;
    this.call = Math.max(0, this.call - dt);

    this.drawPaths();
    if (aim) this.drawAim(aim);
    // The shame: she has run from things all her life, and knows what they are about to do.
    if (n.kept.has('shame')) for (const wolf of n.wolves) if (wolf.state === 'tell') this.drawTell(wolf);
    this.drawRings(dt);

    const list: Standing[] = [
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
    this.stand(list);

    this.drawBits(dt);
    this.drawSnow(dt, storm);
    this.drawSenses();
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

  private addVillage(list: Standing[]): void {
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
}
