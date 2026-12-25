import type { RGB } from './brush';
import { Props } from './props';
import type { Body } from './scene';

// The people of Vidmark, the same whichever page they are on: Signe, Lilja,
// and those who live in Kallsjö. Where they are and why is up to the game.

export type Villager = 'torvald' | 'ebbe' | 'hermit' | 'gerda' | 'olle' | 'hollow';
type Turned = Body & { face: number };

const VILLAGERS: Record<Villager, { size: number; coat: RGB; hood: RGB; wide: number }> = {
  torvald: { size: 1.14, coat: [176, 128, 58], hood: [92, 70, 48], wide: 0.06 },
  ebbe: { size: 1.02, coat: [74, 104, 134], hood: [150, 150, 150], wide: 0 },
  hermit: { size: 1.05, coat: [96, 76, 58], hood: [120, 100, 80], wide: 0.14 },
  gerda: { size: 0.86, coat: [104, 62, 100], hood: [198, 190, 184], wide: 0.12 },
  olle: { size: 1.1, coat: [40, 42, 52], hood: [24, 25, 32], wide: 0.03 },
  hollow: { size: 1.06, coat: [126, 120, 112], hood: [110, 104, 100], wide: 0.04 },
};

export class Cast extends Props {
  /** `coat`: she still has the red one. */
  protected signe(b: Turned, stride: number, o: { coat: boolean; water: boolean; cold: boolean }): void {
    this.person(b, stride, { size: 1, coat: o.coat ? [212, 44, 34] : [112, 118, 134], hood: o.coat ? [176, 32, 28] : [96, 70, 48], skin: [238, 200, 172], wide: o.coat ? 0.1 : -0.05, water: o.water, ...(o.coat ? { scarf: [240, 196, 120] as RGB } : {}), shiver: o.cold ? 1 : 0 });
  }

  /** `known`: Signe knows who she is. */
  protected lilja(b: Turned, stride: number, o: { known: boolean; hollow: boolean; water: boolean; cold: boolean }): void {
    const { known, hollow } = o;
    this.person(b, stride, { size: 0.74, coat: hollow ? [120, 120, 126] : known ? [240, 138, 40] : [124, 116, 112], hood: hollow ? [150, 150, 156] : known ? [250, 208, 80] : [146, 140, 130], skin: [240, 205, 180], wide: 0.1, water: o.water, shiver: o.cold ? 1 : 0, blank: hollow || !known });
  }

  /** `blank`: nobody left inside. */
  protected villager(who: Villager, b: Turned, stride: number, blank: boolean): void {
    const k = VILLAGERS[who];
    const { x, y } = b;
    const grey = (c: RGB): RGB => (blank ? [c[0] * 0.3 + 78, c[1] * 0.3 + 80, c[2] * 0.3 + 86] : c);
    this.person(b, stride, { size: k.size, coat: grey(k.coat), hood: grey(k.hood), skin: blank ? [186, 180, 178] : [232, 196, 170], wide: k.wide, water: false, shiver: 0, blank });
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
}
