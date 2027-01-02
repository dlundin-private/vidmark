import { TAU, type RGB } from './brush';
import { Moor } from './moor';

// Things of a city on a hill: tall houses, gable to gable, a lamp in every
// window; the walls and steps that hold it up; and what people do there all day.
// No shadowBlur on any of it: there can be two hundred windows on the screen.

/** What the houses are limewashed with. */
const WASH: readonly RGB[] = [[158, 126, 84], [122, 96, 92], [104, 118, 128], [150, 140, 122], [116, 124, 104], [136, 102, 78], [128, 130, 142]];
const TIMBER: RGB = [66, 50, 42];
const LAMP = '255,200,112';

export type Trade = 'home' | 'bake' | 'ledger' | 'guest' | 'children';

export class City extends Moor {
  /** A lit window, and what of it gets out. Or an unlit one. */
  private casement(x: number, y: number, w: number, h: number, on: boolean, wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    if (on) {
      g.fillStyle = `rgba(${LAMP},0.22)`;
      g.fillRect(x - u * 0.07, y - u * 0.07, w + u * 0.14, h + u * 0.14);
      g.fillStyle = `rgba(${LAMP},${0.9 + 0.06 * Math.sin(this.t * 2.2 + seed)})`;
    } else g.fillStyle = this.lit([30, 34, 48], wx, wy);
    g.fillRect(x, y, w, h);
    g.fillStyle = this.lit(TIMBER, wx, wy);
    g.fillRect(x + w / 2 - u * 0.02, y, u * 0.04, h);
    g.fillRect(x, y + h * 0.42, w, u * 0.04);
  }

  /** Light from doors and windows, lying on the street. */
  private spill(x: number, y: number, w: number): void {
    const u = this.v.s;
    this.blob(x, y + u * 0.34, w * 1.02, u * 0.5, `rgba(${LAMP},0.13)`);
    this.blob(x, y + u * 0.2, w * 0.7, u * 0.26, `rgba(${LAMP},0.13)`);
  }

  /** A tall house with its gable to the street. `on`: its lamps are lit, and somebody has a fire in. */
  protected drawTownHouse(wx: number, wy: number, width: number, seed: number, on: boolean, trade: Trade = 'home'): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = u * (width - 0.03);
    const wall = u * (trade === 'children' ? 1.75 : 2.05 + (seed % 3) * 0.16);
    const top = u * (trade === 'children' ? 2.05 : 1.5 + (seed % 2) * 0.1);
    const back = u * 0.75;
    const hue = trade === 'bake' ? ([168, 130, 88] as const) : trade === 'ledger' ? ([96, 104, 122] as const) : trade === 'children' ? ([176, 142, 96] as const) : WASH[(seed * 5 + (seed >> 2)) % WASH.length]!;
    const c = (k: RGB, a = 1) => this.lit(k, wx, wy - 1, a);
    const eave = y - wall;
    const over = u * 0.1;
    if (on) this.spill(x, y, w);
    else this.blob(x, y + u * 0.05, w * 1.04, u * 0.3, 'rgba(2,8,16,0.35)');
    // The roof behind the gable, steep, with the winter on it: one side takes the sky, the other doesn't.
    for (const [k, shade] of [[-1, 1], [1, 0.78]] as const) {
      g.fillStyle = c([202 * shade, 212 * shade, 230 * shade]);
      g.beginPath();
      g.moveTo(x + k * (w + over), eave + u * 0.1);
      g.lineTo(x, eave - top);
      g.lineTo(x, eave - top - back);
      g.lineTo(x + k * (w + over), eave + u * 0.1 - back);
      g.fill();
    }
    // The chimney.
    const cx = x + (seed % 2 ? 0.45 : -0.6) * w;
    g.fillStyle = c([92, 78, 76]);
    g.fillRect(cx, eave - top * 0.5 - back - u * 0.42, u * 0.26, u * 0.75);
    if (on) for (let i = 0; i < 3; i++) {
      const k = (this.t * 0.16 + i / 3 + seed * 0.13) % 1;
      this.blob(cx + u * (0.13 + Math.sin(this.t + i + seed) * 0.05), eave - top * 0.5 - back - u * (0.5 + k * 1.3), u * (0.12 + k * 0.24), u * (0.1 + k * 0.17), `rgba(150,156,172,${0.26 * (1 - k)})`);
    }
    // The front.
    g.fillStyle = c(hue);
    g.beginPath();
    g.moveTo(x - w, y);
    g.lineTo(x - w, eave);
    g.lineTo(x, eave - top);
    g.lineTo(x + w, eave);
    g.lineTo(x + w, y);
    g.fill();
    g.fillStyle = c([hue[0] * 0.62, hue[1] * 0.62, hue[2] * 0.66]);
    g.fillRect(x - w, y - u * 0.22, w * 2, u * 0.22);
    // Timber at every floor, and up the corners.
    g.fillStyle = c(TIMBER);
    g.fillRect(x - w, eave - u * 0.03, w * 2, u * 0.08);
    g.fillRect(x - w, eave, u * 0.07, wall);
    g.fillRect(x + w - u * 0.07, eave, u * 0.07, wall);
    // Snow along the edge of the gable.
    g.strokeStyle = c([222, 230, 242]);
    g.lineWidth = u * 0.13;
    g.lineJoin = 'round';
    g.lineCap = 'butt';
    g.beginPath();
    g.moveTo(x - w - over, eave + u * 0.1);
    g.lineTo(x, eave - top);
    g.lineTo(x + w + over, eave + u * 0.1);
    g.stroke();

