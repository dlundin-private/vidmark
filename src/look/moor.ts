import { Props } from './props';
import { TAU, type RGB } from './brush';

// Things of the open moor: turf and stone, poles to follow, and drifts where it ends.

/** How tall a road-pole stands, in squares, and how far up its rag is tied. */
const POLE = 2.05;
const RAG = 1.82;

/** The coats of the rows: what Östanrad's sheep give, and Västanrad's. */
const EASTERN: readonly RGB[] = [[134, 116, 92], [118, 104, 88], [146, 130, 106], [112, 92, 78], [126, 120, 108]];
const WESTERN: readonly RGB[] = [[96, 106, 124], [84, 92, 108], [112, 120, 134], [90, 100, 106], [104, 104, 120]];

export class Moor extends Props {
  /** A turf roof sunk under snow, from eave to ridge. `lift` is how far up the ridge is. */
  private turfRoof(x: number, eave: number, w: number, lift: number, wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    // The turf itself shows as a thick dark edge under the snow.
    g.fillStyle = this.lit([74, 66, 48], wx, wy);
    g.beginPath();
    g.moveTo(x - w * 1.08, eave + u * 0.2);
    g.quadraticCurveTo(x - w * 1.0, eave - lift * 0.75, x - w * 0.74, eave - lift);
    g.lineTo(x + w * 0.74, eave - lift);
    g.quadraticCurveTo(x + w * 1.0, eave - lift * 0.75, x + w * 1.08, eave + u * 0.2);
    g.fill();
    g.fillStyle = this.lit([204, 215, 230], wx, wy);
    g.beginPath();
    g.moveTo(x - w * 1.05, eave - u * 0.02);
    g.quadraticCurveTo(x - w * 0.98, eave - lift * 0.85, x - w * 0.72, eave - lift - u * 0.1);
    g.quadraticCurveTo(x, eave - lift - u * 0.2, x + w * 0.72, eave - lift - u * 0.1);
    g.quadraticCurveTo(x + w * 0.98, eave - lift * 0.85, x + w * 1.05, eave - u * 0.02);
    // Its lower edge hangs unevenly.
    const n = Math.max(4, Math.round(w / u / 0.5));
    for (let i = n; i >= -n; i--) g.lineTo(x + (w * 1.05 * i) / n, eave + u * (((i * 5 + seed) & 3) * 0.045 - 0.06));
    g.fill();
    // Dead grass, where the wind has been at it.
    g.strokeStyle = this.lit([150, 130, 86], wx, wy);
    g.lineWidth = Math.max(0.8, u * 0.03);
    g.beginPath();
    for (let i = 0; i < w / u / 0.22; i++) {
      const k = ((i * 37 + seed * 11) % 100) / 100;
      const gx = x + (k * 2 - 1) * w * 0.86;
      const gy = eave - lift * (0.18 + (((i * 53 + seed) % 100) / 100) * 0.7);
      g.moveTo(gx, gy);
      g.lineTo(gx - u * (0.05 + 0.02 * Math.sin(this.t * 2 + i)), gy - u * 0.15);
    }
    g.stroke();
  }

  private stones(x: number, y: number, w: number, tall: number, wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    g.fillStyle = this.lit([62, 62, 68], wx, wy);
    g.fillRect(x - w, y - tall, w * 2, tall);
    const rows = Math.max(1, Math.round(tall / u / 0.26));
    const h = tall / rows;
    for (let r = 0; r < rows; r++) {
      const step = u * 0.44;
      for (let i = 0; i < (w * 2) / step; i++) {
        const k = ((i * 7 + r * 5 + seed) % 5) * 9;
        const bx = Math.min(x + w - u * 0.2, x - w + (i + (r % 2 ? 0.3 : 0.55)) * step);
        this.blob(bx, y - (r + 0.5) * h, u * 0.225, h * 0.5, this.lit([94 + k, 96 + k, 104 + k], wx, wy));
      }
    }
  }

  private smokeFrom(x: number, y: number, size: number): void {
    const u = this.v.s * size;
    for (let i = 0; i < 5; i++) {
      const k = (this.t * 0.18 + i / 5) % 1;
      this.blob(x - u * (k * 1.5 + Math.sin(this.t + i) * 0.07), y - u * k * 1.7, u * (0.15 + k * 0.4), u * (0.12 + k * 0.28), `rgba(150,156,172,${0.32 * (1 - k)})`);
    }
  }

  private glowing(x: number, y: number, w: number, h: number): void {
    const { g } = this;
    g.shadowColor = '#ff9a30';
    g.shadowBlur = this.v.s * 0.8;
    g.fillStyle = `rgba(255,190,92,${0.88 + 0.07 * Math.sin(this.t * 3 + x)})`;
    g.fillRect(x, y, w, h);
    g.shadowBlur = 0;
  }

