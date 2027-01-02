// What the look needs to know about a place in order to draw it. No game rules
// and no DOM in here: One Night's simulation uses these too, and any other
// page that can fill in a Scene can be drawn the same way.

/** What a square of the ground is. */
export const ICE = 0;
export const LAND = 1;
export const ROCK = 2;

/** What the ice on it is like. Only read where the ground is ICE. */
export const OPEN = 0;
export const THIN = 1;
export const SOLID = 2;

export interface Point {
  x: number;
  y: number;
}

export interface Body extends Point {
  vx: number;
  vy: number;
}

export interface Fire extends Point {
  /** How far its light and warmth reach. */
  r: number;
}

/** A place, as a grid of squares, row by row. Positions are in squares; y grows toward the viewer. */
export interface Scene {
  w: number;
  h: number;
  ground: ArrayLike<number>;
  ice: ArrayLike<number>;
  /** 0..1: how cracked the ice is. */
  stress: ArrayLike<number>;
  /** 0..255: how much of the ground is laid with stone. */
  paved?: ArrayLike<number>;
  /** Somebody sweeps it: no snow lies on the stones. */
  swept?: boolean;
  /** There is no snow: grass on the ground, leaves on the birches, and the sky in the water. */
  spring?: boolean;
  /** 0..1: recently worked on by magic. */
  glow: ArrayLike<number>;
  /** Who the picture is about: it is lightest round them. */
  focus: Point;
  fires: readonly Fire[];
}

/** Light from the sky, and how much of it there is (0: a moonlit night). */
export type Sky = readonly [r: number, g: number, b: number, amount: number];

export interface View {
  camX: number;
  camY: number;
  /** Screen pixels (CSS) per square, and how much the ground is tilted away. */
  s: number;
  ys: number;
}