    // Windows: one high up in the gable, a row under the eaves, and beside the door.
    const pw = u * 0.3;
    this.casement(x - pw / 2, eave - top * 0.52, pw, u * 0.34, on, wx, wy, seed);
    const count = trade === 'children' ? 6 : width > 1.7 ? 4 : width > 1.2 ? 3 : 2;
    const gap = (w * 2) / count;
    const tall = trade === 'ledger' ? u * 0.62 : u * 0.42;
    for (let i = 0; i < count; i++) this.casement(x - w + gap * (i + 0.5) - pw / 2, eave + u * 0.17, pw, tall, on, wx, wy, seed + i);
    const door = trade === 'children' || trade === 'guest' ? 0 : seed % 2 ? -1 : 1;
    const dx = x + door * w * 0.5;
    if (trade !== 'bake') for (let i = 0; i < count; i++) {
      const px = x - w + gap * (i + 0.5);
      if (Math.abs(px - dx) > u * 0.55) this.casement(px - pw / 2, y - u * 0.83, pw, u * 0.42, on, wx, wy, seed + i * 3);
    }
    // The door, and a step that somebody has washed.
    const high = u * 0.98;
    g.fillStyle = c([94, 62, 46]);
    g.beginPath();
    g.moveTo(dx - u * 0.28, y);
    g.lineTo(dx - u * 0.28, y - high * 0.72);
    g.quadraticCurveTo(dx, y - high * 1.18, dx + u * 0.28, y - high * 0.72);
    g.lineTo(dx + u * 0.28, y);
    g.fill();
    g.fillStyle = c([168, 174, 184]);
    g.fillRect(dx - u * 0.36, y - u * 0.05, u * 0.72, u * 0.09);

