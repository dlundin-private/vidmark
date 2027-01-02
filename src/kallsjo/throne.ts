import { type G, type RGB } from '../look/brush';
import { Cast, type Villager } from '../look/cast';
import type { Fire, Point, Scene } from '../look/scene';

// The winter hall from the inside (docs/chapter-5-kronvall.md, "The last
// meeting"). One room, and no fire in it: what light there is comes in by the
// slits high up. The words cover the lower half of the screen, so all there is to
// see is above them: a chair, whoever is in it, and those who stand round her.

export interface Meeting {
  /** Who speaks, by the name over their words. */
  speaker: string | null;
  sits: 'maren' | 'nobody' | 'asleep' | 'signe';
  /** She has turned her own head. */
  turned: boolean;
  /** Ansgar came, and is standing there with his hat. */
  ansgar: boolean;
  /** Those who speak for her are there, and so is Signe. */
  attended: boolean;
  coat: boolean;
  /** 0..1 */
  light: number;
}

/** Those who are left, from one side to the other, and how far from the chair. */
const ROUND: readonly { who: Villager; name: string; dx: number; dy: number }[] = [
  { who: 'baker', name: 'The baker', dx: -2.5, dy: 0.5 },
  { who: 'basin', name: 'The washerwoman', dx: -1.2, dy: 0.15 },
  { who: 'books', name: 'The bookkeeper', dx: 1.3, dy: 0.1 },
  { who: 'matron', name: 'The housemother', dx: 2.4, dy: 0.55 },
];

export class Throne extends Cast {
  private readonly focus: Point = { x: 0, y: 0 };
  private fires: Fire[] = [];
  private readonly lit2 = new Map<string, number>();
  private turn = 0;

  draw(g: G, e: Meeting, w: number, h: number, dt: number, t: number): void {
    const s = Math.min(w / 6.3, h * 0.1);
    this.fires = [];
    const scene: Scene = { w: 1, h: 1, ground: [1], ice: [2], stress: [0], glow: [0], focus: this.focus, fires: this.fires };
    this.sky = [0.62, 0.7, 0.88, 0.32 + 0.35 * e.light];
    this.begin(g, scene, { camX: 0, camY: 0, s, ys: 0.76 }, w, h, t);
    const at = (px: number, py: number): Point => ({ x: (px - w / 2) / s, y: (py - h / 2) / (s * 0.76) });
    const seat = h * 0.29;
    const chair = at(w / 2, seat);
    Object.assign(this.focus, chair);
    this.fires.push({ x: chair.x, y: chair.y + 1.2, r: 0.5 + e.light });
    this.room(w, h, s, seat, e.light);
    this.chair(w / 2, seat, s);

    const k = 1 - Math.exp(-4 * dt);
    this.turn += ((e.turned ? 1 : 0) - this.turn) * (1 - Math.exp(-1.1 * dt));
    if (e.sits !== 'nobody') {
      const p = { ...chair, y: chair.y - 0.18 };
      this.seated(p, () => {
        if (e.sits === 'signe') return this.signe({ ...p, vx: 0, vy: 0, face: Math.PI / 2 }, 0, { coat: e.coat, water: false, cold: false });
        // She looks past you, at nothing; until she doesn't.
        this.person({ ...p, vx: 0, vy: 0, face: 2.3 - 0.73 * this.turn }, 0, { size: 1, coat: [150, 156, 170], hood: [206, 206, 210], skin: [214, 200, 194], wide: -0.02, water: false, shiver: 0, blank: this.turn < 0.5 });
      });
      // Her hands, open on the arms.
      if (e.sits === 'maren') for (const side of [-1, 1]) this.blob(w / 2 + side * s * 0.43, seat - s * 0.5, s * 0.09, s * 0.06, this.lit([206, 132, 118], chair.x, chair.y));
    }
    if (e.attended) {
      for (const r of ROUND) {
        const want = r.name === e.speaker ? 1 : 0;
        const l = (this.lit2.get(r.name) ?? 0) + (want - (this.lit2.get(r.name) ?? 0)) * k;
        this.lit2.set(r.name, l);
        const spread = Math.min(1, (w / s - 1.2) / 5.6);
        const p = at(w / 2 + r.dx * s * spread, seat + (r.dy + 0.18 * l) * s);
        if (l > 0.02) this.fires.push({ x: p.x, y: p.y + 1, r: 0.9 * l });
        this.villager(r.who, { ...p, vx: 0, vy: 0, face: Math.PI / 2 }, 0, false);
        if (l > 0.02) this.fires.pop();
      }
      if (e.ansgar) this.villager('ansgar', { ...at(w / 2 + s * 1.5, h * 0.4), vx: 0, vy: 0, face: -2.2 }, 0, false);
      this.signe({ ...at(w / 2 - s * 0.1, h * 0.445), vx: 0, vy: 0, face: -Math.PI / 2 }, 0, { coat: e.coat, water: false, cold: false });
    }
    // It is cold enough in here to see one's breath.
    if (e.attended && Math.random() < dt * 1.2) this.spray(at(w / 2, h * 0.38).x, at(w / 2, h * 0.38).y, 1, [200, 214, 232], { up: 0.5, out: 0.2, life: 1.4, size: 0.07 });
    const dark = g.createLinearGradient(0, h * 0.42, 0, h * 0.64);
    dark.addColorStop(0, 'rgba(5,7,12,0)');
    dark.addColorStop(1, 'rgba(5,7,12,0.94)');
    g.fillStyle = dark;
    g.fillRect(0, h * 0.42, w, h * 0.58);
    this.drawBits(dt);
  }

