import { HANDS } from '../../content/data/townsfolk';
import type { Tuning } from '../../content/data/tuning';
import type { Folk } from './plain';

// Those who stand before the doors of the winter hall on the third evening
// (docs/chapter-5-kronvall.md, step 5). They don't want to hurt anyone. They
// take hold of Signe, with love, and carry her back to bed. One can stand still
// and say what one wants until they have heard it; or tear oneself loose, and it
// is their arms that it hurts. No DOM in here.

type Point = { x: number; y: number };

export interface Hand extends Folk {
  state: 'waits' | 'comes' | 'holds' | 'hurt' | 'heard';
  /** Seconds left of being hurt, and where round her they have hold. */
  left: number;
  at: number;
}

/** How close somebody stands who has hold of her. */
const ARM = 0.62;

export class Crowd {
  readonly all: Hand[];
  /** She is standing still and saying what she wants. */
  private speaking = false;
  private said = 0;

  constructor(
    private readonly door: Point,
    private readonly tuning: () => Readonly<Tuning>,
    /** They have been told to let her through. */
    private readonly parted: boolean,
  ) {
    const n = tuning().crowdCount;
    this.all = Array.from({ length: n }, (_, i) => {
      const k = i - (n - 1) / 2;
      // A half circle before the doors; or a lane, if they are to let her in.
      const at = parted ? { x: door.x + (i % 2 ? 1.7 : -1.7), y: door.y + 1 + Math.floor(i / 2) * 0.95 } : { x: door.x + k * 1.05, y: door.y + 2.6 - Math.abs(k) * 0.3 };
      return { id: `hand${i}`, name: 'They', look: HANDS[i % HANDS.length]!, ...at, vx: 0, vy: 0, face: parted ? (i % 2 ? Math.PI : 0) : Math.PI / 2, stride: 0, hollow: false, way: [], state: 'waits', left: 0, at: (i * 2.399) % (Math.PI * 2) };
    });
  }

  get holding(): Hand[] {
    return this.all.filter((p) => p.state === 'holds');
  }

  get listening(): boolean {
    return this.speaking;
  }

  /** All of them have heard what she wants. */
  get heard(): boolean {
    return this.all.every((p) => p.state === 'heard');
  }

  /** How much of her own pace she has left. */
  get pace(): number {
    return 1 / (1 + this.tuning().crowdSlows * this.holding.length);
  }

  /** So many have hold of her that her feet don't touch the ground. */
  get carries(): boolean {
    return !this.speaking && this.holding.length >= this.tuning().crowdHolds;
  }

  /** She stops, and says it. */
  speak(): void {
    this.speaking = true;
    this.said = 0;
  }

  /** She tears herself loose. Returns how many it hurt. */
  tear(signe: Point): number {
    const held = this.holding;
    for (const p of held) {
      const a = Math.atan2(p.y - signe.y, p.x - signe.x);
      Object.assign(p, { state: 'hurt', left: this.tuning().tearStun, x: p.x + Math.cos(a) * 0.9, y: p.y + Math.sin(a) * 0.9 });
    }
    this.speaking = false;
    return held.length;
  }

  /** `walks`: she is on her way somewhere. */
  update(dt: number, signe: Point, walks: boolean): void {
    if (this.parted) return;
    const t = this.tuning();
    if (walks) this.speaking = false;
    if (this.speaking) {
      this.said += dt;
      if (this.said >= t.crowdListens) {
        this.said -= t.crowdListens;
        const next = this.holding[0] ?? this.all.find((p) => p.state !== 'heard');
        if (next) next.state = 'heard';
      }
    }
    for (const p of this.all) {
      const was = { x: p.x, y: p.y };
      if (p.state === 'hurt' && (p.left -= dt) <= 0) p.state = 'comes';
      if (p.state === 'waits') p.state = 'comes';
      const d = Math.hypot(signe.x - p.x, signe.y - p.y);
      if (p.state === 'comes') {
        // While she speaks the others stay a little way off, and listen.
        const stop = this.speaking ? 1.5 : 0;
        const step = Math.max(0, Math.min(t.crowdSpeed * dt, d - stop));
        if (d > 0.01) {
          p.x += ((signe.x - p.x) / d) * step;
          p.y += ((signe.y - p.y) / d) * step;
        }
        if (!this.speaking && d < t.crowdReach) p.state = 'holds';
      } else if (p.state === 'holds') {
        const k = 1 - Math.exp(-9 * dt);
        p.x += (signe.x + Math.cos(p.at) * ARM - p.x) * k;
        p.y += (signe.y + Math.sin(p.at) * ARM - p.y) * k;
      } else if (p.state === 'heard') {
        // They step back to the side of the way in.
        const to = { x: this.door.x + (Math.cos(p.at) < 0 ? -2.6 : 2.6) + Math.cos(p.at), y: this.door.y + 2 + Math.sin(p.at) * 1.6 };
        const e = Math.hypot(to.x - p.x, to.y - p.y);
        const step = Math.min(t.crowdSpeed * dt, e);
        if (e > 0.01) {
          p.x += ((to.x - p.x) / e) * step;
          p.y += ((to.y - p.y) / e) * step;
        }
      }
      p.vx = dt > 0 ? (p.x - was.x) / dt : 0;
      p.vy = dt > 0 ? (p.y - was.y) / dt : 0;
      p.stride += Math.min(4, Math.hypot(p.vx, p.vy)) * dt * 2.7;
      p.face = Math.atan2(signe.y - p.y, signe.x - p.x);
    }
  }
}
