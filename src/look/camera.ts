import type { Body, Point, View } from './scene';

/** How much the ground is tilted away from the viewer. */
const TILT = 0.76;

/** Where the picture is looking. Follows someone, a little ahead of where they are going. */
export class Camera {
  x = 0;
  y = 0;
  /** 0..1: how much it shakes. Dies down by itself. */
  shake = 0;

  jump(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  /** Glides toward someone, but never shows much past the edge of a w × h place. */
  follow(b: Body, dt: number, w: number, h: number, up = 0): void {
    const wantX = b.x + b.vx * 0.42;
    const wantY = b.y + b.vy * 0.5 - up;
    const k = 1 - Math.exp(-3.4 * dt);
    this.x += (Math.max(4, Math.min(w - 4, wantX)) - this.x) * k;
    this.y += (Math.max(3, Math.min(h - 4, wantY)) - this.y) * k;
    this.shake = Math.max(0, this.shake - dt * 1.7);
  }

  /** The view on a screen of this size (CSS pixels), held still. */
  view(width: number, height: number): View {
    // About twelve squares across the short side; a little closer on a phone held upright.
    return { camX: this.x, camY: this.y, s: Math.min(width, height * 0.95) / (width < 600 ? 10.4 : 12.5), ys: TILT };
  }

  /** The view for one frame, shaking if it should. */
  frame(width: number, height: number): View {
    const v = this.view(width, height);
    const amp = this.shake * this.shake * 0.5;
    v.camX += (Math.random() - 0.5) * amp;
    v.camY += (Math.random() - 0.5) * amp;
    return v;
  }

  /** The place on the ground under a point on the screen. */
  toGround(px: number, py: number, width: number, height: number): Point {
    const v = this.view(width, height);
    return { x: v.camX + (px - width / 2) / v.s, y: v.camY + (py - height / 2) / (v.s * v.ys) };
  }
}
