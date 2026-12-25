import { Figures } from './figures';
import type { RGB } from './brush';

// Things that stand about in a village and round a lake.

export class Props extends Figures {
  /** `seed` makes no two birches quite alike. */
  protected drawBirch(wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s * (0.9 + ((seed * 7) % 5) * 0.045);
    const x = this.sx(wx);
    const y = this.sy(wy);
    const lean = (((seed * 13) % 7) - 3) * 0.03 * u;
    this.blob(x, y, u * 0.34, u * 0.12, 'rgba(2,8,16,0.32)');
    // Bare winter twigs.
    g.strokeStyle = this.lit([128, 116, 122], wx, wy, 0.9);
    g.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const up = u * (0.95 + i * 0.2);
      const side = i % 2 ? 1 : -1;
      const out = u * (0.62 - i * 0.05) * side;
      const px = x + lean * (up / u / 2.3);
      g.lineWidth = Math.max(0.8, u * 0.034);
      g.beginPath();
      g.moveTo(px, y - up);
      g.quadraticCurveTo(px + out * 0.55, y - up - u * 0.34, px + out, y - up - u * 0.42);
      g.moveTo(px + out * 0.5, y - up - u * 0.27);
      g.lineTo(px + out * 0.62, y - up - u * 0.56);
      g.stroke();
    }
    // The white trunk, marked with black.
    g.fillStyle = this.lit([224, 222, 216], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.09, y);
    g.lineTo(x + lean - u * 0.02, y - u * 2.5);
    g.lineTo(x + lean + u * 0.02, y - u * 2.5);
    g.lineTo(x + u * 0.09, y);
    g.fill();
    g.fillStyle = this.lit([48, 44, 48], wx, wy);
    for (let i = 0; i < 5; i++) g.fillRect(x + lean * i * 0.14 - u * (i % 2 ? 0.07 : 0.01), y - u * (0.3 + i * 0.33), u * 0.075, u * 0.045);
  }

  /** What is left of a house: the front wall, broken down, and an empty doorway. */
  protected drawRuin(wx: number, wy: number, width: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = u * width;
    const k = seed % 2 ? 1 : -1;
    const at = (px: number, up: number): [number, number] => [x + px * w * k, y - up * u];
    const trace = (points: [number, number][]) => {
      g.beginPath();
      for (const [px, py] of points) g.lineTo(px, py);
    };
    const snow = this.lit([206, 218, 232], wx, wy);
    this.blob(x, y - u * 0.35, w * 1.15, u * 0.55, 'rgba(2,8,16,0.3)');
    // The far wall, seen over the near one.
    g.fillStyle = this.lit([52, 48, 54], wx, wy);
    trace([at(-0.92, 0.6), at(-0.92, 1.42), at(-0.5, 1.3), at(-0.2, 1.06), at(0.3, 1.14), at(0.6, 0.86), at(0.92, 0.8), at(0.92, 0.6)]);
    g.fill();
    const top = [at(-1, 1.2), at(-0.74, 1.24), at(-0.62, 0.98), at(-0.5, 1.02), at(-0.5, 0), at(0.02, 0), at(0.02, 0.9), at(0.3, 0.78), at(0.42, 0.5), at(0.7, 0.44), at(0.8, 0.24), at(1, 0.2)];
    g.fillStyle = this.lit([98, 78, 66], wx, wy);
    trace([at(-1, 0), ...top, at(1, 0)]);
    g.fill();
    // Its logs.
    g.save();
    g.clip();
    g.strokeStyle = this.lit([66, 52, 46], wx, wy);
    g.lineWidth = Math.max(1, u * 0.04);
    g.beginPath();
    for (let i = 1; i < 6; i++) {
      g.moveTo(x - w, y - u * 0.2125 * i);
      g.lineTo(x + w, y - u * 0.2125 * i);
    }
    g.stroke();
    g.restore();
    g.strokeStyle = snow;
    g.lineWidth = u * 0.085;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    trace(top.slice(0, 4));
    g.stroke();
    trace(top.slice(6));
    g.stroke();
    // A beam that came down, and snow drifted in through the door.
    g.strokeStyle = this.lit([74, 56, 46], wx, wy);
    g.lineWidth = u * 0.11;
    trace([at(0.36, 0.08), at(1.12, 0.5)]);
    g.stroke();
    this.blob(x - 0.24 * w * k, y, w * 0.34, u * 0.09, snow);
    this.blob(x + 0.8 * w * k, y - u * 0.02, w * 0.3, u * 0.12, snow);
  }

  /** Saint Maren, in stone. */
  protected drawStatue(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) + u * 0.2;
    this.blob(x, y, u * 0.55, u * 0.2, 'rgba(2,8,16,0.42)');
    const stone = this.lit([136, 142, 154], wx, wy);
    const shade = this.lit([96, 102, 116], wx, wy);
    const snow = this.lit([214, 224, 236], wx, wy);
    g.fillStyle = shade;
    g.fillRect(x - u * 0.42, y - u * 0.55, u * 0.84, u * 0.55);
    g.fillStyle = snow;
    g.fillRect(x - u * 0.46, y - u * 0.62, u * 0.92, u * 0.1);
    g.fillStyle = stone;
    g.beginPath();
    g.moveTo(x - u * 0.3, y - u * 0.6);
    g.quadraticCurveTo(x - u * 0.2, y - u * 1.4, x - u * 0.17, y - u * 1.72);
    g.lineTo(x + u * 0.17, y - u * 1.72);
    g.quadraticCurveTo(x + u * 0.2, y - u * 1.4, x + u * 0.3, y - u * 0.6);
    g.fill();
    // Hands held out, as if around something.
    g.strokeStyle = shade;
    g.lineWidth = u * 0.09;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - u * 0.15, y - u * 1.5);
    g.quadraticCurveTo(x - u * 0.2, y - u * 1.18, x, y - u * 1.14);
    g.quadraticCurveTo(x + u * 0.2, y - u * 1.18, x + u * 0.15, y - u * 1.5);
    g.stroke();
    this.blob(x, y - u * 1.86, u * 0.16, u * 0.19, stone);
    this.blob(x, y - u * 1.99, u * 0.16, u * 0.08, snow);
  }

  protected drawBoat(wx: number, wy: number, broken: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y - u * 0.05, u * 1.15, u * 0.26, 'rgba(2,8,16,0.4)');
    const hull = (fill: string, k: number) => {
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(x - u * 1.1 * k, y - u * 0.62);
      g.quadraticCurveTo(x - u * 0.8 * k, y, x, y);
      g.quadraticCurveTo(x + u * 0.8 * k, y, x + u * 1.18 * k, y - u * 0.72);
      g.quadraticCurveTo(x, y - u * 0.34, x - u * 1.1 * k, y - u * 0.62);
      g.fill();
    };
    hull(this.lit([112, 80, 54], wx, wy), 1);
    g.strokeStyle = this.lit([70, 50, 36], wx, wy);
    g.lineWidth = u * 0.05;
    g.beginPath();
    g.moveTo(x - u * 0.95, y - u * 0.4);
    g.quadraticCurveTo(x, y - u * 0.02, x + u, y - u * 0.46);
    g.stroke();
    if (broken) this.blob(x + u * 0.3, y - u * 0.26, u * 0.24, u * 0.13, 'rgba(8,10,16,0.9)');
  }

  protected drawReeds(wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const c: RGB = [176, 150, 96];
    g.strokeStyle = this.lit(c, wx, wy);
    g.lineWidth = Math.max(1, u * 0.035);
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const bx = x + (i - 3) * u * 0.11;
      const up = u * (0.55 + ((i * 5 + seed) % 4) * 0.13);
      const sway = u * (0.1 + 0.04 * Math.sin(this.t * 1.3 + i + seed));
      g.moveTo(bx, y + ((i * 3) % 4) * u * 0.04);
      g.quadraticCurveTo(bx, y - up * 0.6, bx - sway, y - up);
    }
    g.stroke();
  }

  /** Stones laid on stones, each with something scratched on it. */
  protected drawCairn(wx: number, wy: number): void {
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) + u * 0.25;
    this.blob(x, y, u * 0.7, u * 0.22, 'rgba(2,8,16,0.4)');
    const rows = [[4, 0.12], [3, 0.36], [2, 0.59], [1, 0.8]] as const;
    rows.forEach(([count, up], r) => {
      for (let i = 0; i < count; i++) {
        const k = ((i * 5 + r * 3) % 4) * 9;
        this.blob(x + (i - (count - 1) / 2) * u * 0.3, y - up * u, u * 0.2, u * 0.15, this.lit([96 + k, 100 + k, 110 + k], wx, wy));
      }
    });
    this.blob(x, y - u * 0.93, u * 0.16, u * 0.05, this.lit([214, 224, 236], wx, wy));
  }

  /** A spruce sprig set in the ice, with a rag tied round it to be seen by. */
  protected drawMarker(wx: number, wy: number): void {
    const u = this.v.s;
    this.drawSpruce(wx, wy, 0.42);
    this.blob(this.sx(wx), this.sy(wy) - u * 0.34, u * 0.07, u * 0.05, this.lit([230, 90, 60], wx, wy));
  }

  /** A peak standing far off: `far` 0..1 fades it into the air. */
  protected drawPeak(wx: number, wy: number, width: number, height: number, seed: number, far: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = (width / 2) * u;
    const h = height * u;
    if (x + w < 0 || x - w > this.w || y < 0 || y - h > this.h) return;
    // Its foot is lost in drifting snow.
    const air = (c: RGB): CanvasGradient => {
      const paint = (a: number) => this.lit([c[0] + (150 - c[0]) * far, c[1] + (166 - c[1]) * far, c[2] + (196 - c[2]) * far], this.scene.focus.x, this.scene.focus.y, a);
      const down = g.createLinearGradient(0, y - h, 0, y);
      down.addColorStop(0, paint(1));
      down.addColorStop(0.55, paint(1));
      down.addColorStop(1, paint(0));
      return down;
    };
    const r = (i: number) => (Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1;
    // Down both sides from the top, each side a little broken.
    const side = (k: number): [number, number][] => [0, 0.16, 0.34, 0.52, 0.74, 1].map((t, i) => [x + k * w * (t + (i % 5 ? r(i + k * 9) * 0.06 : 0)), y - h * (1 - t) ** 1.12 + (i % 5 ? r(i + k * 5) * h * 0.035 : 0)]);
    const left = side(-1);
    const right = side(1);
    const shape = (points: [number, number][], fill: CanvasGradient) => {
      g.fillStyle = fill;
      g.beginPath();
      for (const [px, py] of points) g.lineTo(px, py);
      g.closePath();
      g.fill();
    };
    const top = left[0]!;
    const spine: [number, number][] = [[x + w * 0.1, y - h * 0.72], [x - w * 0.04, y - h * 0.46], [x + w * 0.16, y - h * 0.2], [x + w * 0.05, y]];
    shape([...left, ...right.slice(1).reverse()], air([178, 192, 214]));
    shape([top, ...right.slice(1), ...spine.slice().reverse()], air([116, 130, 162]));
  }

  /** Planks across, from (x0, y0) to (x1, y1). */
  protected drawJetty(x0: number, y0: number, x1: number, y1: number): void {
    const { g } = this;
    const u = this.v.s;
    const left = this.sx(x0);
    const w = (x1 - x0) * u;
    g.fillStyle = 'rgba(2,8,16,0.5)';
    g.fillRect(left + u * 0.12, this.sy(y0) + u * 0.1, w, this.sy(y1) - this.sy(y0));
    const step = 0.34;
    for (let y = y0, i = 0; y < y1; y += step, i++) {
      const k = ((i * 7) % 5) * 5;
      g.fillStyle = this.lit([112 + k, 88 + k, 66 + k], (x0 + x1) / 2, y);
      const out = ((i * 3) % 4) * u * 0.03;
      g.fillRect(left - out, this.sy(y), w + out * 2, step * u * this.v.ys - Math.max(1, u * 0.03));
    }
    g.fillStyle = this.lit([72, 54, 42], (x0 + x1) / 2, y0);
    for (const px of [x0, x1]) g.fillRect(this.sx(px) - u * 0.08, this.sy(y0) - u * 0.35, u * 0.16, u * 0.6);
  }
}