    if (trade === 'bake') {
      // The oven is open to the street.
      const ox = x - door * w * 0.42;
      const mouth = (r: number, style: string) => {
        g.fillStyle = style;
        g.beginPath();
        g.moveTo(ox - u * r, y - u * 0.16);
        g.arc(ox, y - u * 0.5, u * r, Math.PI, TAU);
        g.lineTo(ox + u * r, y - u * 0.16);
        g.fill();
      };
      mouth(0.52, c([98, 84, 80]));
      mouth(0.38, on ? `rgba(255,${128 + Math.round(18 * Math.sin(this.t * 5 + seed))},44,0.95)` : 'rgb(14,14,20)');
      if (on) for (let i = -1; i <= 1; i++) this.blob(ox + i * u * 0.22, y - u * 0.25, u * 0.1, u * 0.07, 'rgba(70,34,14,0.9)');
    }
    if (trade === 'ledger') {
      // Backs of books, in the lower windows, to the top.
      for (let i = 0; i < count; i++) {
        const px = x - w + gap * (i + 0.5);
        if (Math.abs(px - dx) <= u * 0.55) continue;
        for (let k = 0; k < 5; k++) {
          g.fillStyle = on ? ['rgba(120,62,34,0.85)', 'rgba(88,76,48,0.85)', 'rgba(70,54,62,0.85)'][(k + i + seed) % 3]! : c([46, 42, 48]);
          g.fillRect(px - pw / 2 + (k * pw) / 5, y - u * 0.62, pw / 5 - u * 0.012, u * 0.21);
        }
      }
    }
    if (trade === 'children') {
      // A row of pegs, and the same mitten on each.
      for (let i = 0; i < 9; i++) {
        const px = x - w * 0.9 + (i * w * 1.8) / 8;
        if (Math.abs(px - dx) < u * 0.42) continue;
        this.blob(px, y - u * 0.98, u * 0.06, u * 0.08, c([190, 78, 58]));
      }
    }
    if (trade === 'guest') {
      // A lamp over the door, for anyone.
      this.blob(x, y - u * 1.16, u * 0.1, u * 0.12, on ? 'rgba(255,222,150,0.98)' : c([70, 74, 86]));
      if (on) this.blob(x, y - u * 1.16, u * 0.34, u * 0.34, `rgba(${LAMP},0.25)`);
    }
  }

  /** The hall at the top: one great roof, narrow windows, and nobody has lit a fire. */
  protected drawWinterHall(wx: number, wy: number, width: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = u * width;
    const wall = u * 2.5;
    const roof = u * 3;
    const c = (k: RGB) => this.lit(k, wx, wy);
    this.blob(x, y + u * 0.08, w * 1.05, u * 0.5, 'rgba(2,8,16,0.42)');
    g.fillStyle = c([112, 118, 136]);
    g.fillRect(x - w, y - wall, w * 2, wall);
    g.strokeStyle = c([82, 88, 106]);
    g.lineWidth = Math.max(1, u * 0.035);
    g.beginPath();
    for (let row = 1; row < 7; row++) {
      const ry = y - (wall * row) / 7;
      g.moveTo(x - w, ry);
      g.lineTo(x + w, ry);
      for (let bx = -w + u * (row % 2 ? 0.5 : 1); bx < w; bx += u) {
        g.moveTo(x + bx, ry);
        g.lineTo(x + bx, ry + wall / 7);
      }
    }
    g.stroke();
    // The roof, under unbroken snow.
    const snow = g.createLinearGradient(0, y - wall - roof, 0, y - wall);
    snow.addColorStop(0, c([224, 232, 244]));
    snow.addColorStop(1, c([168, 180, 204]));
    g.fillStyle = snow;
    g.beginPath();
    g.moveTo(x - w - u * 0.35, y - wall + u * 0.12);
    g.lineTo(x - w * 0.8, y - wall - roof);
    g.lineTo(x + w * 0.8, y - wall - roof);
    g.lineTo(x + w + u * 0.35, y - wall + u * 0.12);
    g.fill();
    g.fillStyle = c([62, 64, 82]);
    g.fillRect(x - w - u * 0.35, y - wall + u * 0.08, w * 2 + u * 0.7, u * 0.12);
    // Buttresses, and between them windows with no lamp in them.
    for (let i = 0; i <= 8; i++) {
      const bx = x - w + (i * w) / 4;
      if (i !== 4) {
        g.fillStyle = c([136, 142, 158]);
        g.fillRect(bx - u * 0.17, y - wall * 0.86, u * 0.34, wall * 0.86);
        g.fillStyle = c([214, 222, 236]);
        g.fillRect(bx - u * 0.21, y - wall * 0.9, u * 0.42, u * 0.12);
      }
      if (i === 8 || i === 3 || i === 4) continue;
      const mid = bx + w / 8;
      g.fillStyle = 'rgba(150,190,224,0.42)';
      g.beginPath();
      g.moveTo(mid - u * 0.2, y - u * 0.6);
      g.lineTo(mid - u * 0.2, y - u * 1.75);
      g.quadraticCurveTo(mid, y - u * 2.2, mid + u * 0.2, y - u * 1.75);
      g.lineTo(mid + u * 0.2, y - u * 0.6);
      g.fill();
    }
    // The porch, and two doors that are only closed.
    g.fillStyle = c([146, 152, 168]);
    g.fillRect(x - u * 1.5, y - u * 2.1, u * 3, u * 2.1);
    g.fillStyle = c([226, 233, 244]);
    g.beginPath();
    g.moveTo(x - u * 1.85, y - u * 2.02);
    g.lineTo(x, y - u * 3.35);
    g.lineTo(x + u * 1.85, y - u * 2.02);
    g.fill();
    g.fillStyle = c([146, 152, 168]);
    g.beginPath();
    g.moveTo(x - u * 1.45, y - u * 2.05);
    g.lineTo(x, y - u * 3.05);
    g.lineTo(x + u * 1.45, y - u * 2.05);
    g.fill();
    g.fillStyle = c([70, 48, 42]);
    g.beginPath();
    g.moveTo(x - u * 0.95, y);
    g.lineTo(x - u * 0.95, y - u * 1.2);
    g.quadraticCurveTo(x, y - u * 2.5, x + u * 0.95, y - u * 1.2);
    g.lineTo(x + u * 0.95, y);
    g.fill();
    g.fillStyle = 'rgba(8,10,18,0.9)';
    g.fillRect(x - u * 0.025, y - u * 1.8, u * 0.05, u * 1.8);
    g.fillStyle = c([150, 142, 120]);
    for (const k of [-1, 1]) {
      for (const up of [0.4, 1.15]) g.fillRect(x + k * u * 0.5 - u * 0.36, y - u * up, u * 0.72, u * 0.06);
      this.blob(x + k * u * 0.16, y - u * 0.78, u * 0.06, u * 0.06, c([190, 182, 150]));
    }
  }

  /** A lamp on an iron post, that somebody lights every evening. */
  protected drawStreetLamp(wx: number, wy: number, on: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    if (on) {
      this.blob(x, y, u * 1.5, u * 1.05, `rgba(${LAMP},0.07)`);
      this.blob(x, y, u * 0.85, u * 0.6, `rgba(${LAMP},0.1)`);
    }
    g.fillStyle = this.lit([46, 48, 58], wx, wy);
    g.fillRect(x - u * 0.045, y - u * 1.6, u * 0.09, u * 1.6);
    g.fillRect(x - u * 0.13, y - u * 0.12, u * 0.26, u * 0.14);
    g.fillRect(x - u * 0.15, y - u * 1.64, u * 0.3, u * 0.06);
    if (on) {
      this.blob(x, y - u * 1.82, u * 0.5, u * 0.5, `rgba(${LAMP},0.16)`);
      this.blob(x, y - u * 1.82, u * 0.25, u * 0.27, `rgba(${LAMP},0.35)`);
    }
    g.fillStyle = on ? `rgba(255,226,160,${0.94 + 0.05 * Math.sin(this.t * 5 + wx * 3)})` : this.lit([58, 64, 80], wx, wy);
    g.fillRect(x - u * 0.11, y - u * 1.98, u * 0.22, u * 0.34);
    g.fillStyle = this.lit([206, 216, 232], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.19, y - u * 1.97);
    g.lineTo(x, y - u * 2.18);
    g.lineTo(x + u * 0.19, y - u * 1.97);
    g.fill();
  }

  /** A wall that holds the street above it up. */
  protected drawHillWall(wx: number, wy: number, width: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    // Only what can be seen of it: some of these are long.
    const x0 = Math.max(this.sx(wx - width), -u);
    const x1 = Math.min(this.sx(wx + width), this.w + u);
    if (x1 <= x0) return;
    const y = this.sy(wy);
    const tall = u * 0.9;
    const at = Math.max(wx - width, Math.min(wx + width, this.scene.focus.x));
    g.fillStyle = this.lit([86, 90, 104], at, wy);
    g.fillRect(x0, y - tall, x1 - x0, tall);
    const row = tall / 4;
    g.fillStyle = this.lit([116, 121, 136], at, wy);
    for (let r = 0; r < 4; r++) for (let i = -1; i < (width * 2) / 0.8; i++) {
      const k = wx - width + (i + (r % 2) * 0.5) * 0.8;
      const a = Math.max(x0, this.sx(k + 0.03));
      const b = Math.min(x1, this.sx(k + 0.77));
      if (b > a && (i * 7 + r * 5 + seed + 7) % 11) g.fillRect(a, y - tall + r * row + u * 0.03, b - a, row - u * 0.06);
    }
    g.fillStyle = this.lit([214, 223, 237], at, wy);
    g.fillRect(x0, y - tall - u * 0.13, x1 - x0, u * 0.2);
  }

  /** Steps up through it, swept. Drawn with the ground: one walks on them. */
  protected drawSteps(wx: number, wy: number, width: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx - width);
    const y = this.sy(wy);
    const tall = u * 0.98;
    const n = 6;
    for (let i = 0; i < n; i++) {
      const top = y - tall + (i * tall) / n;
      g.fillStyle = this.lit([150 - i * 4, 154 - i * 4, 166 - i * 4], wx, wy);
      g.fillRect(x, top, width * 2 * u, tall / n);
      g.fillStyle = this.lit([72, 76, 90], wx, wy);
      g.fillRect(x, top + (tall / n) * 0.62, width * 2 * u, (tall / n) * 0.38);
    }
  }

  /** Where the city begins. There is no wall, and no gate in it. */
  protected drawGatePier(wx: number, wy: number, on: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.66, u * 0.26, 'rgba(2,8,16,0.4)');
    for (let r = 0; r < 6; r++) {
      const k = r % 2 ? 0 : 12;
      g.fillStyle = this.lit([118 + k, 122 + k, 136 + k], wx, wy);
      g.fillRect(x - u * 0.42, y - u * (0.36 * (r + 1)), u * 0.84, u * 0.34);
    }
    g.fillStyle = this.lit([216, 225, 238], wx, wy);
    g.fillRect(x - u * 0.52, y - u * 2.3, u * 1.04, u * 0.18);
    if (on) {
      this.blob(x, y - u * 2.56, u * 0.66, u * 0.6, `rgba(${LAMP},0.16)`);
      this.blob(x, y - u * 2.56, u * 0.36, u * 0.36, `rgba(${LAMP},0.3)`);
    }
    g.fillStyle = on ? 'rgba(255,226,160,0.97)' : this.lit([58, 64, 80], wx, wy);
    g.fillRect(x - u * 0.17, y - u * 2.78, u * 0.34, u * 0.48);
    g.fillStyle = this.lit([206, 216, 232], wx, wy);
    g.fillRect(x - u * 0.24, y - u * 2.86, u * 0.48, u * 0.1);
  }

  /** Soup, for whoever comes. */
  protected drawKettle(wx: number, wy: number, on: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    if (on) this.flames(x, y + u * 0.06, u * 0.75, 3);
    g.strokeStyle = this.lit([58, 52, 52], wx, wy);
    g.lineWidth = u * 0.07;
    g.beginPath();
    g.moveTo(x - u * 0.62, y + u * 0.12);
    g.lineTo(x, y - u * 1.45);
    g.lineTo(x + u * 0.62, y + u * 0.12);
    g.moveTo(x, y - u * 1.45);
    g.lineTo(x, y - u * 0.8);
    g.stroke();
    this.blob(x, y - u * 0.55, u * 0.44, u * 0.36, this.lit([44, 44, 52], wx, wy));
    this.blob(x, y - u * 0.78, u * 0.39, u * 0.12, this.lit([168, 120, 66], wx, wy));
    if (on) for (let i = 0; i < 3; i++) {
      const k = (this.t * 0.3 + i / 3) % 1;
      this.blob(x + Math.sin(this.t + i * 2) * u * 0.12, y - u * (0.9 + k * 0.9), u * (0.12 + k * 0.2), u * (0.09 + k * 0.14), `rgba(214,216,222,${0.28 * (1 - k)})`);
    }
  }

  protected drawLongBench(wx: number, wy: number, width: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) - u * 0.15;
    this.blob(x, y, u * width, u * 0.14, 'rgba(2,8,16,0.35)');
    g.fillStyle = this.lit([78, 58, 44], wx, wy);
    for (const k of [-0.8, 0.8]) g.fillRect(x + k * u * width - u * 0.06, y - u * 0.36, u * 0.12, u * 0.38);
    g.fillStyle = this.lit([138, 106, 74], wx, wy);
    g.fillRect(x - u * width * 0.96, y - u * 0.46, u * width * 1.92, u * 0.15);
    // Bowls, as far apart as each other.
    for (let i = 0; i < 4; i++) this.blob(x + (i - 1.5) * u * width * 0.45, y - u * 0.5, u * 0.1, u * 0.05, this.lit([196, 176, 146], wx, wy));
  }

  /** Enough brooms for everyone who comes. */
  protected drawBrooms(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    for (let i = 0; i < 5; i++) {
      const bx = x + (i - 2) * u * 0.18;
      g.strokeStyle = this.lit([150, 120, 84], wx, wy);
      g.lineWidth = u * 0.045;
      g.beginPath();
      g.moveTo(bx, y);
      g.lineTo(bx + u * 0.05, y - u * 1.15);
      g.stroke();
      g.fillStyle = this.lit([176, 146, 92], wx, wy);
      g.beginPath();
      g.moveTo(bx + u * 0.02, y - u * 0.36);
      g.lineTo(bx - u * 0.1, y + u * 0.02);
      g.lineTo(bx + u * 0.09, y + u * 0.02);
      g.fill();
    }
  }

  /** Loaves, all exactly alike. */
  protected drawBreadRack(wx: number, wy: number, width: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) - u * 0.1;
    this.blob(x, y, u * width, u * 0.15, 'rgba(2,8,16,0.35)');
    const c = (k: RGB) => this.lit(k, wx, wy);
    g.fillStyle = c([92, 68, 50]);
    for (const k of [-1, 1]) g.fillRect(x + k * u * width * 0.92 - u * 0.05, y - u * 1.2, u * 0.1, u * 1.2);
    for (let shelf = 0; shelf < 3; shelf++) {
      const sy = y - u * (0.18 + shelf * 0.38);
      g.fillStyle = c([92, 68, 50]);
      g.fillRect(x - u * width * 0.94, sy, u * width * 1.88, u * 0.06);
      for (let i = 0; i < 6; i++) {
        const bx = x + (i - 2.5) * u * width * 0.3;
        this.blob(bx, sy - u * 0.08, u * 0.125, u * 0.1, c([196, 138, 74]));
        this.blob(bx, sy - u * 0.12, u * 0.07, u * 0.03, c([226, 180, 116]));
      }
    }
  }

  /** The books of one village, tied with string. */
  protected drawLedgers(wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) + u * 0.15;
    this.blob(x, y, u * 0.46, u * 0.14, 'rgba(2,8,16,0.38)');
    const covers: readonly RGB[] = [[112, 62, 48], [70, 78, 98], [104, 92, 60], [84, 66, 78]];
    for (let i = 0; i < 6; i++) {
      const off = (((seed * 3 + i * 7) % 5) - 2) * 0.025;
      g.fillStyle = this.lit(covers[(seed + i) % 4]!, wx, wy);
      g.fillRect(x - u * (0.37 - off), y - u * (0.15 * (i + 1)), u * 0.74, u * 0.14);
      g.fillStyle = this.lit([216, 206, 184], wx, wy);
      g.fillRect(x + u * (0.2 + off), y - u * (0.15 * (i + 1) - 0.025), u * 0.17, u * 0.09);
    }
    g.fillStyle = this.lit([200, 190, 164], wx, wy);
    g.fillRect(x - u * 0.1, y - u * 0.91, u * 0.04, u * 0.91);
  }

  /** A child of snow. All of them have been given the same face. */
  protected drawSnowChild(wx: number, wy: number): void {
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const c = (k: RGB) => this.lit(k, wx, wy);
    this.blob(x, y, u * 0.32, u * 0.12, 'rgba(2,8,16,0.35)');
    this.blob(x, y - u * 0.22, u * 0.29, u * 0.27, c([212, 222, 236]));
    this.blob(x, y - u * 0.6, u * 0.2, u * 0.19, c([228, 236, 246]));
    for (const k of [-0.07, 0.07]) this.blob(x + k * u, y - u * 0.64, u * 0.025, u * 0.025, 'rgb(26,24,30)');
    this.blob(x, y - u * 0.55, u * 0.06, u * 0.015, 'rgb(90,54,46)');
    this.g.fillStyle = c([190, 78, 58]);
    this.g.fillRect(x - u * 0.2, y - u * 0.47, u * 0.4, u * 0.07);
  }
}
