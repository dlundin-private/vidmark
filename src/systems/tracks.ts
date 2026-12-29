import type { Tile } from '../state/tile';

// The tracks a fled pack leaves in the snow.

/** Saved form of where the fled wolves were: "x,y;x,y". */
export function encodeTrackStarts(tiles: readonly Tile[]): string {
  return tiles.map((t) => `${t.x},${t.y}`).join(';');
}

/** From where each wolf turned, a wavering line north toward the far shore, `length` squares long. */
export function trackTiles(encoded: string, length = 12): Set<string> {
  const tiles = new Set<string>();
  for (const part of encoded.split(';')) {
    const [x, y] = part.split(',').map(Number);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    for (let i = 1; i <= length; i++) tiles.add(`${x! + (Math.floor(i / 4) % 2)},${y! - i}`);
  }
  return tiles;
}
