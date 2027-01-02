import type { RGB } from './brush';
import { City } from './city';
import type { Body } from './scene';

// The people of Vidmark, the same whichever page they are on: Signe, Lilja,
// and those who live in Kallsjö, Järnfors, Runhem, on Gråslätten and in Kronvall. Where they are and why is up to the game.

export type Villager = 'torvald' | 'ebbe' | 'hermit' | 'gerda' | 'olle' | 'hollow' | 'edda' | 'brita' | 'halvar' | 'gudmund' | 'clerk' | 'arn' | 'knut' | 'thief' | 'ylva' | 'ragna' | 'eskil' | 'sten' | 'hedda' | 'nils' | 'vidar' | 'warden' | 'neighbour-a' | 'neighbour-b' | 'gorge-a' | 'gorge-b' | 'ansgar' | 'jon' | 'marta' | 'elof' | 'gunnel' | 'birger' | 'tyra' | 'east-a' | 'east-b' | 'west-a' | 'west-b' | 'west-child' | 'east-armed' | 'west-armed'
  | 'alma' | 'sweeper' | 'soup' | 'baker' | 'books' | 'matron' | 'basin' | 'tove' | 'kron-a' | 'kron-b' | 'kron-c' | 'kron-d' | 'kron-child';
type Turned = Body & { face: number };

const VILLAGERS: Record<Villager, { size: number; coat: RGB; hood: RGB; wide: number }> = {
  torvald: { size: 1.14, coat: [176, 128, 58], hood: [92, 70, 48], wide: 0.06 },
  ebbe: { size: 1.02, coat: [74, 104, 134], hood: [150, 150, 150], wide: 0 },
  hermit: { size: 1.05, coat: [96, 76, 58], hood: [120, 100, 80], wide: 0.14 },
  gerda: { size: 0.86, coat: [104, 62, 100], hood: [198, 190, 184], wide: 0.12 },
  olle: { size: 1.1, coat: [40, 42, 52], hood: [24, 25, 32], wide: 0.03 },
  hollow: { size: 1.06, coat: [126, 120, 112], hood: [110, 104, 100], wide: 0.04 },
  edda: { size: 0.98, coat: [92, 112, 96], hood: [226, 220, 206], wide: 0.08 },
  brita: { size: 0.8, coat: [70, 64, 84], hood: [222, 218, 214], wide: 0.14 },
  halvar: { size: 1.08, coat: [118, 112, 104], hood: [150, 148, 146], wide: 0.05 },
  gudmund: { size: 1.12, coat: [140, 132, 118], hood: [86, 78, 72], wide: 0.08 },
  clerk: { size: 1.02, coat: [38, 44, 66], hood: [30, 32, 44], wide: 0 },
  arn: { size: 0.68, coat: [142, 118, 92], hood: [120, 84, 56], wide: 0.08 },
  knut: { size: 1.12, coat: [96, 58, 42], hood: [54, 44, 40], wide: 0.02 },
  ylva: { size: 1.04, coat: [168, 84, 58], hood: [236, 214, 176], wide: 0.12 },
  ragna: { size: 0.88, coat: [58, 82, 74], hood: [226, 222, 214], wide: 0.1 },
  eskil: { size: 0.72, coat: [70, 122, 148], hood: [206, 84, 60], wide: 0.06 },
  sten: { size: 1.1, coat: [84, 78, 70], hood: [58, 52, 50], wide: 0.1 },
  hedda: { size: 1, coat: [122, 106, 62], hood: [96, 128, 110], wide: 0.09 },
  nils: { size: 1.1, coat: [146, 122, 88], hood: [150, 92, 62], wide: 0.06 },
  vidar: { size: 1.14, coat: [112, 118, 130], hood: [74, 80, 94], wide: 0.02 },
  warden: { size: 1.08, coat: [92, 98, 112], hood: [58, 62, 76], wide: 0.03 },
  'neighbour-a': { size: 1, coat: [128, 74, 82], hood: [206, 186, 150], wide: 0.09 },
  'neighbour-b': { size: 1.08, coat: [82, 96, 72], hood: [112, 82, 60], wide: 0.04 },
  'gorge-a': { size: 0.98, coat: [92, 100, 122], hood: [168, 156, 150], wide: 0.07 },
  'gorge-b': { size: 1.09, coat: [104, 92, 80], hood: [70, 72, 82], wide: 0.02 },
  ansgar: { size: 1, coat: [116, 104, 92], hood: [206, 204, 200], wide: 0.03 },
  jon: { size: 0.98, coat: [150, 116, 78], hood: [120, 92, 66], wide: 0.04 },
  marta: { size: 1.02, coat: [152, 108, 78], hood: [222, 210, 186], wide: 0.08 },
  elof: { size: 1.1, coat: [76, 90, 116], hood: [132, 98, 66], wide: 0 },
  gunnel: { size: 1.04, coat: [146, 96, 60], hood: [178, 172, 164], wide: 0.08 },
  birger: { size: 1.12, coat: [70, 88, 108], hood: [160, 158, 156], wide: 0.07 },
  tyra: { size: 0.7, coat: [98, 116, 142], hood: [196, 150, 84], wide: 0.09 },
  'east-a': { size: 1.09, coat: [140, 110, 76], hood: [104, 74, 52], wide: 0.04 },
  'east-b': { size: 1, coat: [156, 122, 88], hood: [214, 200, 170], wide: 0.09 },
  'west-a': { size: 1.1, coat: [78, 94, 116], hood: [84, 74, 66], wide: 0.03 },
  'west-b': { size: 1.01, coat: [96, 110, 134], hood: [196, 186, 172], wide: 0.08 },
  'west-child': { size: 0.86, coat: [88, 104, 128], hood: [130, 100, 70], wide: 0.04 },
  'east-armed': { size: 1.09, coat: [132, 104, 74], hood: [92, 68, 50], wide: 0.03 },
  'west-armed': { size: 1.09, coat: [72, 88, 110], hood: [78, 70, 64], wide: 0.03 },
  // Everyone in Kronvall has been given the same good grey cloth.
  alma: { size: 1.01, coat: [150, 86, 62], hood: [128, 92, 66], wide: 0.06 },
  sweeper: { size: 1.06, coat: [126, 138, 158], hood: [86, 94, 112], wide: 0.03 },
  soup: { size: 1, coat: [132, 142, 158], hood: [228, 226, 220], wide: 0.13 },
  baker: { size: 1.06, coat: [222, 220, 214], hood: [236, 234, 228], wide: 0.1 },
  books: { size: 1.16, coat: [104, 114, 138], hood: [70, 78, 98], wide: 0 },
  matron: { size: 1.03, coat: [136, 146, 164], hood: [234, 232, 228], wide: 0.16 },
  basin: { size: 0.97, coat: [124, 134, 150], hood: [218, 218, 218], wide: 0.08 },
  tove: { size: 1, coat: [128, 138, 156], hood: [206, 158, 92], wide: 0.06 },
  'kron-a': { size: 1.04, coat: [122, 134, 154], hood: [90, 98, 114], wide: 0.04 },
  'kron-b': { size: 0.98, coat: [132, 142, 160], hood: [176, 166, 154], wide: 0.08 },
  'kron-c': { size: 1, coat: [116, 128, 148], hood: [204, 202, 200], wide: 0.06 },
  'kron-d': { size: 1.1, coat: [110, 120, 142], hood: [104, 88, 76], wide: 0.02 },
  'kron-child': { size: 0.68, coat: [136, 146, 166], hood: [172, 52, 46], wide: 0.08 },
  thief: { size: 1.06, coat: [70, 66, 62], hood: [42, 40, 42], wide: 0.02 },
};

