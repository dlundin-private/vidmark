import type { G, Standing } from './brush';
import { Camera } from './camera';
import { Figures } from './figures';
import { Ground } from './ground';
import { ICE, LAND, OPEN, ROCK, SOLID, THIN, type Fire, type Scene, type View } from './scene';
import { fitCanvases } from './stage';

// look.html: the look with no game in it. A shore, a lake with thin ice and a
// hole, a house, a fire and someone standing there. It is here to show that
// this folder needs nothing from One Night, and to try changes to the look on.

const W = 32;
const H = 32;
const someone = { x: 16, y: 18.5, vx: 0, vy: 0, face: Math.PI / 2 };
const fire: Fire = { x: 18.4, y: 19.2, r: 3.4 };

const ground = new Uint8Array(W * H).fill(ICE);
const ice = new Uint8Array(W * H).fill(SOLID);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (y > 17 + Math.sin(x * 0.7) * 0.8) ground[i] = LAND;
    if (Math.hypot(x - 11, y - 13) < 1.3) ground[i] = ROCK;
    const hole = Math.hypot(x - 18, (y - 13) * 1.4);
    if (hole < 3.6) ice[i] = hole < 2 ? OPEN : THIN;
  }
}
const scene: Scene = { w: W, h: H, ground, ice, stress: new Float32Array(W * H), glow: new Float32Array(W * H), focus: someone, fires: [fire] };

class Sample extends Figures {
  draw(g: G, v: View, dt: number, t: number): void {
    this.begin(g, scene, v, innerWidth, innerHeight, t);
    const list: Standing[] = [
      { y: 21.5, f: () => this.drawHouse(12, 21.5, 2.2, true, [112, 58, 48]) },
      { y: fire.y, f: () => this.drawFire(fire.x, fire.y, 1) },
      { y: someone.y, f: () => this.person(someone, 0, { size: 1, coat: [212, 44, 34], hood: [176, 32, 28], skin: [238, 200, 172], wide: 0.1, water: false, shiver: 0 }) },
      ...[20.6, 22.3, 23.6].map((x, i) => ({ y: 20.4 + i * 0.5, f: () => this.drawSpruce(x, 20.4 + i * 0.5, 1.6 + i * 0.2) })),
    ];
    this.stand(list);
    this.drawBits(dt);
    this.drawSnow(dt, 0.15);
  }
}

const groundCanvas = document.getElementById('ground') as HTMLCanvasElement;
const canvas = document.getElementById('figures') as HTMLCanvasElement;
const g = canvas.getContext('2d')!;
const painter = new Ground(groundCanvas);
const figures = new Sample();
const cam = new Camera();
cam.jump(16.5, 17);

const resize = () => fitCanvases(groundCanvas, canvas, 1);
addEventListener('resize', resize);
resize();

let last = performance.now();
let t = 0;
function loop(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  const v = cam.frame(innerWidth, innerHeight);
  painter.draw(scene, v, dt, t, { storm: 0.15, sight: 9, sky: [0.46, 0.57, 0.73, 0], colour: 1, story: 1 });
  const dpr = canvas.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  figures.draw(g, v, dt, t);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
