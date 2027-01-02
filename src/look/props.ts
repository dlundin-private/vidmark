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
    if (this.scene.spring) {
      // Leaves the size of a mouse's ear.
      for (let i = 0; i < 16; i++) {
        const up = 1.15 + ((i * 7) % 16) * 0.1;
        const out = (0.7 - Math.abs(up - 1.7) * 0.34) * (((i * 5 + seed) % 9) / 4 - 1);
        const sway = Math.sin(this.t * 1.1 + i + seed) * u * 0.02;
        this.blob(x + out * u + lean * up * 0.4 + sway, y - up * u, u * 0.2, u * 0.13, this.lit(i % 3 ? [136, 172, 74] : [168, 196, 96], wx, wy, 0.82));
      }
      g.fillStyle = this.lit([48, 44, 48], wx, wy);
    }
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
    const snow = this.lit(this.snow([206, 218, 232], [104, 122, 66]), wx, wy);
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
    const snow = this.lit(this.snow([214, 224, 236], [112, 128, 84]), wx, wy);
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
    this.blob(x, y - u * 0.93, u * 0.16, u * 0.05, this.lit(this.snow([214, 224, 236], [112, 128, 84]), wx, wy));
  }

  /** A spruce sprig set in the ice, with a rag tied round it to be seen by. */
  protected drawMarker(wx: number, wy: number): void {
    const u = this.v.s;
    this.drawSpruce(wx, wy, 0.42);
    this.blob(this.sx(wx), this.sy(wy) - u * 0.34, u * 0.07, u * 0.05, this.lit([230, 90, 60], wx, wy));
  }

  /** A coil of rope, left on the planks. */
  protected drawRope(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    g.strokeStyle = this.lit([186, 156, 106], wx, wy);
    g.lineWidth = u * 0.06;
    for (const [k, up] of [[0.24, 0], [0.19, 0.05], [0.13, 0.1]] as const) {
      g.beginPath();
      g.ellipse(this.sx(wx - 0.2), this.sy(wy) - u * up, u * k, u * k * 0.6, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }

  /** A box on a post, for whoever comes by with a letter. */
  protected drawLetterBox(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.2, u * 0.08, 'rgba(2,8,16,0.35)');
    g.fillStyle = this.lit([104, 76, 52], wx, wy);
    g.fillRect(x - u * 0.05, y - u * 0.8, u * 0.1, u * 0.8);
    g.fillStyle = this.lit([164, 52, 40], wx, wy);
    g.fillRect(x - u * 0.24, y - u * 1.1, u * 0.48, u * 0.34);
    g.fillStyle = this.lit([236, 228, 206], wx, wy);
    g.fillRect(x - u * 0.12, y - u * 1.18, u * 0.26, u * 0.14);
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

  /** A stone house: blocks instead of logs, a chimney, and a door in it that shuts. */
  protected drawStoneHouse(wx: number, wy: number, width: number, o: { hue: RGB; lamp: boolean; bars?: boolean; smoke?: boolean; forge?: boolean; sign?: boolean; marks?: boolean }): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const { hue } = o;
    const c = (k: RGB) => this.lit(k, wx - 2, wy);
    const w = u * width;
    const wall = u * 1.75;
    this.blob(x, y + u * 0.05, w * 1.1, u * 0.4, 'rgba(2,8,16,0.4)');
    g.fillStyle = c(hue);
    g.fillRect(x - w, y - wall, w * 2, wall);
    // Its blocks, no two rows alike.
    g.strokeStyle = c([hue[0] * 0.68, hue[1] * 0.68, hue[2] * 0.7]);
    g.lineWidth = Math.max(1, u * 0.035);
    g.beginPath();
    for (let row = 0; row < 5; row++) {
      const top = y - wall + (wall * row) / 5;
      g.moveTo(x - w, top);
      g.lineTo(x + w, top);
      for (let bx = -w + u * (row % 2 ? 0.55 : 0.3); bx < w; bx += u * 0.62) {
        g.moveTo(x + bx, top);
        g.lineTo(x + bx, top + wall / 5);
      }
    }
    g.stroke();
    // The chimney, and the roof with the winter on it.
    const chimney = x + w * 0.55;
    g.fillStyle = c([hue[0] * 0.75, hue[1] * 0.75, hue[2] * 0.78]);
    g.fillRect(chimney, y - wall - u * 1.75, u * 0.42, u * 0.9);
    g.fillStyle = c([200, 212, 228]);
    g.beginPath();
    g.moveTo(x - w * 1.1, y - wall + u * 0.08);
    g.lineTo(x - w * 0.8, y - wall - u * 1.22);
    g.lineTo(x + w * 0.8, y - wall - u * 1.22);
    g.lineTo(x + w * 1.1, y - wall + u * 0.08);
    g.fill();
    g.fillStyle = c([84, 88, 104]);
    g.fillRect(x - w * 1.1, y - wall + u * 0.04, w * 2.2, u * 0.09);
    if (o.smoke) {
      for (let i = 0; i < 4; i++) {
        const k = (this.t * 0.22 + i / 4) % 1;
        this.blob(chimney + u * (0.2 + k * 0.9 + Math.sin(this.t + i) * 0.08), y - wall - u * (1.85 + k * 1.5), u * (0.16 + k * 0.3), u * (0.13 + k * 0.22), `rgba(150,156,172,${0.3 * (1 - k)})`);
      }
    }
    // The door.
    const dx = x - w * 0.62;
    g.fillStyle = o.forge ? 'rgba(255,120,40,0.95)' : c([58, 40, 32]);
    if (o.forge) {
      g.shadowColor = '#ff7a20';
      g.shadowBlur = u * (0.9 + 0.2 * Math.sin(this.t * 7));
    }
    g.beginPath();
    g.moveTo(dx - u * 0.38, y);
    g.lineTo(dx - u * 0.38, y - u * 0.85);
    g.quadraticCurveTo(dx, y - u * 1.4, dx + u * 0.38, y - u * 0.85);
    g.lineTo(dx + u * 0.38, y);
    g.fill();
    g.shadowBlur = 0;
    if (o.forge) {
      // The anvil, black against the fire.
      g.fillStyle = 'rgba(24,18,20,0.95)';
      g.fillRect(dx - u * 0.2, y - u * 0.42, u * 0.4, u * 0.13);
      g.fillRect(dx - u * 0.09, y - u * 0.3, u * 0.18, u * 0.3);
    }
    if (o.marks) {
      // Nine marks in the lintel, the last scratched out.
      g.fillStyle = c([214, 210, 196]);
      for (let i = 0; i < 9; i++) g.fillRect(dx - u * 0.44 + i * u * 0.1, y - u * 1.38, u * (i === 8 ? 0.1 : 0.035), u * 0.13);
    }
    // Windows.
    const count = width > 2.2 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const px = x - w * 0.12 + i * u * 0.95;
      g.fillStyle = o.lamp ? `rgba(255,196,96,${0.84 + 0.08 * Math.sin(this.t * 3 + i)})` : c([36, 40, 54]);
      g.shadowColor = '#ff9a30';
      g.shadowBlur = o.lamp ? u * 0.55 : 0;
      g.fillRect(px, y - u * 1.2, u * 0.46, u * 0.56);
      g.shadowBlur = 0;
      g.strokeStyle = o.bars ? 'rgba(14,16,24,0.95)' : 'rgba(60,44,36,0.95)';
      g.lineWidth = u * 0.05;
      g.beginPath();
      for (const k of o.bars ? [0.25, 0.5, 0.75] : [0.5]) {
        g.moveTo(px + u * 0.46 * k, y - u * 1.2);
        g.lineTo(px + u * 0.46 * k, y - u * 0.64);
      }
      g.stroke();
    }
    if (o.sign) {
      const sx = dx + u * 0.62;
      const swing = Math.sin(this.t * 1.4) * u * 0.03;
      g.strokeStyle = c([70, 52, 40]);
      g.lineWidth = u * 0.06;
      g.beginPath();
      g.moveTo(sx - u * 0.1, y - u * 1.5);
      g.lineTo(sx + u * 0.34, y - u * 1.5);
      g.stroke();
      g.fillStyle = c([150, 60, 44]);
      g.fillRect(sx - u * 0.05 + swing, y - u * 1.42, u * 0.4, u * 0.32);
      this.blob(sx + u * 0.15 + swing, y - u * 1.26, u * 0.09, u * 0.08, c([240, 206, 130]));
    }
  }

  /** A two-wheeled cart with something heavy on it. */
  protected drawCart(wx: number, wy: number, load: RGB, winch: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) + u * 0.18;
    this.blob(x, y, u * 0.6, u * 0.18, 'rgba(2,8,16,0.42)');
    g.fillStyle = this.lit([104, 76, 52], wx, wy);
    g.fillRect(x - u * 0.5, y - u * 0.52, u, u * 0.24);
    g.fillStyle = this.lit(load, wx, wy);
    if (winch) {
      g.fillRect(x - u * 0.34, y - u * 0.98, u * 0.1, u * 0.5);
      g.fillRect(x + u * 0.24, y - u * 0.98, u * 0.1, u * 0.5);
      this.blob(x, y - u * 0.84, u * 0.3, u * 0.13, this.lit([170, 150, 112], wx, wy));
    } else {
      g.fillRect(x - u * 0.4, y - u * 0.82, u * 0.42, u * 0.32);
      g.fillRect(x + u * 0.04, y - u * 0.74, u * 0.34, u * 0.24);
    }
    g.strokeStyle = this.lit([58, 44, 36], wx, wy);
    g.lineWidth = u * 0.07;
    for (const k of [-0.3, 0.3]) {
      g.beginPath();
      g.arc(x + k * u, y - u * 0.17, u * 0.17, 0, Math.PI * 2);
      g.stroke();
    }
  }

  /** A lantern on a post, lit or not. */
  protected drawLantern(wx: number, wy: number, dark = false): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    g.strokeStyle = this.lit([72, 62, 58], wx, wy);
    g.lineWidth = u * 0.07;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - u * 1.15);
    g.stroke();
    if (dark) return this.blob(x, y - u * 1.24, u * 0.12, u * 0.15, this.lit([70, 74, 86], wx, wy));
    g.shadowColor = '#ff9a30';
    g.shadowBlur = u * 0.8;
    this.blob(x, y - u * 1.24, u * 0.12, u * 0.15, `rgba(255,206,112,${0.9 + 0.08 * Math.sin(this.t * 6 + wx)})`);
    g.shadowBlur = 0;
  }

  /** Squared stone: a wall's end, or a plug set in a channel. */
  protected drawBlocks(wx: number, wy: number, width: number, tall: number, letter = ''): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = width * u;
    const h = tall * u;
    g.fillStyle = this.lit([118, 124, 136], wx, wy);
    g.fillRect(x - w / 2, y - h, w, h);
    g.fillStyle = this.lit([176, 186, 200], wx, wy);
    g.fillRect(x - w / 2, y - h - u * 0.16, w, u * 0.2);
    g.strokeStyle = this.lit([70, 74, 88], wx, wy);
    g.lineWidth = Math.max(1, u * 0.05);
    g.beginPath();
    const rows = Math.max(2, Math.round(tall / 0.45));
    for (let r = 0; r <= rows; r++) {
      g.moveTo(x - w / 2, y - (h * r) / rows);
      g.lineTo(x + w / 2, y - (h * r) / rows);
      if (r < rows) for (let k = r % 2 ? 0.3 : 0.62; k * u < w; k += 0.7) {
        g.moveTo(x - w / 2 + k * u, y - (h * r) / rows);
        g.lineTo(x - w / 2 + k * u, y - (h * (r + 1)) / rows);
      }
    }
    g.stroke();
    if (letter) {
      g.fillStyle = this.lit([40, 42, 54], wx, wy);
      g.font = `700 ${u * 0.5}px Georgia, serif`;
      g.textAlign = 'center';
      g.fillText(letter, x, y - h * 0.62);
    }
  }
}
