import { describe, expect, it } from 'vitest';
import { Camera } from './camera';

const SOURCES = import.meta.glob<string>('./*.ts', { eager: true, query: '?raw', import: 'default' });

describe('the look', () => {
  it('knows nothing of any game that uses it', () => {
    const files = Object.entries(SOURCES).filter(([path]) => !path.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(4);
    for (const [path, source] of files) {
      const from = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1]!);
      expect(from.filter((f) => !f.startsWith('./')), path).toEqual([]);
    }
  });
});

describe('the camera', () => {
  it('finds the ground under a point on the screen', () => {
    const cam = new Camera();
    cam.jump(20, 30);
    expect(cam.toGround(400, 300, 800, 600)).toEqual({ x: 20, y: 30 });
    const v = cam.view(800, 600);
    const p = cam.toGround(400 + v.s * 2, 300 - v.s * v.ys * 3, 800, 600);
    expect(p.x).toBeCloseTo(22);
    expect(p.y).toBeCloseTo(27);
  });

  it('glides to whoever it follows, and stops short of the edge of the place', () => {
    const cam = new Camera();
    cam.jump(20, 20);
    for (let i = 0; i < 300; i++) cam.follow({ x: 1, y: 25, vx: 0, vy: 0 }, 1 / 60, 40, 100);
    expect(cam.x).toBeCloseTo(4);
    expect(cam.y).toBeCloseTo(25);
  });

  it('shakes less and less', () => {
    const cam = new Camera();
    cam.shake = 0.5;
    for (let i = 0; i < 60; i++) cam.follow({ x: 0, y: 0, vx: 0, vy: 0 }, 1 / 60, 40, 40);
    expect(cam.shake).toBe(0);
  });
});
