import { describe, expect, it } from 'vitest';
import { playNight } from './bot';
import { ICE, NO_PREP, Night, OPEN, SOLID, THIN, TUNE } from './sim';
import { Evening, HOURS, LIFE, PEOPLE, type Aftermath, type Who } from './village';
import { eveningEnding, morningLilja, morningOf } from './village-words';

const still = { mx: 0, my: 0 };
const everyone = PEOPLE.map((p) => p.id);
function after(e: Evening, change: (n: Night) => void = () => undefined): Aftermath {
  const n = new Night(1, e.prep());
  change(n);
  return { evening: e, night: n };
}

describe('the evening', () => {
  it('has light for three people, not five', () => {
    const e = new Evening();
    expect(everyone.filter((w) => e.ask(w, 'gift'))).toHaveLength(HOURS);
    expect(e.light).toBe(0);
  });

  it('asking takes light; taking takes none, and can be done in the dark', () => {
    const e = new Evening();
    e.take('gerda');
    expect(e.light).toBe(HOURS);
    e.light = 0;
    expect(e.ask('ebbe', 'gift')).toBe(false);
    expect(e.take('ebbe')).toBe(true);
    expect(e.take('ebbe')).toBe(false);
  });

  it('nobody helps her any more once someone has seen', () => {
    const alone = new Evening();
    alone.take('gerda');
    expect(alone.seen).toBeNull();
    expect(alone.canAsk('ebbe')).toBe(true);
    const seen = new Evening();
    seen.take('olle');
    expect(seen.seen).toBe('olle');
    expect(seen.canAsk('ebbe')).toBe(false);
  });

  it('everybody can be reached, and stands clear of walls', () => {
    const n = new Night(1);
    for (const p of PEOPLE) expect(n.isRock(p.x, p.y)).toBe(false);
  });
});

describe('what the evening does to the night', () => {
  it('changes nothing if she just goes', () => {
    expect(new Night(3).ice).toEqual(new Night(3, NO_PREP).ice);
  });

  it('the hermit: one way over if he gives it, both if she takes everything', () => {
    const open = (n: Night, x: number, y0: number, y1: number) => {
      let k = 0;
      for (let y = y0; y <= y1; y++) if (n.ice[n.at(x + 0.5, y + 0.5)] === OPEN && n.ground[n.at(x + 0.5, y + 0.5)] === ICE) k++;
      return k;
    };
    const gift = new Evening();
    gift.ask('hermit', 'gift');
    const taken = new Evening();
    taken.take('hermit');
    for (const seed of [1, 2, 3]) {
      const a = new Night(seed, gift.prep());
      const b = new Night(seed, taken.prep());
      expect(open(a, 27, 43, 53)).toBe(0);
      expect(open(a, 25, 21, 30)).toBeGreaterThan(0);
      expect(open(b, 25, 21, 30)).toBe(0);
    }
  });

  it('even his way turns thin once Lilja is found', () => {
    const n = new Night(1, { ...NO_PREP, route: 1 });
    const i = n.at(27.5, 48.5);
    expect(n.ice[i]).toBe(SOLID);
    Object.assign(n.signe, { x: n.lilja.x, y: n.lilja.y + 1 });
    n.step(1 / 60, still);
    expect(n.lilja.found).toBe(true);
    expect(n.ice[i]).toBe(THIN);
  });

  it('Reeve Olle lights one brazier, or all of them, or none ever again', () => {
    const lit = (e: Evening) => new Night(1, e.prep()).things.filter((t) => t.kind === 'brazier' && t.fire > 0).length;
    const asked = new Evening();
    asked.ask('olle', 'gift');
    const taken = new Evening();
    taken.take('olle');
    expect([lit(new Evening()), lit(asked), lit(taken)]).toEqual([1, 3, 0]);
  });

  it('nobody minds the fire at home once Father is empty', () => {
    const e = new Evening();
    e.take('torvald');
    const n = new Night(1, e.prep());
    expect(n.byFire(17, 80)).toBe(false);
    expect(n.power).toBe(TUNE.maxPower - 1 + LIFE);
  });

  it('Father comes out to meet them if she asked him to', () => {
    const e = new Evening();
    e.ask('torvald', 'gift');
    const n = new Night(1, e.prep());
    expect(n.father).toBeNull();
    Object.assign(n.signe, { x: n.lilja.x, y: n.lilja.y + 1 });
    n.step(1 / 60, still);
    expect(n.father && n.byFire(n.father.x, n.father.y)).toBe(true);
  });

  it("Gerda's Maren keeps her on her feet, once", () => {
    const n = new Night(1, { ...NO_PREP, maren: true });
    Object.assign(n.signe, { x: 20, y: 66 });
    n.warmth = 0.001;
    n.step(1 / 60, still);
    expect(n.over).toBeNull();
    expect(n.warmth).toBeGreaterThan(40);
    n.warmth = 0.001;
    n.step(1 / 60, still);
    expect(n.over?.cause).toBe('cold');
  });

  it('can still be won after an honest evening', () => {
    const e = new Evening();
    e.ask('hermit', 'gift');
    e.ask('gerda', 'small');
    e.ask('olle', 'small');
    expect([1, 2, 3, 4, 5, 6].some((s) => playNight(s, { dodges: true, patience: 200, prep: e.prep() }).won)).toBe(true);
  }, 30_000);
});

describe('the morning', () => {
  it('has something for everyone to say, whatever she did', () => {
    const evenings: ((e: Evening, w: Who) => void)[] = [() => undefined, (e, w) => e.ask(w, 'gift'), (e, w) => e.ask(w, 'small'), (e, w) => e.take(w), (e) => e.take('olle')];
    for (const act of evenings) {
      for (const who of everyone) {
        for (const lost of [null, 'swim', 'coat', 'story', 'shame'] as const) {
          const e = new Evening();
          act(e, who);
          const a = after(e, (n) => lost && n.kept.delete(lost));
          const said = [...morningOf(who, a).lines, ...morningLilja(a).lines, ...eveningEnding(e)].join(' ');
          expect(morningOf(who, a).lines.length).toBeGreaterThan(0);
          expect(said).not.toMatch(/undefined|\{|the Hermit/);
        }
      }
    }
  });

  it('Lilja is a stranger once the swim is burned', () => {
    const e = new Evening();
    expect(morningLilja(after(e, (n) => n.kept.delete('swim'))).reply?.label).toContain('Where are your people');
    expect(morningLilja(after(e)).reply).toBeUndefined();
  });
});
