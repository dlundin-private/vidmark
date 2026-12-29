/** A whole square on the map. +x runs right (east), +y runs down (south). */
export interface Tile {
  x: number;
  y: number;
}

/** A rectangle of squares: x..x+w-1 by y..y+h-1. */
export interface Footprint {
  x: number;
  y: number;
  w: number;
  h: number;
}