export class Cast extends City {
  /** `coat`: she still has the red one. */
  protected signe(b: Turned, stride: number, o: { coat: boolean; water: boolean; cold: boolean }): void {
    this.person(b, stride, { size: 1, coat: o.coat ? [212, 44, 34] : [112, 118, 134], hood: o.coat ? [176, 32, 28] : [96, 70, 48], skin: [238, 200, 172], wide: o.coat ? 0.1 : -0.05, water: o.water, ...(o.coat ? { scarf: [240, 196, 120] as RGB } : {}), shiver: o.cold ? 1 : 0 });
  }

  /** `known`: Signe knows who she is. */
  protected lilja(b: Turned, stride: number, o: { known: boolean; hollow: boolean; water: boolean; cold: boolean }): void {
    const { known, hollow } = o;
    this.person(b, stride, { size: 0.74, coat: hollow ? [120, 120, 126] : known ? [240, 138, 40] : [124, 116, 112], hood: hollow ? [150, 150, 156] : known ? [250, 208, 80] : [146, 140, 130], skin: [240, 205, 180], wide: 0.1, water: o.water, shiver: o.cold ? 1 : 0, blank: hollow || !known });
  }

  /** `blank`: nobody left inside. `bare`: with nothing in their hands. */
  protected villager(who: Villager, b: Turned, stride: number, blank: boolean, bare = false): void {
    const k = VILLAGERS[who];
    const { x, y } = b;
    const grey = (c: RGB): RGB => (blank ? [c[0] * 0.3 + 78, c[1] * 0.3 + 80, c[2] * 0.3 + 86] : c);
    this.person(b, stride, { size: k.size, coat: grey(k.coat), hood: grey(k.hood), skin: blank ? [186, 180, 178] : [232, 196, 170], wide: k.wide, water: false, shiver: 0, blank });
    if (blank || bare) return;
    const { g } = this;
    const u = this.v.s * k.size;
    const px = this.sx(x);
    const py = this.sy(y);
    if (who === 'brita') {
      // The bowl, always on its way to him.
      this.blob(px + u * 0.2, py - u * 0.62, u * 0.13, u * 0.075, this.lit([196, 170, 130], x, y));
      this.blob(px + u * 0.2, py - u * 0.65, u * 0.09, u * 0.04, this.lit([240, 226, 190], x, y));
    }
    if (who === 'gudmund') {
      // A mason's hammer in his belt.
      g.strokeStyle = this.lit([110, 80, 50], x, y);
      g.lineWidth = u * 0.05;
      g.beginPath();
      g.moveTo(px - u * 0.24, py - u * 0.3);
      g.lineTo(px - u * 0.2, py - u * 0.68);
      g.stroke();
      g.fillStyle = this.lit([150, 156, 168], x, y);
      g.fillRect(px - u * 0.32, py - u * 0.74, u * 0.24, u * 0.1);
    }
    if (who === 'ylva') {
      // An apron, and the pail she puts down for nobody but Signe.
      g.fillStyle = this.lit([224, 212, 190], x, y);
      g.fillRect(px - u * 0.13, py - u * 0.56, u * 0.26, u * 0.32);
      g.fillStyle = this.lit([128, 96, 62], x, y);
      g.fillRect(px + u * 0.27, py - u * 0.36, u * 0.2, u * 0.22);
      this.blob(px + u * 0.37, py - u * 0.36, u * 0.1, u * 0.04, this.lit([214, 226, 232], x, y));
    }
    if (who === 'sten') {
      // The spade.
      g.strokeStyle = this.lit([120, 90, 58], x, y);
      g.lineWidth = u * 0.055;
      g.beginPath();
      g.moveTo(px + u * 0.4, py - u * 0.2);
      g.lineTo(px + u * 0.36, py - u * 1.05);
      g.stroke();
      g.fillStyle = this.lit([128, 134, 146], x, y);
      g.fillRect(px + u * 0.31, py - u * 0.24, u * 0.19, u * 0.26);
    }
    if (who === 'sweeper') {
      g.strokeStyle = this.lit([136, 104, 68], x, y);
      g.lineWidth = u * 0.05;
      g.beginPath();
      g.moveTo(px + u * 0.48, py - u * 0.04);
      g.lineTo(px + u * 0.26, py - u * 1.05);
      g.stroke();
      g.strokeStyle = this.lit([176, 142, 86], x, y);
      g.lineWidth = u * 0.16;
      g.beginPath();
      g.moveTo(px + u * 0.5, py + u * 0.04);
      g.lineTo(px + u * 0.45, py - u * 0.2);
      g.stroke();
    }
    if (who === 'tove') {
      // The tray, on her head.
      this.blob(px, py - u * 1.42, u * 0.44, u * 0.09, this.lit([150, 112, 74], x, y));
      for (const k of [-0.24, 0, 0.24]) this.blob(px + u * k, py - u * 1.5, u * 0.13, u * 0.09, this.lit([206, 156, 96], x, y));
    }
    if (who === 'soup' || who === 'basin') {
      // A bowl; a basin.
      const k = who === 'basin' ? 1.5 : 1;
      this.blob(px + u * 0.2, py - u * 0.6, u * 0.13 * k, u * 0.075 * k, this.lit([178, 172, 164], x, y));
      this.blob(px + u * 0.2, py - u * 0.63, u * 0.1 * k, u * 0.045 * k, this.lit(who === 'basin' ? [206, 222, 232] : [214, 170, 110], x, y));
    }
    if (who === 'alma' || who === 'books') {
      for (let i = 0; i < (who === 'alma' ? 4 : 1); i++) {
        g.fillStyle = this.lit(i % 2 ? [92, 60, 54] : [74, 82, 108], x, y);
        g.fillRect(px - u * (0.2 - (i % 2) * 0.03), py - u * (0.6 + i * 0.09), u * 0.4, u * 0.085);
      }
    }
    if (who === 'nils') {
      // A mallet, and nothing to hit.
      g.strokeStyle = this.lit([120, 90, 58], x, y);
      g.lineWidth = u * 0.05;
      g.beginPath();
      g.moveTo(px - u * 0.32, py - u * 0.52);
      g.lineTo(px - u * 0.34, py - u * 0.18);
      g.stroke();
      g.fillStyle = this.lit([150, 116, 76], x, y);
      g.fillRect(px - u * 0.45, py - u * 0.2, u * 0.23, u * 0.14);
    }
    if (who === 'olle' || who === 'clerk') {
      // The book.
      g.fillStyle = this.lit([150, 40, 34], x, y);
      g.fillRect(px - u * 0.17, py - u * 0.72, u * 0.34, u * 0.22);
      g.fillStyle = this.lit([232, 222, 200], x, y);
      g.fillRect(px - u * 0.14, py - u * 0.75, u * 0.28, u * 0.07);
    }
    if (who === 'torvald' || who === 'hermit' || who === 'ragna' || who === 'vidar' || who === 'warden' || who === 'east-armed' || who === 'west-armed') {
      g.strokeStyle = this.lit([110, 80, 50], x, y);
      g.lineWidth = u * 0.055;
      g.beginPath();
      g.moveTo(px + u * 0.42, py);
      g.lineTo(px + u * 0.36, py - u * 1.35);
      g.stroke();
    }
  }

