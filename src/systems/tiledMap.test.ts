import { describe, expect, it } from 'vitest';
import { parseTiledMap, type TiledJson } from './tiledMap';

function tinyMap(): TiledJson {
  return {
    orientation: 'orthogonal',
    width: 3,
    height: 2,
    tilewidth: 16,
    tileheight: 16,
    properties: [{ name: 'spawnX', value: 1 }, { name: 'spawnY', value: 0 }],
    tilesets: [{ firstgid: 1, name: 'tiles' }],
    layers: [
      { type: 'tilelayer', name: 'ground', width: 3, height: 2, data: [1, 2, 3, 0, 5, 0x80000001] },
      {
        type: 'objectgroup',
        name: 'objects',
        objects: [{ id: 7, name: 'boathouse', x: 16, y: 0, width: 32, height: 16 }],
      },
      { type: 'tilelayer', name: 'collision', width: 3, height: 2, data: [0, 8, 8, 0, 0, 0] },
    ],
  };
}

describe('parseTiledMap', () => {
  it('reads ground frames, ignoring flip flags', () => {
    expect(parseTiledMap(tinyMap()).ground).toEqual([0, 1, 2, -1, 4, 0]);
  });

  it('reads collision and treats outside the map as blocked', () => {
    const map = parseTiledMap(tinyMap());
    expect(map.isBlocked(0, 0)).toBe(false);
    expect(map.isBlocked(1, 0)).toBe(true);
    expect(map.isBlocked(5, 5)).toBe(true);
  });

  it('converts object coordinates to footprints in squares', () => {
    const [obj] = parseTiledMap(tinyMap()).objects;
    expect(obj).toEqual({ id: 7, name: 'boathouse', type: 'boathouse', npc: null, broken: false, rest: false, inspect: null, show: null, changes: null, footprint: { x: 1, y: 0, w: 2, h: 1 } });
  });

  it('reads the spawn tile from map properties', () => {
    expect(parseTiledMap(tinyMap()).spawn).toEqual({ x: 1, y: 0 });
  });

  it('rejects maps that are not seen from above', () => {
    expect(() => parseTiledMap({ ...tinyMap(), orientation: 'isometric' })).toThrow();
  });
});
