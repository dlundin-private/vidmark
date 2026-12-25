import { type Night, type Prep } from './sim';

// The evening before the night, and who is there the morning after. Asking
// someone for help takes an hour of light, and there are three. Taking
// everything from them takes no time at all. No pictures and no words here.

export type Who = 'torvald' | 'ebbe' | 'hermit' | 'gerda' | 'olle';
/** Two ways to be helped: what costs them something they can't get back, or what doesn't. */
export type Help = 'gift' | 'small';

export const HOURS = 3;
/** Power from one life, spent once. */
export const LIFE = 6;
const SEEN_WITHIN = 6.5;
const TALK_WITHIN = 2.1;

export const PEOPLE: readonly { id: Who; x: number; y: number }[] = [
  { id: 'torvald', x: 14.4, y: 79.6 },
  { id: 'ebbe', x: 9.4, y: 86.4 },
  { id: 'hermit', x: 23, y: 87.4 },
  { id: 'gerda', x: 16.6, y: 92 },
  { id: 'olle', x: 28.6, y: 88.2 },
];

export class Evening {
  light = HOURS;
  farewell: Prep['farewell'] = null;
  readonly helped = new Map<Who, Help>();
  readonly taken = new Set<Who>();
  /** Whoever saw her do it, the whole village knows by the time she turns round. */
  seen: Who | null = null;

  /** Who she is close enough to speak to. */
  near(x: number, y: number): Who | null {
    let best: Who | null = null;
    let bd = TALK_WITHIN;
    for (const p of PEOPLE) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) {
        bd = d;
        best = p.id;
      }
    }
    return best;
  }

  canAsk(who: Who): boolean {
    return this.light > 0 && !this.helped.has(who) && !this.taken.has(who) && this.seen === null;
  }

  ask(who: Who, help: Help): boolean {
    if (!this.canAsk(who)) return false;
    this.light--;
    this.helped.set(who, help);
    return true;
  }

  take(who: Who): boolean {
    if (this.taken.has(who)) return false;
    this.taken.add(who);
    const p = PEOPLE.find((q) => q.id === who)!;
    if (this.seen === null && PEOPLE.some((q) => q.id !== who && !this.taken.has(q.id) && Math.hypot(q.x - p.x, q.y - p.y) < SEEN_WITHIN)) this.seen = who;
    return true;
  }

  /** What she takes with her onto the ice. */
  prep(): Prep {
    const gift = (w: Who) => this.helped.get(w) === 'gift' && !this.taken.has(w);
    const small = (w: Who) => this.helped.get(w) === 'small' && !this.taken.has(w);
    const has = (w: Who) => this.taken.has(w);
    return {
      // What was given stays given, even if the rest was taken afterwards.
      hearth: this.helped.get('ebbe') === 'gift' ? 2 : 0,
      reserve: this.taken.size * LIFE + (small('torvald') ? 2 : 0),
      echoes: this.taken.size,
      route: has('hermit') ? 2 : gift('hermit') ? 1 : 0,
      crates: small('hermit'),
      bait: small('ebbe'),
      maren: gift('gerda') || has('gerda'),
      shawl: small('gerda'),
      braziers: has('olle') ? 'none' : gift('olle') ? 'all' : 'first',
      homeFire: !has('torvald'),
      father: gift('torvald'),
      freeMend: has('ebbe'),
      iceSense: has('torvald'),
      early: this.light,
      farewell: this.farewell,
    };
  }
}

/** What the morning knows about the night. */
export interface Aftermath {
  evening: Evening;
  night: Pick<Night, 'kept' | 'echoes' | 'wounds'> & { lilja: { hollow: boolean } };
}