  /** Low stone walls, and a roof of turf that is most of the house. `empty`: no light, and no smoke. */
  protected drawTurfHouse(wx: number, wy: number, width: number, seed: number, empty = false): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = u * width;
    const wall = u * 1.02;
    const flip = seed % 2 ? 1 : -1;
    this.blob(x, y + u * 0.05, w * 1.12, u * 0.36, 'rgba(2,8,16,0.4)');
    this.stones(x, y, w, wall, wx, wy, seed);
    this.turfRoof(x, y - wall, w, u * (1.15 + (seed % 3) * 0.08), wx, wy, seed);
    g.fillStyle = this.lit([58, 42, 34], wx, wy);
    g.fillRect(x - flip * w * 0.42 - u * 0.32, y - u * 0.98, u * 0.64, u * 0.98);
    g.strokeStyle = this.lit([112, 86, 60], wx, wy);
    g.lineWidth = u * 0.09;
    g.strokeRect(x - flip * w * 0.42 - u * 0.34, y - u * 1.0, u * 0.68, u * 1.0);
    if (empty) {
      g.fillStyle = 'rgb(16,20,30)';
      g.fillRect(x + flip * w * 0.42 - u * 0.2, y - u * 0.76, u * 0.4, u * 0.36);
      return;
    }
    this.glowing(x + flip * w * 0.42 - u * 0.2, y - u * 0.76, u * 0.4, u * 0.36);
    this.smokeFrom(x + flip * w * 0.3, y - wall - u * 1.35, 0.8);
  }

  /** The long hall: the only big thing for two days in any direction. */
  protected drawLonghall(wx: number, wy: number, width: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = u * width;
    const wall = u * 1.3;
    const lift = u * 2.05;
    const wood = this.lit([104, 76, 52], wx, wy - 2);
    this.blob(x, y + u * 0.06, w * 1.07, u * 0.45, 'rgba(2,8,16,0.42)');
    this.stones(x, y, w, wall * 0.5, wx, wy - 2, 3);
    g.fillStyle = this.lit([86, 62, 46], wx, wy - 2);
    g.fillRect(x - w, y - wall, w * 2, wall * 0.52);
    g.strokeStyle = this.lit([58, 42, 34], wx, wy);
    g.lineWidth = Math.max(1, u * 0.05);
    g.beginPath();
    for (let i = 0; i <= 18; i++) {
      g.moveTo(x - w + (w * i) / 9, y - wall);
      g.lineTo(x - w + (w * i) / 9, y - wall * 0.5);
    }
    g.stroke();
    // The fire in the doorway lights the ground, not the roof.
    this.turfRoof(x, y - wall, w, lift, wx, wy - 5, 5);
    // The smoke-hole along the ridge.
    g.fillStyle = this.lit([70, 50, 38], wx, wy - 5);
    g.fillRect(x - u * 1.5, y - wall - lift - u * 0.42, u * 3, u * 0.4);
    g.fillStyle = this.lit([204, 215, 230], wx, wy - 5);
    g.fillRect(x - u * 1.7, y - wall - lift - u * 0.54, u * 3.4, u * 0.17);
    for (const k of [-1, 0, 1]) this.smokeFrom(x + k * u * 0.9, y - wall - lift - u * 0.5, 1.15);
    // Crossed boards at both ends of the ridge.
    g.strokeStyle = wood;
    g.lineCap = 'round';
    g.lineWidth = u * 0.13;
    for (const k of [-1, 1]) {
      const ex = x + k * w * 0.74;
      const ey = y - wall - lift;
      g.beginPath();
      g.moveTo(ex - u * 0.3, ey + u * 0.35);
      g.lineTo(ex + u * 0.34, ey - u * 0.55);
      g.moveTo(ex + u * 0.3, ey + u * 0.35);
      g.lineTo(ex - u * 0.34, ey - u * 0.55);
      g.stroke();
    }
    // The door stands open on the fire, under a little roof of its own.
    this.glowing(x - u * 0.5, y - u * 1.3, u, u * 1.3);
    g.fillStyle = 'rgba(120,48,16,0.55)';
    g.fillRect(x - u * 0.5, y - u * 0.3, u, u * 0.3);
    g.strokeStyle = wood;
    g.lineWidth = u * 0.16;
    g.lineCap = 'butt';
    g.beginPath();
    for (const k of [-1, 1]) {
      g.moveTo(x + k * u * 0.62, y);
      g.lineTo(x + k * u * 0.62, y - u * 1.45);
    }
    g.stroke();
    g.fillStyle = this.lit([212, 222, 236], wx, wy - 3);
    g.beginPath();
    g.moveTo(x - u * 1.1, y - u * 1.38);
    g.lineTo(x, y - u * 2.1);
    g.lineTo(x + u * 1.1, y - u * 1.38);
    g.lineTo(x + u * 0.9, y - u * 1.3);
    g.lineTo(x, y - u * 1.86);
    g.lineTo(x - u * 0.9, y - u * 1.3);
    g.fill();
    for (const k of [-0.72, -0.44, 0.44, 0.72]) this.glowing(x + k * w - u * 0.18, y - u * 1.08, u * 0.36, u * 0.28);
  }

  /** A pole with a rag on it. The rag is what one looks for, so it takes whatever light there is. */
  protected drawPole(wx: number, wy: number, seed: number, wind: number): void {
    const { g, t } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const lean = (((seed * 13) % 7) - 3) * 0.028 * u;
    this.blob(x, y, u * 0.22, u * 0.09, this.lit([222, 230, 240], wx, wy));
    g.lineCap = 'round';
    g.strokeStyle = this.lit([96, 74, 58], wx, wy);
    g.lineWidth = Math.max(1.5, u * 0.1);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + lean, y - u * POLE);
    g.stroke();
    // Snow on the side the wind comes from.
    g.strokeStyle = this.lit([222, 230, 240], wx, wy);
    g.lineWidth = Math.max(0.8, u * 0.035);
    g.beginPath();
    g.moveTo(x + u * 0.045, y - u * 0.2);
    g.lineTo(x + lean + u * 0.045, y - u * (POLE - 0.02));
    g.stroke();
    const top = y - u * RAG;
    const long = u * (0.62 + ((seed * 7) % 4) * 0.07);
    const f = t * (3.2 + wind * 5) + seed * 1.7;
    const rag = (style: string) => {
      g.fillStyle = style;
      g.beginPath();
      g.moveTo(x + lean, top - u * 0.13);
      g.quadraticCurveTo(x + lean - long * 0.5, top - u * (0.12 + 0.1 * Math.sin(f)), x + lean - long, top + u * (0.02 + 0.1 * Math.sin(f + 1.2)));
      g.lineTo(x + lean - long * 0.86, top + u * (0.1 + 0.1 * Math.sin(f + 1.1)));
      g.lineTo(x + lean - long * 0.98, top + u * (0.2 + 0.1 * Math.sin(f + 1.3)));
      g.quadraticCurveTo(x + lean - long * 0.45, top + u * (0.16 - 0.08 * Math.sin(f)), x + lean, top + u * 0.12);
      g.fill();
    };
    rag(this.lit([188, 52, 44], wx, wy));
    const night = 1 - this.sky[3];
    if (night > 0) rag(`rgba(206,112,104,${0.62 * night})`);
  }

  /** `broken`: it hangs by one ear, and its rope is in the snow. */
  protected drawBell(wx: number, wy: number, broken: boolean): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.62, u * 0.18, 'rgba(2,8,16,0.4)');
    g.strokeStyle = this.lit([96, 70, 50], wx, wy);
    g.lineWidth = u * 0.13;
    g.lineCap = 'round';
    g.beginPath();
    for (const k of [-1, 1]) {
      g.moveTo(x + k * u * 0.55, y);
      g.lineTo(x + k * u * 0.4, y - u * 1.75);
    }
    g.moveTo(x - u * 0.6, y - u * 1.72);
    g.lineTo(x + u * 0.6, y - u * 1.72);
    g.stroke();
    this.blob(x, y - u * 1.8, u * 0.6, u * 0.07, this.lit([216, 226, 238], wx, wy));
    const swing = Math.sin(this.t * 0.9) * u * 0.02;
    g.save();
    if (broken) {
      g.strokeStyle = this.lit([150, 128, 92], wx, wy);
      g.lineWidth = u * 0.045;
      g.beginPath();
      g.moveTo(x + u * 0.12, y + u * 0.06);
      g.quadraticCurveTo(x + u * 0.5, y + u * 0.3, x + u * 0.72, y + u * 0.08);
      g.quadraticCurveTo(x + u * 0.86, y - u * 0.04, x + u * 0.98, y + u * 0.12);
      g.stroke();
      g.translate(x - u * 0.1, y - u * 1.64);
      g.rotate(0.62);
      g.translate(-(x - u * 0.1), -(y - u * 1.64));
    }
    g.fillStyle = this.lit([150, 112, 58], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.1, y - u * 1.62);
    g.quadraticCurveTo(x - u * 0.24, y - u * 1.2, x - u * 0.34 + swing, y - u * 0.98);
    g.lineTo(x + u * 0.34 + swing, y - u * 0.98);
    g.quadraticCurveTo(x + u * 0.24, y - u * 1.2, x + u * 0.1, y - u * 1.62);
    g.fill();
    this.blob(x + swing * 2, y - u * 0.93, u * 0.08, u * 0.08, this.lit([84, 62, 40], wx, wy));
    g.restore();
  }

  protected drawWell(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) + u * 0.3;
    this.blob(x, y, u * 0.78, u * 0.24, 'rgba(2,8,16,0.4)');
    this.stones(x, y, u * 0.62, u * 0.56, wx, wy, 1);
    this.blob(x, y - u * 0.58, u * 0.66, u * 0.27, this.lit([206, 216, 230], wx, wy));
    this.blob(x, y - u * 0.56, u * 0.44, u * 0.17, 'rgb(5,10,18)');
    // The sweep, with its bucket up.
    g.strokeStyle = this.lit([98, 74, 54], wx, wy);
    g.lineWidth = u * 0.09;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x + u * 0.85, y);
    g.lineTo(x + u * 0.8, y - u * 1.6);
    g.moveTo(x + u * 1.35, y - u * 1.05);
    g.lineTo(x - u * 0.1, y - u * 2.1);
    g.stroke();
    g.lineWidth = Math.max(0.8, u * 0.025);
    g.beginPath();
    g.moveTo(x - u * 0.1, y - u * 2.1);
    g.lineTo(x - u * 0.1, y - u * 1.15);
    g.stroke();
    g.fillStyle = this.lit([128, 94, 62], wx, wy);
    g.fillRect(x - u * 0.23, y - u * 1.16, u * 0.26, u * 0.25);
  }

  /** A stone with nothing on it. `marked`: until somebody cut a word there. */
  protected drawGrave(wx: number, wy: number, seed: number, marked = false): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const tall = u * (0.55 + ((seed * 7) % 5) * 0.06);
    const lean = (((seed * 5) % 5) - 2) * u * 0.035;
    this.blob(x, y + u * 0.28, u * 0.34, u * 0.42, this.lit([200, 211, 227], wx, wy));
    this.blob(x, y + u * 0.02, u * 0.32, u * 0.1, 'rgba(2,8,16,0.35)');
    g.fillStyle = this.lit([104, 108, 118], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.22, y + u * 0.04);
    g.quadraticCurveTo(x - u * 0.26 + lean, y - tall * 0.9, x + lean, y - tall);
    g.quadraticCurveTo(x + u * 0.24 + lean, y - tall * 0.86, x + u * 0.21, y + u * 0.04);
    g.fill();
    this.blob(x + lean, y - tall, u * 0.14, u * 0.06, this.lit([218, 227, 238], wx, wy));
    if (!marked) return;
    // Four letters, not quite straight, by someone who had never made one.
    g.strokeStyle = this.lit([214, 220, 230], wx, wy);
    g.lineWidth = Math.max(1, u * 0.035);
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const lx = x - u * 0.15 + i * u * 0.1;
      const ly = y - tall * (0.5 + (i % 2) * 0.06);
      g.moveTo(lx, ly - u * 0.07);
      g.lineTo(lx + u * 0.01, ly + u * 0.07);
      g.lineTo(lx + u * 0.05, ly + u * (i % 2 ? -0.05 : 0.05));
    }
    g.stroke();
  }

  /** A milk pail on its side, left in a hurry nine years ago. */
  protected drawPail(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.42, u * 0.13, 'rgba(2,8,16,0.38)');
    g.fillStyle = this.lit([126, 84, 62], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.3, y - u * 0.3);
    g.lineTo(x + u * 0.22, y - u * 0.38);
    g.lineTo(x + u * 0.22, y + u * 0.04);
    g.lineTo(x - u * 0.3, y - u * 0.02);
    g.fill();
    this.blob(x + u * 0.22, y - u * 0.17, u * 0.1, u * 0.21, this.lit([48, 34, 32], wx, wy));
    g.strokeStyle = this.lit([150, 146, 144], wx, wy);
    g.lineWidth = Math.max(1, u * 0.04);
    g.beginPath();
    g.moveTo(x + u * 0.22, y - u * 0.38);
    g.quadraticCurveTo(x + u * 0.62, y - u * 0.2, x + u * 0.24, y + u * 0.04);
    g.stroke();
    this.blob(x - u * 0.08, y - u * 0.33, u * 0.22, u * 0.06, this.lit([218, 227, 238], wx, wy));
  }

  /** A small bell on a chewed strap, among the reeds. */
  protected drawGoatBell(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.26, u * 0.09, 'rgba(2,8,16,0.35)');
    g.strokeStyle = this.lit([104, 70, 50], wx, wy);
    g.lineWidth = u * 0.06;
    g.beginPath();
    g.moveTo(x, y - u * 0.28);
    g.quadraticCurveTo(x - u * 0.3, y - u * 0.42, x - u * 0.44, y - u * 0.04);
    g.stroke();
    g.fillStyle = this.lit([190, 146, 70], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.09, y - u * 0.3);
    g.lineTo(x + u * 0.09, y - u * 0.3);
    g.lineTo(x + u * 0.17, y - u * 0.02);
    g.lineTo(x - u * 0.17, y - u * 0.02);
    g.fill();
    this.blob(x + u * 0.03, y - u * 0.2, u * 0.03, u * 0.07, this.lit([250, 226, 160], wx, wy));
  }

  /** A cairn that has come down. */
  protected drawFallenCairn(wx: number, wy: number): void {
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy) + u * 0.25;
    this.blob(x, y, u * 0.85, u * 0.26, 'rgba(2,8,16,0.35)');
    for (const [dx, up, k] of [[-0.32, 0.12, 0], [0, 0.12, 1], [0.3, 0.12, 2], [-0.14, 0.34, 3], [0.85, 0.02, 1], [-0.8, 0.04, 2], [0.55, -0.16, 3], [-0.45, -0.2, 0], [1.1, 0.22, 2]] as const) {
      this.blob(x + dx * u, y - up * u, u * 0.2, u * 0.15, this.lit([96 + k * 9, 100 + k * 9, 110 + k * 9], wx, wy));
      this.blob(x + dx * u, y - (up + 0.1) * u, u * 0.13, u * 0.05, this.lit([214, 224, 236], wx, wy));
    }
  }

  /** The north mark: one tall stone, dragged here by somebody before there was a road. */
  protected drawMarkStone(wx: number, wy: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.75, u * 0.24, 'rgba(2,8,16,0.42)');
    const side = (from: number, to: number, c: RGB) => {
      g.fillStyle = this.lit(c, wx, wy);
      g.beginPath();
      g.moveTo(x + from * u * 0.5, y + u * 0.08);
      g.lineTo(x + from * u * 0.42, y - u * 2.1);
      g.lineTo(x + u * 0.08, y - u * 2.75);
      g.lineTo(x + to * u * 0.4, y - u * 2.0);
      g.lineTo(x + to * u * 0.52, y + u * 0.08);
      g.fill();
    };
    side(-1, 1, [84, 88, 102]);
    side(-1, 0.1, [118, 122, 136]);
    g.fillStyle = this.lit([216, 226, 238], wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.42, y - u * 2.05);
    g.lineTo(x + u * 0.08, y - u * 2.8);
    g.lineTo(x + u * 0.4, y - u * 1.98);
    g.quadraticCurveTo(x + u * 0.05, y - u * 2.35, x - u * 0.42, y - u * 2.05);
    g.fill();
  }

  /** One post of the north gate, and its leaf, standing open. */
  protected drawGatepost(wx: number, wy: number, side: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.4, u * 0.14, 'rgba(2,8,16,0.4)');
    // The leaf swings north, away from the town.
    const far = this.sy(wy - 1.5);
    g.strokeStyle = this.lit([110, 82, 58], wx, wy);
    g.lineWidth = u * 0.08;
    g.beginPath();
    for (const up of [0.25, 0.6, 0.95]) {
      g.moveTo(x, y - u * up);
      g.lineTo(x - side * u * 0.25, far - u * up);
    }
    g.moveTo(x - side * u * 0.25, far - u * 0.1);
    g.lineTo(x - side * u * 0.25, far - u * 1.1);
    g.moveTo(x, y - u * 0.25);
    g.lineTo(x - side * u * 0.25, far - u * 0.95);
    g.stroke();
    g.fillStyle = this.lit([92, 68, 50], wx, wy);
    g.fillRect(x - u * 0.14, y - u * 1.75, u * 0.28, u * 1.78);
    this.blob(x, y - u * 1.77, u * 0.19, u * 0.09, this.lit([218, 227, 238], wx, wy));
  }

  /** Stone and turf, waist high, with the drift it was built to stop. */
  protected drawDyke(wx: number, wy: number, width: number, seed: number): void {
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = u * width;
    this.stones(x, y, w, u * 0.62, wx, wy, seed);
    const snow = this.lit([208, 218, 232], wx, wy);
    const n = Math.round(width * 2);
    for (let i = 0; i <= n; i++) this.blob(x - w + (w * 2 * i) / n, y - u * (0.64 + ((i + seed) % 3) * 0.04), u * 0.62, u * 0.17, snow);
  }

  /**
   * Someone who stopped where they stood, a hundred years ago. There are hundreds,
   * so they are drawn with as little as will do. `side`: which way they were
   * facing. `mark`: a colour on them that one would notice from close by.
   */
  protected drawRanked(wx: number, wy: number, seed: number, side: 1 | -1, o: { fallen?: boolean; child?: boolean; mark?: RGB; mitten?: boolean } = {}): void {
    const { g } = this;
    const u = this.v.s * (o.child ? 0.72 : 0.96 + (seed % 5) * 0.03);
    const x = this.sx(wx);
    const y = this.sy(wy);
    // Coats from two villages, mended with whatever there was.
    const coat = (side > 0 ? WESTERN : EASTERN)[(seed * 7) % 5]!;
    const snow = this.lit([206, 211, 218], wx, wy);
    const skin = this.lit([176, 172, 172], wx, wy);
    this.blob(x + u * 0.08, y + u * 0.02, u * 0.32, u * 0.12, 'rgba(8,10,16,0.36)');
    if (o.fallen) {
      this.blob(x, y - u * 0.12, u * 0.6, u * 0.2, this.lit(coat, wx, wy));
      this.blob(x + side * u * 0.62, y - u * 0.14, u * 0.18, u * 0.17, skin);
      return;
    }
    g.fillStyle = this.lit([44, 42, 46], wx, wy);
    g.fillRect(x - u * 0.13, y - u * 0.34, u * 0.1, u * 0.34);
    g.fillRect(x + u * 0.04, y - u * 0.34, u * 0.1, u * 0.34);
    g.fillStyle = this.lit(coat, wx, wy);
    g.beginPath();
    g.moveTo(x - u * 0.16, y - u);
    g.lineTo(x + u * 0.16, y - u);
    g.lineTo(x + u * 0.29, y - u * 0.2);
    g.lineTo(x - u * 0.29, y - u * 0.2);
    g.fill();
    g.fillStyle = 'rgba(10,12,20,0.22)';
    g.beginPath();
    g.moveTo(x + u * 0.03, y - u);
    g.lineTo(x + u * 0.16, y - u);
    g.lineTo(x + u * 0.29, y - u * 0.2);
    g.lineTo(x + u * 0.07, y - u * 0.2);
    g.fill();
    if (o.mark) {
      g.fillStyle = this.lit(o.mark, wx, wy);
      g.fillRect(x - u * 0.16, y - u * 0.62, u * 0.32, u * 0.09);
      this.blob(x, y - u * 0.57, u * 0.075, u * 0.075, this.lit([238, 226, 180], wx, wy));
    }
    if (o.mitten) this.blob(x + side * u * 0.27, y - u * 0.42, u * 0.12, u * 0.14, this.lit([240, 138, 40], wx, wy));
    this.blob(x, y - u * 1.13, u * 0.19, u * 0.21, this.lit([coat[0] * 0.8, coat[1] * 0.8, coat[2] * 0.82], wx, wy));
    this.blob(x + side * u * 0.07, y - u * 1.1, u * 0.11, u * 0.13, skin);
    // Snow lies where nothing has moved.
    this.blob(x - side * u * 0.02, y - u * 1.31, u * 0.15, u * 0.06, snow);
    for (const s of [-1, 1]) this.blob(x + s * u * 0.14, y - u * 0.97, u * 0.09, u * 0.045, snow);
  }

  /** Scythes, forks and what else there was, against a trestle. */
  protected drawWeapons(wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 1.0, u * 0.2, 'rgba(8,10,16,0.35)');
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = x + (i - 2.5) * u * 0.3;
      const tip = y - u * (1.35 + ((i * 3 + seed) % 4) * 0.12);
      g.strokeStyle = this.lit([118, 92, 66], wx, wy);
      g.lineWidth = u * 0.06;
      g.beginPath();
      g.moveTo(bx, y - u * 0.04);
      g.lineTo(bx + u * 0.12, tip);
      g.stroke();
      g.strokeStyle = this.lit([176, 184, 198], wx, wy);
      g.lineWidth = u * 0.075;
      g.beginPath();
      g.moveTo(bx + u * 0.12, tip);
      if (i % 2) g.quadraticCurveTo(bx + u * 0.34, tip - u * 0.12, bx + u * 0.5, tip + u * 0.14);
      else g.lineTo(bx + u * 0.15, tip - u * 0.3);
      g.stroke();
    }
    g.strokeStyle = this.lit([92, 70, 52], wx, wy);
    g.lineWidth = u * 0.09;
    g.beginPath();
    g.moveTo(x - u * 0.95, y - u * 0.62);
    g.lineTo(x + u * 0.95, y - u * 0.62);
    g.stroke();
  }

  /** A black place in the snow, and a sleeve. */
  protected drawBurntCoat(wx: number, wy: number): void {
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.62, u * 0.3, 'rgba(24,20,20,0.75)');
    this.blob(x - u * 0.1, y - u * 0.05, u * 0.34, u * 0.15, 'rgba(8,7,8,0.9)');
    // What is left of it: a collar, an arm thrown out, and the buttons.
    const cloth = this.lit([70, 58, 52], wx, wy);
    this.blob(x - u * 0.02, y - u * 0.09, u * 0.27, u * 0.12, cloth);
    this.blob(x - u * 0.34, y + u * 0.03, u * 0.2, u * 0.07, cloth);
    for (let i = 0; i < 3; i++) this.blob(x - u * (0.12 - i * 0.1), y - u * 0.09, u * 0.025, u * 0.022, this.lit([214, 178, 96], wx, wy));
    this.blob(x + u * 0.4, y - u * 0.04, u * 0.24, u * 0.09, this.lit([96, 104, 122], wx, wy));
  }

  protected drawFence(wx: number, wy: number, width: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy - 0.5);
    const w = u * width;
    g.strokeStyle = this.lit([112, 88, 66], wx, wy);
    g.lineCap = 'round';
    g.lineWidth = u * 0.075;
    g.beginPath();
    for (const up of [0.32, 0.62]) {
      g.moveTo(x - w, y - u * up);
      g.lineTo(x + w, y - u * (up + 0.05));
    }
    for (let i = 0; i <= width * 2; i++) {
      g.moveTo(x - w + i * u, y);
      g.lineTo(x - w + i * u, y - u * 0.82);
    }
    g.stroke();
    for (let i = 0; i <= width * 2; i++) this.blob(x - w + i * u, y - u * 0.84, u * 0.08, u * 0.05, this.lit([218, 227, 238], wx, wy));
  }

  protected drawGoatShed(wx: number, wy: number, width: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const w = u * width;
    this.stones(x, y, w, u * 0.72, wx, wy, 2);
    g.fillStyle = 'rgba(8,10,16,0.85)';
    g.fillRect(x - w * 0.45, y - u * 0.62, w * 0.9, u * 0.62);
    this.turfRoof(x, y - u * 0.7, w, u * 0.55, wx, wy, 7);
  }

  protected drawGoat(wx: number, wy: number, seed: number): void {
    const { g, t } = this;
    const u = this.v.s * 0.92;
    const x = this.sx(wx);
    const y = this.sy(wy) + u * 0.2;
    const f = seed % 2 ? 1 : -1;
    const hue: RGB = seed % 3 === 0 ? [92, 78, 70] : seed % 3 === 1 ? [206, 200, 190] : [150, 128, 106];
    const coat = this.lit(hue, wx, wy);
    // It noses in the snow a while, then looks up.
    const down = Math.max(0, Math.sin(t * 0.45 + seed * 2.1)) ** 0.5;
    this.blob(x, y, u * 0.46, u * 0.13, 'rgba(2,8,16,0.4)');
    g.strokeStyle = this.lit([hue[0] * 0.7, hue[1] * 0.7, hue[2] * 0.7], wx, wy);
    g.lineWidth = u * 0.07;
    g.beginPath();
    for (const k of [-0.28, -0.18, 0.2, 0.3]) {
      g.moveTo(x + k * u, y - u * 0.3);
      g.lineTo(x + k * u, y);
    }
    g.stroke();
    this.blob(x, y - u * 0.42, u * 0.4, u * 0.21, coat);
    const hx = x + f * u * 0.5;
    const hy = y - u * (0.72 - 0.5 * down);
    g.strokeStyle = coat;
    g.lineWidth = u * 0.16;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x + f * u * 0.32, y - u * 0.48);
    g.lineTo(hx, hy);
    g.stroke();
    this.blob(hx + f * u * 0.06, hy, u * 0.14, u * 0.09, coat);
    g.strokeStyle = this.lit([72, 62, 56], wx, wy);
    g.lineWidth = Math.max(1, u * 0.045);
    g.beginPath();
    g.moveTo(hx, hy - u * 0.06);
    g.quadraticCurveTo(hx - f * u * 0.06, hy - u * 0.27, hx - f * u * 0.2, hy - u * 0.27);
    g.stroke();
  }

  protected drawBoulder(wx: number, wy: number, seed: number): void {
    const u = this.v.s * (0.75 + ((seed * 7) % 6) * 0.09);
    const x = this.sx(wx);
    const y = this.sy(wy);
    this.blob(x, y, u * 0.52, u * 0.17, 'rgba(2,8,16,0.35)');
    this.blob(x, y - u * 0.17, u * 0.44, u * 0.28, this.lit([82, 86, 98], wx, wy));
    this.blob(x - u * 0.1, y - u * 0.23, u * 0.28, u * 0.18, this.lit([108, 112, 124], wx, wy));
    this.blob(x + u * 0.03, y - u * 0.36, u * 0.31, u * 0.12, this.lit([212, 222, 236], wx, wy));
  }

  protected drawHeather(wx: number, wy: number, seed: number): void {
    const { g } = this;
    const u = this.v.s;
    const x = this.sx(wx) + (((seed * 5) % 7) - 3) * u * 0.09;
    const y = this.sy(wy) + (((seed * 3) % 5) - 2) * u * 0.09;
    g.strokeStyle = this.lit(seed % 3 ? [112, 84, 78] : [150, 128, 88], wx, wy);
    g.lineWidth = Math.max(0.8, u * 0.032);
    g.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.24;
      const l = u * (0.24 + ((i * 7 + seed) % 5) * 0.04);
      g.moveTo(x + (i - 4) * u * 0.03, y);
      g.lineTo(x + Math.cos(a) * l - u * 0.02 * Math.sin(this.t * 2 + i), y + Math.sin(a) * l);
    }
    g.stroke();
  }

  /** Snow heaped by the wind: nobody wades through that. `mist` 0..1 takes it into the white. */
  protected drawDrift(wx: number, wy: number, size: number, mist: number, seed: number): void {
    const { g } = this;
    const u = this.v.s * size;
    const x = this.sx(wx);
    const y = this.sy(wy);
    if (x < -u * 2 || x > this.w + u * 2) return;
    const wide = u * (1.7 + (seed % 3) * 0.25);
    const tall = u * (0.62 + ((seed * 5) % 4) * 0.07);
    const crest = (((seed * 7) % 5) - 2) * 0.13 * wide;
    const c = (k: RGB, a: number) => this.lit([k[0] + (206 - k[0]) * mist, k[1] + (216 - k[1]) * mist, k[2] + (230 - k[2]) * mist], wx, wy, a);
    const heap = (dx: number, w: number, h: number) => {
      g.beginPath();
      g.moveTo(x + dx - w, y + u * 0.3);
      g.bezierCurveTo(x + dx - w * 0.55, y + u * 0.2, x + dx + crest - w * 0.42, y - h, x + dx + crest, y - h);
      g.bezierCurveTo(x + dx + crest + w * 0.36, y - h, x + dx + w * 0.5, y + u * 0.2, x + dx + w, y + u * 0.3);
      g.fill();
    };
    // Bright along the crest, and falling away into its own blue shadow.
    const slope = g.createLinearGradient(0, y - tall, 0, y + u * 0.3);
    slope.addColorStop(0, c([226, 233, 243], 1));
    slope.addColorStop(0.3, c([196, 208, 227], 1));
    slope.addColorStop(0.75, c([146, 164, 196], 0.95));
    slope.addColorStop(1, c([150, 168, 198], 0));
    g.fillStyle = slope;
    heap(0, wide, tall);
  }

  /** Far out there is nothing to see but white, or, at night, dark. */
  protected drawDistance(mapW: number, mapH: number): void {
    const { g, w, h } = this;
    const day = this.sky[3];
    const c = [26 + 178 * day, 36 + 178 * day, 54 + 174 * day].map(Math.round).join(',');
    const veil = (x0: number, y0: number, x1: number, y1: number) => {
      const k = g.createLinearGradient(x0, y0, x1, y1);
      k.addColorStop(0, `rgba(${c},0)`);
      k.addColorStop(0.5, `rgba(${c},0.62)`);
      k.addColorStop(1, `rgba(${c},0.97)`);
      g.fillStyle = k;
      g.fillRect(0, 0, w, h);
    };
    const [l, r, t, b] = [this.sx(1), this.sx(mapW - 1), this.sy(0.5), this.sy(mapH - 0.5)];
    const deep = this.v.s * 7;
    if (l > 0) veil(l, 0, l - deep, 0);
    if (r < w) veil(r, 0, r + deep, 0);
    if (t > 0) veil(0, t, 0, t - deep);
    if (b < h) veil(0, b, 0, b + deep);
  }

  /** A light seen from far off through the snow. */
  protected drawFarLight(wx: number, wy: number): void {
    const { g } = this;
    const night = 1 - this.sky[3];
    if (night < 0.05) return;
    const u = this.v.s;
    const x = this.sx(wx);
    const y = this.sy(wy);
    const k = g.createRadialGradient(x, y, 0, x, y, u * 2.6);
    k.addColorStop(0, `rgba(255,190,100,${0.3 * night})`);
    k.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = k;
    g.beginPath();
    g.arc(x, y, u * 2.6, 0, TAU);
    g.fill();
  }
}