  private room(w: number, h: number, s: number, seat: number, light: number): void {
    const { g } = this;
    const c = (v: RGB) => `rgb(${v.map((q) => Math.round(q * (0.75 + 0.6 * light))).join(',')})`;
    const foot = seat - s * 0.1;
    const wall = g.createLinearGradient(0, 0, 0, foot);
    wall.addColorStop(0, c([20, 25, 38]));
    wall.addColorStop(1, c([46, 54, 74]));
    g.fillStyle = wall;
    g.fillRect(0, 0, w, foot);
    const floor = g.createLinearGradient(0, foot, 0, h * 0.6);
    floor.addColorStop(0, c([66, 76, 98]));
    floor.addColorStop(1, c([24, 29, 42]));
    g.fillStyle = floor;
    g.fillRect(0, foot, w, h - foot);
    // Boards, going away toward the chair.
    g.strokeStyle = 'rgba(10,13,22,0.4)';
    g.lineWidth = Math.max(1, s * 0.03);
    g.beginPath();
    for (let i = -12; i <= 12; i++) {
      g.moveTo(w / 2 + i * s * 0.5, foot);
      g.lineTo(w / 2 + i * s * 1.25, h * 0.6);
    }
    g.stroke();
    // Posts as thick as people, and between them slits, with the evening in them.
    for (let i = -4; i <= 4; i++) {
      const x = w / 2 + i * s * 1.9;
      if (x < -s * 2 || x > w + s * 2) continue;
      if (i !== 0) {
        g.fillStyle = `rgba(${150 + 60 * light},${176 + 50 * light},${220 + 20 * light},0.5)`;
        g.fillRect(x - s * 0.07, 0, s * 0.14, foot - s * 1.5);
        const beam = g.createLinearGradient(x, foot - s * 2, x - (x - w / 2) * 0.3, h * 0.46);
        beam.addColorStop(0, 'rgba(170,196,240,0.13)');
        beam.addColorStop(1, 'rgba(170,196,240,0)');
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(x - s * 0.07, 0);
        g.lineTo(x + s * 0.07, 0);
        g.lineTo(x - (x - w / 2) * 0.3 + s * 0.6, h * 0.46);
        g.lineTo(x - (x - w / 2) * 0.3 - s * 0.6, h * 0.46);
        g.fill();
      }
      g.fillStyle = 'rgba(13,17,28,0.95)';
      g.fillRect(x + s * 0.8, 0, s * 0.3, foot);
      g.fillStyle = 'rgba(150,176,220,0.12)';
      g.fillRect(x + (i < 0 ? s * 1.05 : s * 0.8), 0, s * 0.05, foot);
    }
    g.fillStyle = 'rgba(8,10,18,0.6)';
    g.fillRect(0, foot - s * 0.04, w, s * 0.08);
  }

  /** Plain, and too narrow. It has been worn to somebody's size. */
  private chair(x: number, y: number, s: number): void {
    const { g } = this;
    const { x: fx, y: fy } = this.focus;
    this.blob(x, y + s * 0.05, s * 0.62, s * 0.17, 'rgba(4,6,12,0.55)');
    g.fillStyle = this.lit([92, 84, 84], fx, fy);
    g.fillRect(x - s * 0.44, y - s * 1.75, s * 0.88, s * 1.75);
    g.fillStyle = this.lit([66, 62, 68], fx, fy);
    g.fillRect(x - s * 0.34, y - s * 1.62, s * 0.68, s * 1.1);
    g.fillStyle = this.lit([118, 106, 100], fx, fy);
    g.fillRect(x - s * 0.5, y - s * 1.84, s, s * 0.14);
    for (const side of [-1, 1]) g.fillRect(x + side * s * 0.43 - s * 0.07, y - s * 0.5, s * 0.14, s * 0.5);
    g.fillRect(x - s * 0.5, y - s * 0.34, s, s * 0.14);
  }
}
