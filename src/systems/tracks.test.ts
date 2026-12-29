import { describe, expect, it } from 'vitest';
import { encodeTrackStarts, trackTiles } from './tracks';

describe('tracks', () => {
  it('run north from where each wolf turned, and survive saving', () => {
    const tiles = trackTiles(encodeTrackStarts([{ x: 5, y: 20 }, { x: 9, y: 18 }]), 6);
    expect(tiles.size).toBe(12);
    expect(tiles.has('5,19') && tiles.has('9,17')).toBe(true);
    expect(trackTiles('').size).toBe(0);
  });
});
