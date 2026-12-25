import { Camera } from '../look/camera';
import { Ground } from '../look/ground';
import type { Fire, Scene, Sky } from '../look/scene';
import { fitCanvases } from '../look/stage';
import { KallsjoFigures } from './figures';
import { footOf, Place } from './place';

// Kallsjö in the new look: see it and walk in it (docs/new-look.md, step 2).
// No people, magic or saves yet.

const place = new Place();
const spawn = place.map.spawn;
const signe = { x: spawn.x + 0.5, y: spawn.y + 0.5, vx: 0, vy: 0, face: Math.PI / 2 };
const fires: Fire[] = place.things.filter((o) => o.type === 'firepit').map((o) => ({ ...footOf(o), r: 3 }));
const scene: Scene = { w: place.w, h: place.h, ground: place.ground, ice: place.ice, stress: place.stress, glow: place.glow, focus: signe, fires };
/** A winter afternoon, already on its way to dusk. */
const SKY: Sky = [0.98, 0.95, 1.02, 0.86];
const WIND = 0.14;

const groundCanvas = document.getElementById('ground') as HTMLCanvasElement;
const canvas = document.getElementById('figures') as HTMLCanvasElement;
const name = document.getElementById('name')!;
const hint = document.getElementById('hint')!;
const stick = document.getElementById('stick')!;
const knob = stick.firstElementChild as HTMLElement;
const g = canvas.getContext('2d')!;
const ground = new Ground(groundCanvas);
const figures = new KallsjoFigures(place);
figures.sky = SKY;
const cam = new Camera();
cam.jump(signe.x, signe.y - 3);

let quality = 1;
const resize = () => fitCanvases(groundCanvas, canvas, quality);
addEventListener('resize', resize);
resize();

// --- Walking: keys, a stick under the thumb, or hold the mouse where she should go -------------------

const DIRS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const REACH = 44;
const held = new Set<string>();
let joy: { id: number; mouse: boolean; x: number; y: number; dx: number; dy: number } | null = null;

addEventListener('keydown', (e) => {
  if (!(e.code in DIRS)) return;
  e.preventDefault();
  held.add(e.code);
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  if (joy || e.button === 2) return;
  joy = { id: e.pointerId, mouse: e.pointerType === 'mouse', x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  canvas.setPointerCapture(e.pointerId);
  if (joy.mouse) return;
  stick.hidden = false;
  stick.style.left = `${e.clientX}px`;
  stick.style.top = `${e.clientY}px`;
  knob.style.transform = '';
});
canvas.addEventListener('pointermove', (e) => {
  if (joy?.id !== e.pointerId) return;
  if (joy.mouse) {
    joy.x = e.clientX;
    joy.y = e.clientY;
    return;
  }
  const dx = e.clientX - joy.x;
  const dy = e.clientY - joy.y;
  const d = Math.hypot(dx, dy);
  const k = Math.min(1, REACH / (d || 1));
  joy.dx = d < 7 ? 0 : (dx * k) / REACH;
  joy.dy = d < 7 ? 0 : (dy * k) / REACH;
  knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
});
for (const type of ['pointerup', 'pointercancel'] as const) {
  canvas.addEventListener(type, (e) => {
    if (joy?.id !== e.pointerId) return;
    joy = null;
    stick.hidden = true;
  });
}

function wish(): [number, number] {
  let x = 0;
  let y = 0;
  for (const k of held) {
    x += DIRS[k]![0];
    y += DIRS[k]![1];
  }
  if (x || y || !joy) return [x, y];
  if (!joy.mouse) return [joy.dx, joy.dy];
  const at = cam.toGround(joy.x, joy.y, innerWidth, innerHeight);
  const d = Math.hypot(at.x - signe.x, at.y - signe.y);
  return d < 0.3 ? [0, 0] : [(at.x - signe.x) / Math.max(d, 1), (at.y - signe.y) / Math.max(d, 1)];
}

// --- Where she is ---------------------------------------------------------------------------------------

let here = '';
let nameLeft = 0;
function whereabouts(dt: number): void {
  const d = (p: (typeof place.map.places)[number]) => Math.hypot(p.tile.x + 0.5 - signe.x, p.tile.y + 0.5 - signe.y);
  const near = place.map.places.reduce((a, b) => (d(b) < d(a) ? b : a));
  if (near.id !== here && d(near) < 3.2) {
    here = near.id;
    name.textContent = near.name;
    nameLeft = 3;
  }
  nameLeft -= dt;
  name.classList.toggle('on', nameLeft > 0);
}

let clock = 0;
let walked = 0;
function frame(dt: number, whole = 0): void {
  clock += dt;
  const [mx, my] = wish();
  if (Math.hypot(mx, my) > 0.1) signe.face = Math.atan2(my, mx);
  place.move(signe, mx, my, dt);
  walked += Math.hypot(signe.vx, signe.vy) * dt;
  if (walked > 3) hint.classList.remove('on');
  whereabouts(dt);
  cam.follow(signe, dt, place.w, place.h);
  const v = cam.frame(innerWidth, innerHeight);
  if (whole) Object.assign(v, { camX: place.w / 2, camY: place.h / 2, s: whole });
  ground.draw(scene, v, dt, clock, { storm: WIND, sight: whole ? 200 : 16, sky: SKY, colour: 1, story: 1 });
  const dpr = canvas.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  figures.draw(g, scene, signe, v, innerWidth, innerHeight, dt, clock, WIND);
}

let last = performance.now();
let slow = 0;
function loop(now: number): void {
  // Two seconds' worth of slow frames, and the ground is drawn a little softer.
  const ms = now - last;
  if (ms < 200) slow = ms > 24 ? slow + ms : Math.max(0, slow - ms * 2);
  if (slow > 2000 && quality > 0.5) {
    quality *= 0.8;
    slow = 0;
    resize();
  }
  last = now;
  frame(Math.min(0.05, ms / 1000));
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
if (import.meta.env.DEV) Object.assign(window, { proto: { place, signe, cam, frame, held, get quality() { return quality; } } });
