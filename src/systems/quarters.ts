import type { GameState } from '../state/GameState';
import type { Point } from '../look/scene';

// Kronvall's lamps (docs/chapter-5-kronvall.md): Maren is failing, and quarter
// by quarter they go out. The hall at the top has no lamps to lose.

/** In the order they go dark. Each is a rectangle on the map, named by its corners. */
export const QUARTERS = ['lower', 'bread', 'ledger', 'children'] as const;
export type Quarter = (typeof QUARTERS)[number];
/** How many are dark. */
export const FLAG_QUARTERS = 'kron_quarters_dark';
/** Three evenings; the last quarter goes only if it comes to that. */
const BY_RESTING = 3;

type State = Pick<GameState, 'flags' | 'map'>;
export const quartersDark = (s: Readonly<State>): number => (s.map === 'kronvall' ? Number(s.flags[FLAG_QUARTERS] ?? 0) : 0);

export function quarterAt(n: Readonly<Record<string, number>>, p: Point): Quarter | null {
  return QUARTERS.find((q) => p.x >= n[`${q}X0`]! && p.x < n[`${q}X1`]! + 1 && p.y >= n[`${q}Y0`]! && p.y < n[`${q}Y1`]! + 1) ?? null;
}

/** Whether the lamps are out at a point on the map. */
export function lampsOut(s: Readonly<State>, n: Readonly<Record<string, number>>, p: Point): boolean {
  const dark = quartersDark(s);
  const q = dark > 0 ? quarterAt(n, p) : null;
  return q !== null && QUARTERS.indexOf(q) < dark;
}

/** An evening goes by. Returns the quarter that went dark in it. */
export function eveningInKronvall(s: GameState): Quarter | null {
  const dark = quartersDark(s);
  if (s.map !== 'kronvall' || dark >= BY_RESTING) return null;
  s.flags[FLAG_QUARTERS] = dark + 1;
  return QUARTERS[dark]!;
}