  /** Someone who sits: the lower half is folded away. */
  protected seated(p: { x: number; y: number }, f: () => void): void {
    const { g } = this;
    const { s } = this.v;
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

  /** A grey blanket round the shoulders of someone who sits. */
  protected shawl(p: { x: number; y: number }): void {
    const { s } = this.v;
    const c = this.lit([150, 118, 92], p.x, p.y);
    this.blob(this.sx(p.x), this.sy(p.y) - s * 0.3, s * 0.42, s * 0.32, c);
    this.blob(this.sx(p.x), this.sy(p.y) - s * 0.36, s * 0.13, s * 0.22, this.lit([104, 78, 62], p.x, p.y));
  }

  /**
   * Someone with a pry-bar or a staff, who will use it. `state` as a wolf's: 'tell' lifts
   * the bar, 'lunge' swings it, 'rest', 'stunned' and 'yield' have it down.
   * `fall` 0..1: gone through what was under them.
   */
  protected thief(who: 'knut' | 'thief' | 'vidar' | 'warden' | 'east-armed' | 'west-armed', b: Turned, stride: number, state: string, fall: number): void {
    const { g } = this;
    const u = this.v.s * VILLAGERS[who].size;
    const down = state === 'stunned' || state === 'yield';
    g.save();
    if (fall > 0) {
      g.beginPath();
      g.rect(this.sx(b.x) - u * 2, this.sy(b.y) - u * 3, u * 4, u * 3.1);
      g.clip();
      g.translate(0, fall * u * 1.6);
    }
    // On their knees: the lower half is folded away.
    if (down) {
      g.beginPath();
      g.rect(this.sx(b.x) - u * 2, this.sy(b.y) - u * 3, u * 4, u * 3.1);
      g.clip();
      g.translate(0, u * 0.34);
    }
    this.villager(who, b, stride, state === 'blank', true);
    g.restore();
    if (fall > 0) return;
    const x = this.sx(b.x);
    const y = this.sy(b.y);
    const side = Math.cos(b.face) < 0 ? -1 : 1;
    // The bar: over the shoulder, lifted, swung, or dropped.
    const [ax, ay, bx, by] = down || state === 'blank' || state === 'flee' ? [0.3, 0.02, 0.98, 0.1] : state === 'tell' ? [0.16, -0.95, 0.02, -1.95] : state === 'lunge' ? [0.2, -0.72, 1.12, -0.5] : [0.26, -0.5, 0.42, -1.4];
    if (state === 'flee') return;
    const staff = who !== 'knut' && who !== 'thief';
    // A staff is longer, and held nearer the middle.
    const k = staff ? 0.4 : 0;
    g.strokeStyle = this.lit(staff ? [150, 112, 70] : [128, 134, 148], b.x, b.y);
    g.lineCap = 'round';
    g.lineWidth = u * 0.075;
    g.beginPath();
    g.moveTo(x + side * u * (ax - (bx - ax) * k), y + u * (ay - (by - ay) * k));
    g.lineTo(x + side * u * (bx + (bx - ax) * k * 0.6), y + u * (by + (by - ay) * k * 0.6));
    g.stroke();
  }
}
