import type { Beat, Picture } from '../../content/data/cinematics';
import { TAU, type G, type RGB } from '../look/brush';
import { Cast } from '../look/cast';
import type { Fire, Point, Scene, Sky } from '../look/scene';

// The pictures of the films, painted with the same people, houses and trees as
// the game, but seen from the ground, with a sky over them. Every picture fills
// whatever screen it is given: the words cover the lowest third.

const NIGHT: Sky = [0.64, 0.73, 0.9, 0.72];
const DAWN: Sky = [1.06, 0.92, 0.92, 0.94];
const DAY: Sky = [0.96, 0.98, 1.04, 0.94];

const rgb = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** The same row of numbers every frame. */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Pictures extends Cast {
  private readonly focus: Point = { x: 0, y: 0 };
  private fires: Fire[] = [];
  /** She still has the red coat. */
  coated = true;
  /** How much light there is left in Kronvall. */
  lamps = 1;
  /** For the jetty in spring: whether somebody sits beside her; null if she isn't there herself. */
  beside: boolean | null = false;
  /** How the field on Gråslätten was left, and who sits by the fire there. */
  field: NonNullable<Beat['field']> = 'held';
  byFire: NonNullable<Beat['fire']> = { ansgar: 'himself', guest: false };
  /** The size things are measured in: about a tenth of the screen's short side. */
  private u = 1;

  paint(g: G, picture: Picture, w: number, h: number, dt: number, t: number): void {
    this.u = Math.min(w, h * 0.8) / 10;
    this.fires = [];
    const scene: Scene = { w: 1, h: 1, ground: [1], ice: [2], stress: [0], glow: [0], focus: this.focus, fires: this.fires, spring: picture === 'springLake' };
    this.sky = NIGHT;
    this.begin(g, scene, { camX: 0, camY: 0, s: this.u, ys: 0.76 }, w, h, t);
    // Every picture drifts very slowly closer.
    const zoom = 1 + 0.05 * (1 - Math.exp(-t / 14));
    g.save();
    g.translate(w / 2, h * 0.45);
    g.scale(zoom, zoom);
    g.translate(-w / 2, -h * 0.45);
    if (picture !== 'hallLeft' && picture !== 'throne') this[picture](dt); // the halls draw themselves (hall.ts, throne.ts)
    g.restore();
    const foot = g.createLinearGradient(0, h * 0.56, 0, h);
    foot.addColorStop(0, 'rgba(3,6,11,0)');
    foot.addColorStop(0.4, 'rgba(3,6,11,0.72)');
    foot.addColorStop(1, 'rgba(3,6,11,0.95)');
    g.fillStyle = foot;
    g.fillRect(0, h * 0.56, w, h * 0.44);
  }

  // --- Setting a scene ------------------------------------------------------------------------

  /** Draws something with its feet at a point on the screen, at its own size: near things are larger. */
  private near(px: number, py: number, size: number, f: (x: number, y: number) => void): void {
    const was = this.v;
    const s = this.u * size;
    this.v = { camX: 0, camY: 0, s, ys: 0.76 };
    const x = (px - this.w / 2) / s;
    const y = (py - this.h / 2) / (s * 0.76);
    Object.assign(this.focus, { x, y });
    f(x, y);
    this.v = was;
  }

  private wash(top: RGB, bottom: RGB, y0: number, y1: number): void {
    const { g, w } = this;
    const k = g.createLinearGradient(0, y0, 0, y1);
    k.addColorStop(0, rgb(top));
    k.addColorStop(1, rgb(bottom));
    g.fillStyle = k;
    g.fillRect(-w * 0.1, y0 - (y0 <= 0 ? this.h * 0.1 : 0), w * 1.2, y1 - y0 + (y0 <= 0 ? this.h * 0.1 : 0));
  }

  private stars(count: number, to: number): void {
    const { g, w, t } = this;
    const r = dice(7);
    for (let i = 0; i < count; i++) {
      const x = r() * w;
      const y = r() ** 1.3 * to;
      const size = 0.6 + r() * 1.3;
      g.fillStyle = `rgba(226,236,255,${(0.35 + r() * 0.55) * (0.75 + 0.25 * Math.sin(t * 1.7 + i * 1.9))})`;
      g.fillRect(x, y, size, size);
    }
  }

  private halo(x: number, y: number, r: number, c: RGB, a: number): void {
    const { g } = this;
    const k = g.createRadialGradient(x, y, 0, x, y, r);
    k.addColorStop(0, rgb(c, a));
    k.addColorStop(1, rgb(c, 0));
    g.fillStyle = k;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  private moon(x: number, y: number): void {
    const { u } = this;
    this.halo(x, y, u * 3.4, [190, 214, 250], 0.32);
    this.blob(x, y, u * 0.5, u * 0.5, '#eef4fb');
    this.blob(x - u * 0.12, y - u * 0.08, u * 0.1, u * 0.08, 'rgba(180,196,220,0.5)');
    this.blob(x + u * 0.15, y + u * 0.14, u * 0.14, u * 0.1, 'rgba(180,196,220,0.4)');
  }

  /** Light moving over the sky, as it does up there. */
  private aurora(to: number): void {
    const { g, w, t } = this;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 2; band++) {
      for (let i = 0; i <= 46; i++) {
        const k = i / 46;
        const x = k * w * 1.1 - w * 0.05;
        const y = to * (0.42 + band * 0.16 + 0.13 * Math.sin(k * 5 + t * 0.16 + band * 2) + 0.05 * Math.sin(k * 13 - t * 0.3));
        const tall = to * (0.26 + 0.12 * Math.sin(k * 9 + t * 0.4 + band));
        const a = 0.085 * (0.55 + 0.45 * Math.sin(k * 21 + t * 0.7 + band * 4)) * Math.sin(Math.PI * k);
        const c = g.createLinearGradient(0, y - tall, 0, y);
        c.addColorStop(0, 'rgba(90,120,220,0)');
        c.addColorStop(0.7, `rgba(70,220,180,${Math.max(0, a)})`);
        c.addColorStop(1, 'rgba(120,255,200,0)');
        g.fillStyle = c;
        g.fillRect(x - w * 0.02, y - tall, w * 0.04, tall);
      }
    }
    g.restore();
  }

  /** A line of mountains along the horizon. */
  private ridge(y: number, height: number, seed: number, c: RGB, snow: RGB | null): void {
    const { g, w } = this;
    const r = dice(seed);
    const n = Math.max(5, Math.round(w / (height * 1.15)));
    const points: Point[] = [];
    for (let i = 0; i <= n * 2; i++) points.push({ x: (i / (n * 2)) * w * 1.2 - w * 0.1 + (r() - 0.5) * height * 0.25, y: y - (i % 2 ? height * (0.62 + r() * 0.38) : height * (0.16 + r() * 0.24)) });
    g.fillStyle = rgb(c);
    g.beginPath();
    g.moveTo(-w * 0.1, y + 2);
    for (const p of points) g.lineTo(p.x, p.y);
    g.lineTo(w * 1.1, y + 2);
    g.fill();
    if (!snow) return;
    g.fillStyle = rgb(snow);
    points.forEach((p, i) => {
      const a = points[i - 1];
      const b = points[i + 1];
      if (!(i % 2) || !a || !b) return;
      const on = (q: Point, k: number) => [p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k] as const;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(...on(a, 0.5));
      g.lineTo(p.x - height * 0.06, p.y + (a.y - p.y) * 0.34);
      g.lineTo(p.x + height * 0.05, p.y + (b.y - p.y) * 0.5);
      g.lineTo(...on(b, 0.34));
      g.fill();
    });
  }

  /** A lake frozen to the horizon, seen from its edge. */
  private lake(y: number, far: RGB, nearby: RGB, line: RGB): void {
    const { g, w, h } = this;
    this.wash(far, nearby, y, h * 1.05);
    const r = dice(23);
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const k = r() ** 1.7;
      const py = y + 3 + k * (h - y);
      const px = r() * w;
      const len = w * (0.05 + k * 0.22);
      g.strokeStyle = rgb(line, 0.12 + r() * 0.22);
      g.lineWidth = 0.6 + k * 2.2;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px + len * 0.5, py + (r() - 0.5) * 16 * k);
      g.lineTo(px + len, py + (r() - 0.5) * 34 * k);
      g.stroke();
    }
  }

  private smoke(x: number, y: number, size: number, seed: number): void {
    for (let i = 0; i < 9; i++) {
      const p = (this.t / 6 + i / 9 + seed) % 1;
      this.blob(x + Math.sin(p * 5 + i) * size * 0.3 + p * size * 1.3, y - p * size * 3.2, size * (0.16 + p * 0.42), size * (0.14 + p * 0.34), `rgba(196,206,222,${0.22 * (1 - p) * Math.min(1, p * 6)})`);
    }
  }

  /** The inside of a house at night: boards, floor, and what little light there is. */
  private room(warm: number): number {
    const { g, w, h, u } = this;
    const floor = h * 0.54;
    this.wash([30 + 22 * warm, 26 + 12 * warm, 30], [46 + 34 * warm, 36 + 16 * warm, 34], 0, floor);
    g.strokeStyle = 'rgba(8,8,12,0.4)';
    g.lineWidth = Math.max(1, u * 0.04);
    for (let y = floor - u * 0.75; y > -u; y -= u * 0.75) {
      g.beginPath();
      g.moveTo(-u, y);
      g.lineTo(w + u, y + Math.sin(y) * 2);
      g.stroke();
    }
    this.wash([40 + 26 * warm, 30 + 14 * warm, 28], [20, 16, 18], floor, h * 1.05);
    g.strokeStyle = 'rgba(8,8,12,0.35)';
    for (let i = -8; i <= 8; i++) {
      g.beginPath();
      g.moveTo(w / 2 + i * u * 1.1, floor);
      g.lineTo(w / 2 + i * u * 2.6, h);
      g.stroke();
    }
    return floor;
  }

  /** A window with the night in it, and its light on the floor. */
  private pane(x: number, y: number, size: number, c: RGB): void {
    const { g } = this;
    this.halo(x, y, size * 2.6, c, 0.2);
    g.fillStyle = rgb(c, 0.9);
    g.fillRect(x - size * 0.5, y - size * 0.6, size, size * 1.2);
    g.strokeStyle = '#1a1412';
    g.lineWidth = size * 0.1;
    g.strokeRect(x - size * 0.5, y - size * 0.6, size, size * 1.2);
    g.beginPath();
    g.moveTo(x, y - size * 0.6);
    g.lineTo(x, y + size * 0.6);
    g.moveTo(x - size * 0.5, y);
    g.lineTo(x + size * 0.5, y);
    g.stroke();
  }

  private facing(x: number, y: number, face: number, vx = 0, vy = 0) {
    return { x, y, vx, vy, face };
  }

  // --- The intro --------------------------------------------------------------------------------

  protected nightLake(dt: number): void {
    const { w, h, u } = this;
    const y = h * 0.44;
    this.wash([5, 9, 24], [30, 52, 88], 0, y);
    this.stars(150, y);
    this.aurora(y);
    this.moon(w * 0.78, h * 0.13);
    this.ridge(y, u * 1.7, 3, [22, 34, 58], [96, 122, 162]);
    this.ridge(y + 2, u * 0.7, 5, [14, 24, 42], null);
    this.lake(y, [104, 142, 178], [26, 52, 84], [200, 230, 250]);
    // The ice road, marked out into the dark.
    for (let i = 7; i >= 0; i--) {
      const k = 1 / (1 + i * 0.75);
      for (const side of [-1, 1]) this.near(w / 2 + side * w * 0.3 * k + (1 - k) * w * 0.1, y + h * 0.3 * k ** 1.3, 0.35 + k * 1.7, (x, wy) => this.drawMarker(x, wy));
    }
    this.drawSnow(dt, 0.05);
  }

  protected village(dt: number): void {
    const { g, w, h, u } = this;
    const y = h * 0.36;
    this.wash([8, 14, 32], [44, 62, 98], 0, y);
    this.stars(70, y);
    this.ridge(y, u * 1.5, 9, [26, 38, 62], [104, 126, 162]);
    this.lake(y, [110, 146, 178], [70, 104, 140], [210, 232, 248]);
    // The shore.
    g.fillStyle = 'rgb(168,186,214)';
    g.beginPath();
    g.moveTo(-u, h * 0.445);
    g.quadraticCurveTo(w * 0.3, h * 0.4, w * 0.62, h * 0.43);
    g.quadraticCurveTo(w * 0.85, h * 0.45, w + u, h * 0.415);
    g.lineTo(w + u, h + u);
    g.lineTo(-u, h + u);
    g.fill();
    for (const [px, py, s] of [[0.03, 0.44, 0.9], [0.93, 0.435, 0.95], [0.985, 0.45, 1.2], [0.4, 0.435, 0.6]] as const) this.near(w * px, h * py, s, (x, wy) => this.drawSpruce(x, wy, 1.5));
    const house = (px: number, py: number, s: number, hue: RGB, lamp: boolean, seed: number) => {
      this.near(px, py, s, (x, wy) => this.drawHouse(x, wy, 2, lamp, hue));
      this.smoke(px + u * s * 0.9, py - u * s * 2.9, u * s * 0.5, seed);
    };
    house(w * 0.2, h * 0.475, 0.52, [96, 78, 66], true, 0.1);
    house(w * 0.8, h * 0.505, 0.68, [128, 52, 44], true, 0.4);
    house(w * 0.42, h * 0.6, 1.05, [132, 48, 40], true, 0.7);
    // The Reeve, with his book, and those who stand and wait for it.
    this.near(w * 0.77, h * 0.635, 1.05, (x, wy) => this.villager('olle', this.facing(x, wy, Math.PI), 0, false));
    this.near(w * 0.62, h * 0.645, 1.05, (x, wy) => this.villager('torvald', this.facing(x, wy, 0), 0, false));
    this.near(w * 0.89, h * 0.67, 1.1, (x, wy) => this.villager('gerda', this.facing(x, wy, Math.PI), 0, false));
    this.drawSnow(dt, 0.1);
  }

  protected girlOnIce(dt: number): void {
    const { g, w, h, u, t } = this;
    const y = h * 0.34;
    this.wash([9, 15, 36], [58, 78, 122], 0, y);
    this.stars(80, y);
    this.moon(w * 0.22, h * 0.12);
    this.ridge(y, u * 1.3, 13, [28, 42, 70], [110, 134, 172]);
    this.lake(y, [126, 164, 196], [44, 78, 114], [214, 236, 250]);
    this.near(w * 0.02, h * 0.5, 1.5, (x, wy) => this.drawJetty(x - 2, wy - 0.4, x + 1.7, wy + 0.5));
    // From the jetty to the reeds, and back.
    const phase = t * 0.55;
    const px = w * (0.5 - 0.3 * Math.cos(phase));
    const v = Math.sin(phase) * 5;
    const py = h * 0.53 + Math.sin(phase * 2) * h * 0.014;
    g.strokeStyle = 'rgba(235,246,255,0.5)';
    g.lineWidth = u * 0.05;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= 22; i++) {
      const q = phase - i * 0.055;
      g.lineTo(w * (0.5 - 0.3 * Math.cos(q)), h * 0.53 + Math.sin(q * 2) * h * 0.014);
    }
    g.stroke();
    this.near(px, py, 1.9, (x, wy) => {
      if (Math.abs(v) > 3 && Math.random() < 0.3) this.spray(x, wy, 1, [225, 240, 252], { up: 1, out: 0.8, life: 0.4, size: 0.05 });
      this.lilja(this.facing(x, wy, v > 0 ? 0.5 : Math.PI - 0.5, v, 0), 0, { known: true, hollow: false, water: false, cold: false });
      this.drawBits(dt);
    });
    for (let i = 0; i < 6; i++) this.near(w * (0.86 + i * 0.035), h * (0.5 + (i % 3) * 0.03), 1.6 + (i % 2) * 0.4, (x, wy) => this.drawReeds(x, wy, i * 3));
    this.drawSnow(dt, 0.05);
  }

  protected coatByDoor(): void {
    const { g, w, h, u, t } = this;
    const floor = this.room(0.12);
    this.pane(w * 0.2, h * 0.2, u * 1.6, [112, 146, 196]);
    // The moon's square on the floor.
    g.fillStyle = 'rgba(140,176,224,0.1)';
    g.beginPath();
    g.moveTo(w * 0.24, floor);
    g.lineTo(w * 0.24 + u * 1.9, floor);
    g.lineTo(w * 0.36 + u * 3, floor + u * 2);
    g.lineTo(w * 0.36, floor + u * 2);
    g.fill();
    // The door, and the light under it.
    const dx = w * 0.5 + u * 1.7;
    g.fillStyle = '#2e211b';
    g.fillRect(dx, floor - u * 4.6, u * 2.5, u * 4.6);
    g.strokeStyle = '#171010';
    g.lineWidth = u * 0.07;
    for (let i = 0; i <= 4; i++) {
      g.beginPath();
      g.moveTo(dx + i * u * 0.625, floor - u * 4.6);
      g.lineTo(dx + i * u * 0.625, floor);
      g.stroke();
    }
    this.blob(dx + u * 0.3, floor - u * 2.2, u * 0.1, u * 0.1, '#8a7a5a');
    this.halo(dx + u * 1.25, floor, u * 1.7, [255, 180, 90], 0.3 + 0.05 * Math.sin(t * 3));
    g.fillStyle = 'rgba(255,196,110,0.9)';
    g.fillRect(dx + u * 0.08, floor - u * 0.05, u * 2.34, u * 0.06);
    this.coat(w * 0.5 - u * 0.1, floor - u * 3.7, 1);
  }

  /** The red coat, on its peg. */
  private coat(x: number, y: number, light: number): void {
    const { g, u, t } = this;
    const sway = Math.sin(t * 0.8) * u * 0.03;
    this.blob(x + u * 0.25, y + u * 1.5, u * 0.95, u * 1.6, 'rgba(4,4,8,0.35)');
    g.fillStyle = '#6b4c34';
    g.fillRect(x - u * 0.09, y - u * 0.2, u * 0.18, u * 0.32);
    const c = g.createLinearGradient(x - u, 0, x + u, 0);
    c.addColorStop(0, `rgb(${178 * light},${40 * light},${34 * light})`);
    c.addColorStop(0.5, `rgb(${150 * light},${30 * light},${28 * light})`);
    c.addColorStop(1, `rgb(${84 * light},${16 * light},${20 * light})`);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - u * 0.2, y);
    g.quadraticCurveTo(x - u * 0.75, y + u * 0.3, x - u * 0.8, y + u * 1.6);
    g.lineTo(x - u * 0.62, y + u * 1.75);
    g.lineTo(x - u * 0.82 + sway, y + u * 3);
    g.quadraticCurveTo(x + sway, y + u * 3.22, x + u * 0.82 + sway, y + u * 3);
    g.lineTo(x + u * 0.62, y + u * 1.75);
    g.lineTo(x + u * 0.8, y + u * 1.6);
    g.quadraticCurveTo(x + u * 0.75, y + u * 0.3, x + u * 0.2, y);
    g.fill();
    g.strokeStyle = 'rgba(30,6,10,0.6)';
    g.lineWidth = u * 0.045;
    g.beginPath();
    g.moveTo(x, y + u * 0.4);
    g.lineTo(x + sway, y + u * 3.1);
    g.moveTo(x - u * 0.55, y + u * 0.7);
    g.lineTo(x - u * 0.6, y + u * 1.75);
    g.moveTo(x + u * 0.55, y + u * 0.7);
    g.lineTo(x + u * 0.6, y + u * 1.75);
    g.stroke();
    // The hood, empty.
    this.blob(x, y + u * 0.16, u * 0.42, u * 0.36, `rgb(${120 * light},${22 * light},${24 * light})`);
    this.blob(x, y + u * 0.22, u * 0.27, u * 0.22, '#1a0a0e');
  }

  protected waking(): void {
    const { g, w, h, u, t } = this;
    const light = Math.min(1, t / 4);
    const floor = this.room(0.35 * light);
    this.sky = [0.9, 0.86, 0.98, 0.25 + 0.6 * light];
    this.pane(w * 0.5 + u * 2.9, h * 0.2, u * 1.6, [104, 138, 190]);
    this.bed(w * 0.5 - u * 2.4, floor + u * 0.7, false);
    this.near(w * 0.5 + u * 0.7, floor + u * 1.1, 3, (x, y) => this.signe(this.facing(x, y, -0.15), 0, { coat: false, water: false, cold: false }));
    g.fillStyle = `rgba(3,6,11,${0.85 * (1 - light)})`;
    g.fillRect(-u, -u, w + u * 2, h + u * 2);
  }

  private bed(x: number, y: number, thrown: boolean): void {
    const { g, u } = this;
    this.blob(x, y, u * 2, u * 0.3, 'rgba(4,4,8,0.5)');
    g.fillStyle = '#4c3527';
    g.fillRect(x - u * 2, y - u * 1.7, u * 0.25, u * 1.7);
    g.fillRect(x + u * 1.75, y - u * 1.1, u * 0.25, u * 1.1);
    g.fillRect(x - u * 1.9, y - u * 0.75, u * 3.8, u * 0.4);
    g.fillStyle = '#b9b3a8';
    g.fillRect(x - u * 1.75, y - u * 1.02, u * 3.5, u * 0.32);
    this.blob(x - u * 1.2, y - u * 1.1, u * 0.5, u * 0.22, '#d6d2c8');
    g.fillStyle = thrown ? '#9a5a2c' : '#4d5f78';
    g.beginPath();
    if (thrown) {
      g.moveTo(x + u * 0.3, y - u * 1.02);
      g.quadraticCurveTo(x + u * 0.7, y - u * 1.75, x + u * 1.2, y - u * 1.3);
      g.quadraticCurveTo(x + u * 1.6, y - u * 1.5, x + u * 1.75, y - u * 1);
      g.lineTo(x + u * 1.75, y - u * 0.3);
      g.quadraticCurveTo(x + u * 1.1, y - u * 0.1, x + u * 0.8, y - u * 0.5);
    } else {
      g.moveTo(x - u * 0.6, y - u * 1.05);
      g.quadraticCurveTo(x + u * 0.6, y - u * 1.35, x + u * 1.75, y - u * 1.05);
      g.lineTo(x + u * 1.75, y - u * 0.45);
      g.lineTo(x - u * 0.4, y - u * 0.45);
    }
    g.fill();
  }

  // --- The end of chapter 1 ----------------------------------------------------------------------

  protected dawnRoad(dt: number): void {
    const { g, w, h, u, t } = this;
    this.sky = DAWN;
    const y = h * 0.4;
    this.wash([70, 84, 128], [246, 190, 168], 0, y);
    this.halo(w * 0.7, y, u * 5, [255, 214, 170], 0.5);
    this.ridge(y, u * 1.8, 21, [112, 116, 152], [238, 214, 214]);
    this.lake(y, [226, 204, 208], [126, 158, 190], [255, 246, 240]);
    // The runners of a sled, going north.
    for (const side of [-1, 1]) {
      g.strokeStyle = 'rgba(74,92,124,0.7)';
      g.lineWidth = u * 0.07;
      g.beginPath();
      g.moveTo(w * 0.52 + side * u * 1.1, h * 0.78);
      g.quadraticCurveTo(w * 0.5 + side * u * 0.25, h * 0.52, w * 0.56, y + 2);
      g.stroke();
    }
    for (let i = 5; i >= 0; i--) {
      const k = 1 / (1 + i * 0.8);
      for (const side of [-1, 1]) this.near(w * 0.52 + side * w * 0.36 * k + (1 - k) * w * 0.045, y + h * 0.27 * k ** 1.3, 0.3 + k * 1.5, (x, wy) => this.drawMarker(x, wy));
    }
    this.near(w * 0.562, y + 4 - Math.min(3, t * 0.2), 0.16, (x, wy) => this.drawSled(x, wy));
    this.drawSnow(dt, 0.04);
  }

  protected emptyBed(): void {
    const { g, w, h, u, t } = this;
    const floor = this.room(0.5);
    this.pane(w * 0.5 - u * 2.6, h * 0.2, u * 1.6, [196, 182, 200]);
    this.bed(w * 0.5 - u * 2.1, floor + u * 0.8, true);
    // The stove, and what hangs over it to dry.
    const x = w * 0.5 + u * 2.8;
    g.fillStyle = '#23252c';
    g.fillRect(x - u * 0.2, -u, u * 0.4, floor);
    g.fillRect(x - u * 1.1, floor - u * 2.1, u * 2.2, u * 2.4);
    g.fillStyle = '#33363f';
    g.fillRect(x - u * 1.25, floor - u * 2.25, u * 2.5, u * 0.25);
    const glow = 0.75 + 0.2 * Math.sin(t * 4) * Math.sin(t * 1.3);
    this.halo(x, floor - u * 0.8, u * 3.4, [255, 130, 50], 0.34 * glow);
    g.fillStyle = `rgba(255,140,56,${glow})`;
    g.fillRect(x - u * 0.6, floor - u * 1.2, u * 1.2, u * 0.6);
    g.strokeStyle = '#8a7358';
    g.lineWidth = u * 0.04;
    g.beginPath();
    g.moveTo(x - u * 1.7, floor - u * 3.6);
    g.quadraticCurveTo(x - u * 0.2, floor - u * 3.35, x + u * 1.7, floor - u * 3.7);
    g.stroke();
    for (const k of [-0.75, -0.1]) {
      const mx = x + k * u;
      const my = floor - u * 3.42;
      g.save();
      g.translate(mx, my);
      g.rotate(Math.sin(t * 1.1 + k * 5) * 0.05);
      g.fillStyle = '#f08a28';
      g.beginPath();
      g.roundRect(-u * 0.19, u * 0.1, u * 0.38, u * 0.62, u * 0.18);
      g.fill();
      this.blob(u * 0.22, u * 0.36, u * 0.1, u * 0.16, '#f08a28');
      g.fillStyle = '#fad050';
      g.fillRect(-u * 0.2, 0, u * 0.4, u * 0.16);
      g.restore();
    }
  }

  protected ledger(): void {
    const { g, w, h, u } = this;
    this.wash([22, 17, 16], [40, 28, 22], 0, h * 1.05);
    this.halo(w * 0.5, h * 0.24, u * 6, [255, 180, 96], 0.26);
    // The open journal; what she has burned has left its mark on it.
    const y = h * 0.09;
    const pw = Math.min(u * 4.2, w * 0.43);
    const ph = u * 5.2;
    this.blob(w / 2, y + ph, pw * 1.15, u * 0.5, 'rgba(4,3,4,0.6)');
    g.fillStyle = '#5a2f22';
    g.fillRect(w / 2 - pw - u * 0.16, y - u * 0.14, pw * 2 + u * 0.32, ph + u * 0.3);
    for (const side of [-1, 1]) {
      const c = g.createLinearGradient(w / 2, 0, w / 2 + side * pw, 0);
      c.addColorStop(0, '#b8a888');
      c.addColorStop(0.16, '#e2d6bb');
      c.addColorStop(1, '#efe6d0');
      g.fillStyle = c;
      g.fillRect(side < 0 ? w / 2 - pw : w / 2, y, pw, ph);
      const r = dice(side + 9);
      g.strokeStyle = 'rgba(66,50,44,0.5)';
      g.lineWidth = Math.max(1, u * 0.04);
      for (let i = 0; i < 10; i++) {
        const ly = y + u * (0.7 + i * 0.42);
        const x0 = (side < 0 ? w / 2 - pw : w / 2) + pw * 0.12;
        const end = x0 + pw * (i % 4 === 3 ? 0.34 : 0.62 + r() * 0.14);
        g.beginPath();
        for (let x = x0; x < end; x += u * 0.1) g.lineTo(x, ly + (r() - 0.5) * u * 0.13);
        g.stroke();
      }
    }
  }

  protected warmPoint(): void {
    const { g, w, h, u, t } = this;
    g.fillStyle = '#04070c';
    g.fillRect(-u, -u, w + u * 2, h + u * 2);
    const breath = 0.75 + 0.25 * Math.sin(t * 1.1);
    const y = h * 0.34;
    const grown = Math.min(1, t / 3);
    this.halo(w / 2, y, u * 5 * grown + 1, [255, 150, 70], 0.3 * breath);
    this.halo(w / 2, y, u * 1.7 * grown + 1, [255, 206, 130], 0.75 * breath);
    this.blob(w / 2, y, u * 0.13 * grown, u * 0.13 * grown, '#fff2d6');
    // Drawn in toward it, from the dark.
    const r = dice(4);
    for (let i = 0; i < 40; i++) {
      const p = (r() + t * 0.09) % 1;
      const a = r() * TAU + p * 1.4;
      const d = u * 5.5 * (1 - p);
      const size = u * 0.045 * (0.5 + p);
      this.blob(w / 2 + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, size, size, `rgba(255,196,120,${0.75 * p * grown})`);
    }
  }

  protected northPass(dt: number): void {
    const { g, w, h, u, t } = this;
    this.sky = DAY;
    const y = h * 0.42;
    this.wash([92, 118, 160], [218, 226, 236], 0, y);
    this.ridge(y, u * 3.6, 31, [122, 140, 176], [240, 245, 250]);
    this.ridge(y + u * 0.3, u * 1.7, 33, [92, 110, 146], [222, 232, 242]);
    this.wash([206, 218, 234], [236, 242, 248], y + u * 0.2, h * 1.05);
    // The road, winding up to the pass.
    const road = (k: number) => ({ x: w * (0.5 + 0.15 * Math.sin(k * 7) * (1 - k * 0.8)), y: h * 0.76 - (h * 0.76 - y - u * 0.1) * (1 - (1 - k) ** 1.9), r: u * 0.75 * (1 - k) ** 1.5 + 1 });
    g.fillStyle = 'rgb(172,184,206)';
    for (let i = 0; i <= 130; i++) {
      const p = road(i / 130);
      this.blob(p.x, p.y, p.r, p.r * 0.4, 'rgb(172,184,206)');
    }
    const r = dice(3);
    const trees = Array.from({ length: 26 }, () => ({ x: r(), k: r() })).filter((q) => Math.abs(q.x - 0.5) > 0.22);
    for (const q of trees.sort((a, b) => a.k - b.k)) this.near(q.x * w * 1.1 - w * 0.05, y + u * 0.5 + q.k ** 1.5 * h * 0.3, 0.3 + q.k * 1.1, (x, wy) => this.drawSpruce(x, wy, 1.5, 0.35 * (1 - q.k)));
    const walk = road(0.12 + 0.3 * (1 - Math.exp(-t / 16)));
    this.near(walk.x, walk.y, 0.45 + walk.r / u, (x, wy) => this.signe(this.facing(x, wy, -Math.PI / 2, 0, -2), t * 5, { coat: true, water: false, cold: false }));
    this.drawSnow(dt, 0.12);
  }

  // --- Järnfors ----------------------------------------------------------------------------------

  private gorge(c: RGB, edge: RGB): void {
    const { g, w, h, u } = this;
    for (const side of [-1, 1]) {
      const r = dice(side + 40);
      const out = side < 0 ? -u : w + u;
      const lip = Array.from({ length: 15 }, (_, i) => {
        const y = (i / 14) * h * 1.04;
        return { x: w / 2 - side * -1 * (Math.min(w * 0.36, u * 7) + ((i / 14) * 0.6 + (i % 2) * 0.35 + r() * 0.3) * u), y };
      });
      const fill = g.createLinearGradient(out, 0, lip[0]!.x, 0);
      fill.addColorStop(0, rgb([c[0] * 0.5, c[1] * 0.5, c[2] * 0.55]));
      fill.addColorStop(1, rgb(c));
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(out, -u);
      g.lineTo(lip[0]!.x, -u);
      for (const p of lip) g.lineTo(p.x, p.y);
      g.lineTo(out, h * 1.05);
      g.fill();
      // Snow on its ledges.
      g.strokeStyle = rgb(edge, 0.4);
      g.lineWidth = u * 0.08;
      g.lineCap = 'round';
      for (let i = 1; i < 14; i += 2) {
        const p = lip[i]!;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x + side * u * (0.3 + r() * 0.5), p.y - u * 0.06);
        g.stroke();
      }
    }
  }

  private dam(x0: number, x1: number, top: number, foot: number, c: RGB): void {
    const { g, u } = this;
    const fill = g.createLinearGradient(0, top, 0, foot);
    fill.addColorStop(0, rgb(c));
    fill.addColorStop(1, rgb([c[0] * 0.5, c[1] * 0.52, c[2] * 0.6]));
    g.fillStyle = fill;
    g.fillRect(x0, top, x1 - x0, foot - top);
    g.strokeStyle = 'rgba(20,24,36,0.35)';
    g.lineWidth = Math.max(1, u * 0.03);
    const step = u * 0.42;
    for (let y = top + step, row = 0; y < foot; y += step, row++) {
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      for (let x = x0 + (row % 2) * step; x < x1; x += step * 2) {
        g.moveTo(x, y);
        g.lineTo(x, Math.min(foot, y + step));
      }
      g.stroke();
    }
    g.fillStyle = 'rgb(222,230,242)';
    g.fillRect(x0, top - u * 0.1, x1 - x0, u * 0.13);
  }

  private spillway(x: number, top: number, foot: number): void {
    const { g, u, t } = this;
    g.fillStyle = 'rgba(150,190,220,0.75)';
    g.beginPath();
    g.moveTo(x - u * 0.24, top);
    g.lineTo(x + u * 0.24, top);
    g.lineTo(x + u * 0.42, foot);
    g.lineTo(x - u * 0.42, foot);
    g.fill();
    g.fillStyle = 'rgba(240,248,255,0.7)';
    for (let i = 0; i < 14; i++) {
      const p = (i * 0.37 + t * 0.7) % 1;
      g.fillRect(x + Math.sin(i * 5) * u * (0.2 + p * 0.15), top + p * (foot - top) * 0.9, u * 0.05, (foot - top) * 0.1);
    }
    for (let i = 0; i < 6; i++) this.blob(x + Math.sin(i * 2.4 + t) * u * 0.7, foot - u * 0.05, u * 0.6, u * 0.22, 'rgba(226,238,250,0.16)');
  }

  /** The city on its terraces, from the foot of the dam to the viewer. */
  private city(from: number, to: number, lamps: boolean, under = false): void {
    const { g, w, u, h } = this;
    const half = Math.min(w * 0.36, u * 7) + u * 0.6;
    for (let row = 0; row < 5; row++) {
      const y = from + ((to - from) * (row + 1)) / 5;
      const s = 0.26 + row * 0.07;
      if (!under) {
        g.fillStyle = this.lit([150 + row * 10, 166 + row * 10, 196 + row * 8], 0, 0);
        g.fillRect(w / 2 - half - u, y - (to - from) / 5, half * 2 + u * 2, h);
      }
      const n = Math.max(3, Math.floor((half * 2) / (u * s * 5)));
      for (let i = 0; i < n; i++) {
        const x = w / 2 - half + ((i + 0.5 + (row % 2) * 0.25 - 0.12) * half * 2) / n;
        if (!under && Math.abs(x - w / 2) < u * (0.75 + row * 0.12)) continue;
        const hue: RGB = [[124, 112, 104], [112, 68, 58], [96, 100, 114]][(i * 2 + row) % 3] as unknown as RGB;
        this.near(x, y - u * 0.12 + ((i * 7) % 3) * u * 0.05, s, (wx, wy) => this.drawHouse(wx, wy, 1.9, lamps && (i + row) % 4 !== 0, hue));
        if (under) {
          // Up over the windows.
          const y1 = y + u * 0.2;
          g.fillStyle = `rgb(${132 - row * 9},${107 - row * 8},${84 - row * 6})`;
          g.fillRect(x - u * s * 2.6, y1 - u * s * 1.75, u * s * 5.2, u * s * 2.2);
          g.fillStyle = 'rgba(224,200,168,0.35)';
          g.fillRect(x - u * s * 2.1, y1 - u * s * 1.75, u * s * (3.9 + 0.3 * Math.sin(this.t * 1.4 + i)), Math.max(1, u * 0.03));
        }
        if (lamps && (i + row) % 3 === 0) this.smoke(x + u * s, y - u * s * 2.9, u * s * 0.6, i * 0.3);
      }
    }
  }

  protected gorgeDam(dt: number): void {
    const { w, h, u } = this;
    const top = h * 0.2;
    const foot = h * 0.34;
    this.wash([24, 30, 58], [150, 122, 142], 0, foot);
    this.stars(40, h * 0.16);
    this.ridge(top, u * 1.3, 51, [84, 86, 122], [170, 166, 192]);
    this.dam(0, w, top, foot, [126, 134, 154]);
    this.near(w * 0.5 + u * 1.5, top, 0.8, (x, y) => this.drawStatue(x, y - 0.25));
    this.city(foot, h * 0.68, true);
    this.spillway(w / 2, top + u * 0.4, h * 0.44);
    this.gorge([58, 62, 84], [168, 180, 206]);
    this.drawSnow(dt, 0.15);
  }

  /** Runhem from the road: the poles going away toward it, and a great deal of nothing. */
  protected moorHall(dt: number): void {
    const { g, w, h, u } = this;
    this.sky = DAY;
    const y = h * 0.36;
    this.wash([148, 164, 192], [222, 228, 236], 0, y);
    this.wash([214, 223, 235], [238, 243, 249], y, h * 1.05);
    // One long swell after another.
    for (let i = 0; i < 4; i++) {
      const top = y + h * (0.03 + i * 0.075);
      g.fillStyle = `rgba(178,192,216,${0.5 - i * 0.06})`;
      g.beginPath();
      g.moveTo(-w * 0.1, top + u * 0.5);
      g.bezierCurveTo(w * 0.25, top - u * (0.5 - i * 0.2), w * 0.6, top + u * (0.5 + i * 0.1), w * 1.1, top - u * 0.1);
      g.bezierCurveTo(w * 0.7, top + u * (0.8 + i * 0.1), w * 0.3, top + u * 0.1, -w * 0.1, top + u * 0.5);
      g.fill();
    }
    const houses = [[-3.1, 0.1, 24], [-2.1, 0.32, 21], [2.0, 0.28, 22], [2.9, 0.06, 25], [-1.2, 0.5, 23], [1.35, 0.55, 26]] as const;
    this.near(w / 2, y + u * 0.35, 0.36, (x, wy) => this.drawLonghall(x, wy, 6));
    for (const [dx, dy, seed] of houses) this.near(w / 2 + dx * u, y + (0.2 + dy) * u, 0.3 + dy * 0.12, (x, wy) => this.drawTurfHouse(x, wy, 2, seed));
    const at = (k: number) => ({ x: w * (0.5 + 0.13 * Math.sin(k * 5.2) * (1 - k * 0.7)), y: h * 0.8 - (h * 0.8 - y - u * 0.75) * (1 - (1 - k) ** 1.8), r: (1 - k) ** 1.4 });
    for (let i = 0; i <= 120; i++) {
      const p = at(i / 120);
      this.blob(p.x, p.y, u * 0.6 * p.r + 1, u * 0.22 * p.r + 0.6, 'rgb(188,199,218)');
    }
    for (let i = 9; i >= 0; i--) {
      const p = at(0.08 + i * 0.09);
      this.near(p.x + u * (0.25 + 1.0 * p.r), p.y, 0.24 + 1.0 * p.r, (x, wy) => this.drawPole(x, wy, i + 3, 0.3));
    }
    const walk = at(0.16 + 0.22 * (1 - Math.exp(-this.t / 18)));
    this.near(walk.x, walk.y, 0.3 + 0.95 * walk.r, (x, wy) => this.signe(this.facing(x, wy, -Math.PI / 2, 0, -2), this.t * 5, { coat: true, water: false, cold: false }));
    this.drawSnow(dt, 0.3);
  }

  protected damHolds(dt: number): void {
    const { g, w, h, u } = this;
    this.sky = DAWN;
    const top = h * 0.2;
    const foot = h * 0.34;
    this.wash([104, 124, 168], [250, 214, 196], 0, foot);
    this.halo(w * 0.62, top, u * 4, [255, 228, 190], 0.6);
    this.ridge(top, u * 1.3, 51, [142, 146, 178], [244, 228, 226]);
    this.dam(0, w, top, foot, [156, 160, 174]);
    // The mended place.
    g.strokeStyle = 'rgba(236,242,250,0.95)';
    g.lineWidth = u * 0.12;
    g.lineJoin = 'round';
    g.beginPath();
    for (const [x, y] of [[-1.9, 0], [-1.7, 0.5], [-2, 0.9], [-1.6, 1.5], [-1.75, 2]] as const) g.lineTo(w / 2 + x * u, top + y * u * 0.6);
    g.stroke();
    this.near(w * 0.5 + u * 1.5, top, 0.8, (x, y) => this.drawStatue(x, y - 0.25));
    this.city(foot, h * 0.68, true);
    this.spillway(w / 2, top + u * 0.4, h * 0.44);
    this.gorge([92, 98, 124], [232, 228, 236]);
    this.drawSnow(dt, 0.05);
  }

  protected damGone(dt: number): void {
    const { g, w, h, u, t } = this;
    this.sky = [0.86, 0.8, 0.8, 0.9];
    const top = h * 0.2;
    const foot = h * 0.34;
    this.wash([88, 92, 116], [196, 172, 162], 0, foot);
    this.ridge(top + u * 0.5, u * 1.3, 51, [124, 122, 142], [206, 196, 198]);
    this.wash([146, 120, 96], [70, 54, 44], foot - u * 0.6, h * 1.05);
    // Two broken stubs, where the dam was.
    for (const side of [-1, 1]) {
      g.save();
      g.beginPath();
      const edge = w / 2 + side * u * 2.4;
      for (const [x, y] of [[0.9, -0.3], [0.2, 0.5], [0.5, 1], [-0.2, 1.7], [0.1, 3]] as const) g.lineTo(edge + side * x * u, top + y * u);
      g.lineTo(side < 0 ? -u : w + u, top + u * 3);
      g.lineTo(side < 0 ? -u : w + u, top - u);
      g.clip();
      this.dam(side < 0 ? -u : edge - u, side < 0 ? edge + u : w + u, top, foot, [132, 134, 146]);
      g.restore();
    }
    this.city(foot + u * 0.6, h * 0.72, false, true);
    // The water, brown and everywhere, over all but the roofs.
    for (let i = 0; i < 40; i++) {
      const k = i / 40;
      const y = foot - u * 0.3 + k * (h - foot);
      g.fillStyle = `rgba(214,188,154,${0.1 + 0.08 * Math.sin(t * 1.3 + i * 2.1)})`;
      g.fillRect(w * (0.5 + 0.3 * Math.sin(i * 4.7 + t * 0.12)) - u * (0.5 + k * 2), y, u * (1 + k * 4), Math.max(1, u * 0.05));
    }
    this.gorge([82, 80, 92], [200, 194, 200]);
    this.drawSnow(dt, 0.08);
  }

  // --- The end of chapter 3 ----------------------------------------------------------------------

  /** Going north, with the poles going the other way. */
  protected polesGoing(dt: number): void {
    const { g, w, h, u, t } = this;
    this.sky = DAWN;
    const y = h * 0.34;
    this.wash([112, 126, 160], [232, 214, 210], 0, y);
    this.wash([198, 206, 222], [226, 230, 238], y, h * 1.05);
    for (let i = 0; i < 4; i++) {
      const top = y + h * (0.03 + i * 0.075);
      const x = -(t * u * (0.1 + i * 0.1)) % (w * 0.4);
      g.fillStyle = `rgba(168,180,206,${0.45 - i * 0.06})`;
      g.beginPath();
      g.moveTo(x - w * 0.2, top + u * 0.5);
      g.bezierCurveTo(x + w * 0.3, top - u * 0.4, x + w * 0.9, top + u * 0.5, x + w * 1.7, top - u * 0.1);
      g.bezierCurveTo(x + w * 0.9, top + u * 0.9, x + w * 0.3, top + u * 0.1, x - w * 0.2, top + u * 0.5);
      g.fill();
    }
    const foot = h * 0.56;
    this.blob(w / 2, foot + u * 0.2, w, u * 0.55, 'rgb(186,196,216)');
    // Fewer and fewer of them; she walks on past the last.
    const step = u * 5.2;
    for (let i = 0; i < 5; i++) {
      const x = w * 0.62 + i * step - t * u * 1.5;
      if (x > -u * 2 && x < w + u * 2) this.near(x, foot - u * 0.35, 1.5, (px, wy) => this.drawPole(px, wy, i + 2, 0.5));
    }
    this.near(w * 0.42, foot + u * 0.25, 1.5, (x, wy) => this.signe(this.facing(x, wy, 0, 2, 0), t * 5, { coat: this.coated, water: false, cold: false }));
    this.drawSnow(dt, 0.25);
  }

  /** Gråslätten: a grey plain without wind, and rows of something on it. */
  /** The plain itself: a sky, and a ground of nearly the same grey. */
  private grey(dark = 0): number {
    const { h, w, u } = this;
    const k = (c: number) => c * (1 - dark);
    this.sky = [0.8, 0.82, 0.86, 0.9 - dark];
    const y = h * 0.3;
    this.wash([k(118), k(122), k(130)], [k(168), k(171), k(176)], 0, y);
    this.wash([k(150), k(153), k(159)], [k(120), k(123), k(130)], y, h * 1.05);
    this.halo(w / 2, y, u * 5, [206, 208, 212], 0.3 * (1 - dark));
    return y;
  }

  /** Rows of them, from far off to close by. `lying`: how many in a hundred have fallen. */
  private rows(y: number, from: number, to: number, lying = 0): void {
    const { u, w, h } = this;
    const r = dice(41);
    for (let row = from; row <= to; row++) {
      const k = (row / 8) ** 1.7;
      const size = 0.24 + k * 0.95;
      const gap = u * size * 1.35;
      for (let x = w / 2 + ((row % 2) * gap) / 2 - Math.ceil(w / gap / 2) * gap; x < w + gap; x += gap) {
        const fallen = r() * 100 < lying;
        const seed = Math.floor(r() * 50);
        if (Math.abs(x - w / 2) < u * (0.35 + k * 1.3)) continue;
        this.near(x, y + u * 0.25 + k * h * 0.24, size, (px, wy) => this.drawRanked(px, wy, seed, x < w / 2 ? 1 : -1, { fallen }));
      }
    }
  }

  protected theRows(): void {
    const { w, h } = this;
    this.rows(this.grey(), 0, 8);
    this.near(w * 0.56, h * 0.6, 1.15, (x, wy) => this.villager('ansgar', this.facing(x, wy, 0), 0, false));
    this.near(w * 0.56 + this.u * 0.95, h * 0.605, 1.1, (x, wy) => this.drawRanked(x, wy, 3, -1));
  }

  protected theField(): void {
    const { w, h, u, field } = this;
    this.rows(this.grey(), 0, 4, field === 'war' ? 45 : field === 'east' || field === 'west' || field === 'stopped' ? 14 : 0);
    const at = (dx: number, dy: number, who: 'east-a' | 'east-b' | 'west-a' | 'west-b' | 'west-child' | 'gunnel' | 'birger', face: number) => this.near(w / 2 + dx * u, h * dy, 0.95, (x, wy) => this.villager(who, this.facing(x, wy, face), 0, false));
    if (field === 'war') {
      const r = dice(9);
      for (let i = 0; i < 9; i++) this.near(w / 2 + (r() - 0.5) * u * 8, h * (0.47 + 0.013 * i), 1, (x, wy) => this.drawRanked(x, wy, i, i % 2 ? 1 : -1, { fallen: true }));
      this.near(w / 2 + u * 2.2, h * 0.55, 1, (x, wy) => this.drawWeapons(x, wy, 2));
    } else if (field === 'thankful') {
      // All of them, side by side, and every one of them turned this way.
      (['east-a', 'west-b', 'east-b', 'west-a', 'gunnel', 'birger', 'west-child'] as const).forEach((who, i) => at(-3 + i, 0.55 + (i % 2) * 0.012, who, Math.PI / 2));
    } else if (field === 'shared' || field === 'stopped') {
      at(-1.5, 0.55, 'birger', 0);
      at(1.5, 0.55, 'gunnel', Math.PI);
      this.near(w / 2, h * 0.552, 1, (x, wy) => this.drawRanked(x, wy, 3, 1, { mark: [206, 176, 92], fallen: field === 'stopped' }));
      at(-3, 0.52, 'west-b', 0);
      at(2.9, 0.52, 'east-a', Math.PI);
    } else if (field === 'held') this.near(w / 2 + u, h * 0.56, 1, (x, wy) => this.drawWeapons(x, wy, 1));
    else (field === 'east' ? (['east-a', 'gunnel', 'east-b'] as const) : (['west-a', 'birger', 'west-b'] as const)).forEach((who, i) => at((field === 'east' ? 1.2 : -3.2) + i, 0.55, who, field === 'east' ? Math.PI : 0));
  }

  protected hutFire(): void {
    const { w, h, u, byFire } = this;
    const y = this.grey(0.55);
    this.rows(y, 1, 5);
    this.near(w * 0.5 - u * 2.6, h * 0.5, 1.05, (x, wy) => this.drawHouse(x, wy, 2, true, [96, 72, 56]));
    this.halo(w * 0.5 + u * 1.6, h * 0.57, u * 3.2, [255, 170, 80], 0.4);
    this.near(w * 0.5 + u * 1.6, h * 0.59, 1, (x, wy) => this.drawFire(x, wy, 1));
    this.near(w * 0.5 - u * 0.3, h * 0.57, 1.05, (x, wy) => this.villager('jon', this.facing(x, wy, Math.PI / 2), 0, true));
    this.near(w * 0.5 + u * 0.55, h * 0.575, 1.05, (x, wy) => this.villager('ansgar', this.facing(x, wy, byFire.ansgar === 'hollow' ? Math.PI / 2 : Math.PI), 0, byFire.ansgar === 'hollow'));
    if (byFire.guest) this.near(w * 0.5 + u * 2.9, h * 0.585, 1, (x, wy) => this.villager('east-b', this.facing(x, wy, Math.PI), 0, false));
  }

  /** `coated` here: whether there is a mitten. */
  protected mitten(): void {
    const { w, h, u } = this;
    this.rows(this.grey(), 0, 4);
    if (this.coated) this.near(w * 0.5, h * 0.57, 2.6, (x, wy) => this.drawRanked(x, wy, 4, 1, { child: true, mitten: true }));
    for (const dx of [-2.3, 2.3]) this.near(w * 0.5 + dx * u, h * 0.57, 2.4, (x, wy) => this.drawRanked(x, wy, dx > 0 ? 2 : 3, 1));
  }

  /** A city of windows, and nobody at any of them. */
  protected kronvall(): void {
    const { g, w, h, u, t } = this;
    this.sky = [0.6, 0.66, 0.82, 0.4];
    const y = h * 0.44;
    this.wash([22, 28, 46], [74, 82, 104], 0, y);
    this.wash([96, 102, 118], [44, 49, 62], y, h * 1.05);
    const r = dice(23);
    for (let row = 0; row < 3; row++) {
      for (let x = -u; x < w + u; ) {
        const wide = u * (0.7 + r() * 0.9);
        const mid = 1 - Math.min(1, Math.abs(x + wide / 2 - w / 2) / (w * 0.62));
        const tall = u * (0.7 + mid * 1.9 + r() * 0.8) * (1 - row * 0.2);
        const roof = wide * (0.4 + r() * 0.35);
        const foot = y + row * u * 0.16;
        const c = 40 - row * 10;
        g.fillStyle = `rgb(${c},${c + 5},${c + 18})`;
        g.fillRect(x, foot - tall, wide + 1, tall + u * 0.2);
        g.beginPath();
        g.moveTo(x - u * 0.06, foot - tall + 1);
        g.lineTo(x + wide / 2, foot - tall - roof);
        g.lineTo(x + wide + u * 0.06, foot - tall + 1);
        g.fill();
        // Snow along one side of the roof.
        g.strokeStyle = 'rgba(150,166,204,0.55)';
        g.lineWidth = u * 0.05;
        g.beginPath();
        g.moveTo(x - u * 0.06, foot - tall);
        g.lineTo(x + wide / 2, foot - tall - roof);
        g.stroke();
        for (let wy = foot - tall + u * 0.18; wy < foot - u * 0.12; wy += u * 0.3) for (let wx = x + u * 0.13; wx < x + wide - u * 0.12; wx += u * 0.25) {
          g.fillStyle = `rgba(255,${206 + Math.round(r() * 20)},136,${0.78 + r() * 0.2})`;
          g.fillRect(wx, wy, u * 0.09, u * 0.14);
        }
        x += wide;
      }
    }
    this.halo(w / 2, y - u * 1.4, u * 5.5, [255, 206, 140], 0.2);
    const walk = 1 - Math.exp(-t / 20);
    this.near(w / 2, h * (0.6 - 0.04 * walk), 1.05 - 0.16 * walk, (x, wy) => this.signe(this.facing(x, wy, -Math.PI / 2, 0, -2), t * 5, { coat: this.coated, water: false, cold: false }));
  }

  protected greyPlain(): void {
    const { g, w, h, u, t } = this;
    this.sky = [0.8, 0.82, 0.86, 0.9];
    const y = h * 0.3;
    this.wash([118, 122, 130], [168, 171, 176], 0, y);
    this.wash([150, 153, 159], [120, 123, 130], y, h * 1.05);
    // The rows. Too even for trees, and all of one height.
    for (let row = 0; row < 11; row++) {
      const k = (row / 10) ** 1.9;
      const ry = y + u * 0.12 + k * h * 0.2;
      const size = u * (0.13 + k * 0.62);
      const gap = size * 1.5;
      const shade = 124 - k * 62;
      g.fillStyle = `rgb(${shade},${shade + 3},${shade + 9})`;
      for (let x = w / 2 + ((row % 2) * gap) / 2 - Math.ceil(w / gap / 2) * gap; x < w + gap; x += gap) {
        // The road goes through them.
        if (Math.abs(x - w / 2) < u * (0.12 + k * 1.5)) continue;
        g.beginPath();
        g.roundRect(x - size * 0.17, ry - size, size * 0.34, size, [size * 0.17, size * 0.17, 0, 0]);
        g.fill();
        // From near enough there is a head on each of them.
        if (row > 7) this.blob(x, ry - size * 1.08, size * 0.12, size * 0.14, `rgb(${shade + 8},${shade + 9},${shade + 13})`);
      }
    }
    this.halo(w / 2, y, u * 5, [206, 208, 212], 0.35);
    const walk = 1 - Math.exp(-t / 20);
    this.near(w / 2, h * (0.6 - 0.05 * walk), 1.15 - 0.2 * walk, (x, wy) => this.signe(this.facing(x, wy, -Math.PI / 2, 0, -2), t * 5, { coat: this.coated, water: false, cold: false }));
  }

  // --- The end of the story ----------------------------------------------------------------------

  /** One of Kronvall's streets, going up. `lamps`: how much of it is lit. */
  protected kronStreet(dt: number): void {
    const { w, h, u, lamps } = this;
    this.sky = [0.5 + 0.14 * lamps, 0.6 + 0.1 * lamps, 0.84, 0.22 + 0.25 * lamps];
    const top = h * 0.2;
    this.wash([14, 19, 34], [52 + 26 * lamps, 62 + 18 * lamps, 92], 0, top + u);
    this.stars(40, h * 0.18);
    this.wash([58 + 40 * lamps, 68 + 34 * lamps, 96 + 12 * lamps], [34, 42, 64], top + u * 0.4, h * 1.05);
    const r = dice(77);
    const rows = 7;
    for (let i = 0; i < rows; i++) {
      const k = (i / (rows - 1)) ** 1.5;
      const y = top + u * 0.9 + k * h * 0.36;
      const size = 0.34 + k * 0.95;
      // The lowest streets go dark first.
      const row = (rows - 1 - i) / rows;
      for (const side of [-1, 1]) for (let n = 0; n < 4; n++) {
        const x = w / 2 + side * u * (0.55 + k * 1.5 + (n + 0.5) * size * 3.1);
        const on = lamps >= 1 || r() * 0.5 + row * 0.5 > 1 - lamps;
        if (x < -u * 3 || x > w + u * 3) continue;
        this.near(x, y, size, (px, py) => this.drawTownHouse(px, py, 1.45, i * 9 + n + (side > 0 ? 4 : 0), on, 'home'));
        if (on) this.halo(x, y - u * size * 0.6, u * size * 2, [255, 196, 116], 0.1);
      }
      for (const side of [-1, 1]) {
        const on = lamps >= 1 || row * 0.8 + 0.2 > 1 - lamps;
        const x = w / 2 + side * u * (0.42 + k * 1.15);
        if (on) this.halo(x, y - u * size * 1.2, u * size * 2.2, [255, 206, 130], 0.3);
        this.near(x, y + u * 0.1, size, (px, py) => this.drawStreetLamp(px, py, on));
      }
    }
    this.drawSnow(dt, 0.03);
  }

  /** More fish than anyone could eat. */
  protected nets(dt: number): void {
    const { g, w, h, u, t } = this;
    this.sky = DAWN;
    const y = h * 0.3;
    this.wash([96, 120, 168], [250, 214, 180], 0, y);
    this.halo(w * 0.6, y, u * 5, [255, 226, 180], 0.55);
    this.ridge(y, u * 1.5, 21, [126, 132, 168], [240, 222, 218]);
    this.lake(y, [232, 214, 210], [134, 166, 194], [255, 246, 240]);
    const r = dice(5);
    for (const [dx, dy, s] of [[-2.6, 0.42, 0.9], [2.5, 0.44, 0.95], [0, 0.5, 1.35], [-3.6, 0.57, 1.5], [3.7, 0.58, 1.5]] as const) {
      this.near(w / 2 + dx * u, h * dy, s, (x, wy) => this.drawRack(x, wy, true));
      // They hang in rows, and every one of them is the same length.
      for (let i = 0; i < 15; i++) {
        const fx = w / 2 + dx * u + ((i % 5) - 2) * u * s * 0.3;
        const fy = h * dy - u * s * (1.05 - Math.floor(i / 5) * 0.32);
        g.save();
        g.translate(fx, fy);
        g.rotate(1.35 + Math.sin(t * 1.4 + i) * 0.06 + (r() - 0.5) * 0.1);
        this.blob(0, 0, u * s * 0.15, u * s * 0.05, '#c9d6de');
        this.blob(u * s * 0.05, u * s * 0.01, u * s * 0.1, u * s * 0.025, '#8296a8');
        g.restore();
      }
    }
    this.drawSnow(dt, 0.02);
  }

  /** The lake with no ice on it, from the jetty. */
  protected springLake(): void {
    const { g, w, h, u, t } = this;
    this.sky = [1.08, 1.04, 0.95, 1];
    const y = h * 0.28;
    this.wash([112, 164, 214], [232, 236, 226], 0, y);
    this.halo(w * 0.7, y * 0.5, u * 5, [255, 244, 210], 0.6);
    this.ridge(y, u * 1.5, 3, [118, 138, 168], [236, 240, 244]);
    this.ridge(y + 2, u * 0.55, 5, [74, 104, 74], null);
    this.wash([150, 190, 212], [34, 84, 108], y, h * 1.05);
    const r = dice(41);
    for (let i = 0; i < 70; i++) {
      const k = r() ** 1.6;
      const py = y + 3 + k * h * 0.4;
      const px = ((r() + t * 0.004 * (1 + k)) % 1.1) * w;
      const a = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(t * (0.8 + r()) + i));
      this.blob(px, py, w * (0.01 + k * 0.05), 0.8 + k * 2.2, `rgba(240,248,250,${a})`);
    }
    // The jetty, going out from under the viewer.
    const end = h * 0.47;
    const near = h * 0.72;
    const planks = 11;
    for (let i = 0; i < planks; i++) {
      const a = (i / planks) ** 1.5;
      const b = ((i + 0.9) / planks) ** 1.5;
      const wide = (k: number) => u * (1.5 + k * 2.1);
      g.fillStyle = rgb([142 + ((i * 7) % 5) * 5, 114 + ((i * 7) % 5) * 5, 84]);
      g.beginPath();
      g.moveTo(w / 2 - wide(a), end + (near - end) * a);
      g.lineTo(w / 2 + wide(a), end + (near - end) * a);
      g.lineTo(w / 2 + wide(b), end + (near - end) * b);
      g.lineTo(w / 2 - wide(b), end + (near - end) * b);
      g.fill();
    }
    for (const k of [-1, 1]) {
      g.fillStyle = rgb([92, 70, 50]);
      g.fillRect(w / 2 + k * u * 1.5 - u * 0.13, end - u * 0.3, u * 0.26, u * 0.9);
    }
    const { beside } = this;
    if (beside === null) return;
    // From behind, sitting on the edge.
    const up = -Math.PI / 2;
    const sit = (x: number, size: number, f: (px: number, py: number) => void) => this.near(x, end + u * 0.5, size, (px, py) => this.seated({ x: px, y: py }, () => f(px, py)));
    sit(w / 2 - (beside ? u * 0.62 : 0), 1.5, (x, py) => this.signe(this.facing(x, py, up), 0, { coat: this.coated, water: false, cold: false }));
    if (beside) sit(w / 2 + u * 0.66, 1.5, (x, py) => this.lilja(this.facing(x, py, up), 0, { known: true, hollow: false, water: false, cold: false }));
  }

  protected barley(): void {
    const { g, w, h, u, t } = this;
    this.sky = DAY;
    const y = h * 0.3;
    this.wash([120, 156, 200], [226, 230, 222], 0, y);
    this.wash([216, 184, 104], [166, 126, 56], y, h * 1.05);
    for (let row = 0; row < 13; row++) {
      const k = (row / 12) ** 1.7;
      const ry = y + u * 0.15 + k * h * 0.34;
      const tall = u * (0.14 + k * 0.85);
      const gap = tall * 0.36;
      g.strokeStyle = `rgb(${222 - k * 34},${186 - k * 42},${104 - k * 34})`;
      g.lineWidth = Math.max(1, tall * 0.055);
      g.beginPath();
      for (let x = (row % 2) * gap * 0.5 - gap; x < w + gap; x += gap) {
        // All of it leans the same way.
        const lean = tall * (0.16 + 0.07 * Math.sin(t * 1.1 - row * 0.4));
        g.moveTo(x, ry + tall * 0.4);
        g.quadraticCurveTo(x, ry - tall * 0.3, x + lean, ry - tall * 0.6);
      }
      g.stroke();
      g.fillStyle = `rgb(${240 - k * 26},${208 - k * 34},${132 - k * 34})`;
      for (let x = (row % 2) * gap * 0.5 - gap; x < w + gap; x += gap) {
        const lean = tall * (0.16 + 0.07 * Math.sin(t * 1.1 - row * 0.4));
        g.fillRect(x + lean - tall * 0.035, ry - tall * 0.78, tall * 0.07, tall * 0.24);
      }
    }
  }

  /** The morning after they woke. They have sat down, and are talking. */
  protected rowsAwake(): void {
    const { w, h, u } = this;
    const y = this.grey(0.1);
    this.sky = DAWN;
    this.halo(w * 0.62, y, u * 6, [255, 222, 180], 0.55);
    const r = dice(13);
    const looks = ['ansgar', 'kron-c', 'gerda', 'sten', 'kron-c', 'west-b'] as const;
    for (let row = 0; row < 5; row++) {
      const k = (row / 4) ** 1.4;
      const size = 0.4 + k * 0.62;
      for (let x = -u + r() * u; x < w + u; x += u * size * (1.7 + r() * 0.9)) {
        if (row === 2 && Math.abs(x - w * 0.5) < u * 1.2) continue;
        const who = looks[Math.floor(r() * looks.length)]!;
        const face = Math.floor(r() * 2) ? 0.3 : 2.8;
        this.near(x, y + u * 0.7 + k * h * 0.25, size, (px, py) => {
          const b = this.facing(px, py, face);
          this.seated(b, () => this.villager(who, b, 0, false, true));
        });
      }
    }
    // One of them still stands.
    this.near(w * 0.5, y + u * 0.7 + 0.38 * h * 0.25, 0.72, (px, py) => this.drawRanked(px, py, 3, 1));
  }

  /** A bed in Kallsjö, and somebody on the edge of it. */
  protected bedtime(): void {
    const { g, w, h, u, t } = this;
    const floor = this.room(0.42 + 0.03 * Math.sin(t * 3.1));
    this.pane(w * 0.5 + u * 2.4, h * 0.2, u * 1.5, [62, 84, 130]);
    const x = w * 0.5 - u * 0.8;
    this.bed(x, floor + u * 0.8, false);
    // Her head on the pillow: a girl like any other.
    this.blob(x - u * 1.2, floor - u * 0.36, u * 0.27, u * 0.24, '#8a5f3c');
    this.blob(x - u * 1.17, floor - u * 0.32, u * 0.2, u * 0.19, '#e2b996');
    for (const dx of [-0.07, 0.07]) this.blob(x + u * (dx - 1.16), floor - u * 0.34, u * 0.022, u * 0.03, '#2a1c18');
    this.near(x + u * 0.8, floor + u * 0.75, 2.5, (px, py) => {
      const b = this.facing(px, py, Math.PI - 0.5);
      this.seated(b, () => this.villager('sten', b, 0, false, true));
    });
    // A lamp on the floor.
    this.halo(w * 0.5 + u * 2.4, floor + u * 0.5, u * 3.4, [255, 180, 96], 0.4);
    g.fillStyle = '#ffdc9a';
    g.fillRect(w * 0.5 + u * 2.3, floor + u * 0.3, u * 0.2, u * 0.34);
  }
}
