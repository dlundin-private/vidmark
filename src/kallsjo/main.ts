import { KEEPSAKES } from '../../content/data/keepsakes';
import storyJson from '../../content/ink/main.ink';
import { BUBBLE_MS_PER_LINE } from '../config';
import { sound } from '../audio/sound';
import { Camera } from '../look/camera';
import { Ground } from '../look/ground';
import { type Fire, ICE, type Scene, type Sky } from '../look/scene';
import { fitCanvases } from '../look/stage';
import { DialogueBox } from '../scenes/DialogueBox';
import { Journal } from '../scenes/Journal';
import { DeathScreen, SpeechBubbles } from '../scenes/Overlays';
import * as A from '../state/actions';
import { browserStorage } from '../state/save';
import { DialogueRunner } from '../systems/dialogue';
import type { Spell } from '../systems/craft';
import { trackTiles } from '../systems/combat';
import { LiveTuning } from '../systems/tuning';
import { WeaveScreen } from '../scenes/WeaveScreen';
import { KallsjoFigures, type Stir } from './figures';
import { Hud } from './hud';
import { FLAG_WOLF_TRACKS, Life } from './life';
import { reachOf } from './magic';
import { SpellBar } from './spellbar';
import { footOf, Place, PLANKS } from './place';
import { continueOldSave, hasOldSave, nearStore, oldSaveIsPastKallsjo, pastKallsjo } from './saves';

// Kallsjö in the new look: walk in it, talk to those who live there, and
// remember it, with her magic at her fingertips (docs/new-look.md).

const place = new Place();
const storage = browserStorage();
const tuning = new LiveTuning(storage);
const store = nearStore(storage, () => tuning.values, place);
const loadError = store.load();

/** A winter afternoon, already on its way to dusk. */
const SKY: Sky = [0.98, 0.95, 1.02, 0.86];
const WIND = 0.14;

const groundCanvas = document.getElementById('ground') as HTMLCanvasElement;
const canvas = document.getElementById('figures') as HTMLCanvasElement;
const hint = document.getElementById('hint')!;
const stick = document.getElementById('stick')!;
const knob = stick.firstElementChild as HTMLElement;
const g = canvas.getContext('2d')!;
const ground = new Ground(groundCanvas);
const figures = new KallsjoFigures(place);
figures.sky = SKY;
const cam = new Camera();

let quality = 1;
const resize = () => fitCanvases(groundCanvas, canvas, quality);
addEventListener('resize', resize);
resize();

// --- The game, and what it tells the page ----------------------------------------------------------------

const dialogue = new DialogueBox(new DialogueRunner(storyJson, store));
const ambient = new DialogueRunner(storyJson, store);
const journal = new Journal(store, 'Made with ink and Howler. Sounds from Freesound and Kenney (CC0).');
const bubbles = new SpeechBubbles(BUBBLE_MS_PER_LINE);
const death = new DeathScreen();
const hud = new Hud({ act, journal: () => openJournal(), menu });
/** Something has the screen, and the walking waits. */
const busy = () => dialogue.isOpen || journal.isOpen || death.isOpen || weaves.isOpen || hud.asking;
const weaves = new WeaveScreen(store, () => life.subject()?.kind === 'rest');

/** Where the spell she is about to cast is pointed, on the screen. */
let pointer = { x: 0, y: 0 };
let mouse: { x: number; y: number } | null = null;
const bar = new SpellBar({
  aiming: (spell) => {
    if (!spell) return;
    letGo();
    pointer = mouse ? { ...mouse } : onScreen(life.signe.x + Math.cos(life.signe.face) * 2, life.signe.y + Math.sin(life.signe.face) * 2);
  },
  point: (x, y) => (pointer = { x, y }),
  cast: (x, y) => castAt(x, y),
});

function castAt(x: number, y: number): void {
  const { spell } = bar;
  if (!spell || busy()) return;
  pointer = { x, y };
  const at = cam.toGround(x, y, innerWidth, innerHeight);
  const result = life.cast(spell, at.x, at.y);
  if (result === 'done') bar.clear();
  else if (result === 'short') outOfPower();
}

/** Not enough Power: her own memories are what she can always spend. */
function outOfPower(): void {
  bar.clear();
  const foe = life.foes?.helpless(life.signe);
  const kept = KEEPSAKES.some((k) => !k.hiddenUntilLate && A.hasKeepsake(store.state, k.id));
  if (!foe && !kept) return;
  hud.ask('', `You have ${A.availablePower(store.state)} Power, and that takes more.`, [
    ...(foe ? [{ label: 'Take everything from the wolf', run: () => life.takeFrom(foe) }] : []),
    ...(kept ? [{ label: 'Burn a Keepsake…', run: () => journal.open('keepsakes') }] : []),
    { label: 'Not now', main: true, run: () => undefined },
  ]);
}

/** Ground to screen, in CSS pixels. */
function onScreen(x: number, y: number): { x: number; y: number } {
  const v = cam.view(innerWidth, innerHeight);
  return { x: innerWidth / 2 + (x - v.camX) * v.s, y: innerHeight / 2 + (y - v.camY) * v.s * v.ys };
}

let life!: Life;
let scene!: Scene;
function live(): void {
  life?.end();
  bubbles.clear();
  hud.clear();
  bar.clear();
  life = new Life(place, store, ambient, {
    say: (text, ms) => hud.say(text, ms),
    announce: (title, text) => hud.announce(title, text),
    sound: (effect) => sound.play(effect),
    speak: (lines) => bubbles.play(lines),
    splash: (x, y) => {
      figures.splash(x, y);
      cam.shake = 0.7;
    },
    spell: (action, at) => figures.cast(action, at),
    blow: (x, y, hers) => {
      figures.blow(x, y, hers);
      cam.shake = Math.max(cam.shake, hers ? 0.8 : 0.4);
      if (hers) red = 1;
    },
    died: (lines) => {
      letGo();
      bar.clear();
      death.show(lines, () => store.returnToLastRest());
    },
  });
  const fires: Fire[] = place.things.filter((o) => o.type === 'firepit').map((o) => ({ ...footOf(o), r: 3 }));
  scene = { w: place.w, h: place.h, ground: place.shown, ice: place.ice, stress: place.stress, glow: place.glow, focus: life.signe, fires };
  journal.setMap({
    width: place.w,
    height: place.h,
    frame: (x, y) => life.world.groundFrame(x, y),
    objectAt: (x, y) => life.world.objectAt(x, y)?.type,
    places: place.map.places,
    signe: () => life.tile,
    flat: true,
  });
  cam.jump(life.signe.x, life.signe.y - 3);
  here = '';
  show();
}
function show(): void {
  hud.render(store.state, tuning.values);
  bar.render(store.state, tuning.values);
  const from = String(store.state.flags[FLAG_WOLF_TRACKS] ?? '');
  if (from !== tracks.from) tracks = { from, squares: from ? trackTiles(from) : new Set() };
}
let tracks: { from: string; squares: Set<string> } = { from: '', squares: new Set() };
let generation = store.generation;
store.subscribe(() => {
  if (store.generation !== generation) {
    generation = store.generation;
    live();
  }
  show();
});

/** Does what the button offers: talk, look or rest. */
function act(): void {
  const it = busy() ? null : life.subject();
  if (!it) return;
  letGo();
  bar.clear();
  life.stop();
  if (it.kind === 'take') {
    hud.ask('', "The wolf can't get away from you, all ribs and teeth. You could take everything it is.", [
      { label: 'Take everything', run: () => life.takeFrom(it.foe) },
      { label: 'Let it be', run: () => undefined },
    ]);
  } else if (it.kind === 'talk') dialogue.open(it.who, life.talkTo(it.who));
  else if (it.kind === 'look') dialogue.open(it.thing.inspect!, () => life.save());
  else if (life.hunted) hud.say('Not with the wolves so close.');
  else {
    hud.ask('', 'Rest by the fire? Power refills, a wound heals, and what Craft has done fades.', [
      { label: 'Rest', main: true, run: () => {
        life.rest();
        if (life.atTheEnd) theEnd();
      } },
      ...(store.state.flags.weaves_taught ? [{ label: 'Shape and choose Weaves', run: () => weaves.open() }] : []),
      { label: 'Not now', run: () => undefined },
    ]);
  }
}

function openJournal(): void {
  if (busy()) return;
  letGo();
  bar.clear();
  journal.open();
}

function begin(): void {
  store.newGame();
  // The intro film comes in step 5; a game begun here is past it.
  store.update((s) => A.setFlag(s, 'intro_seen', true));
  life.save();
  hint.classList.add('on');
}

function carryOn(): void {
  const error = storage && continueOldSave(storage, store, place);
  if (error) hud.ask('', `The save from the first version could not be read. ${error}`, [{ label: 'Begin from the start', main: true, run: begin }]);
}

/** The first version has what is not here yet: chapter 2. */
const firstVersion = { label: 'Play the first version', run: () => location.assign('classic.html') };

/** The story goes on from here, but not in the new look yet: never leave anyone looking for the way. */
function theEnd(): void {
  if (pastKallsjo(store.state)) {
    hud.ask('Järnfors', 'This game has gone on past Kallsjö. Järnfors is only in the first version so far, and your game there is as you left it.', [
      { ...firstVersion, label: 'Carry on in the first version', main: true },
      { label: 'Stay in Kallsjö', run: () => undefined },
    ]);
    return;
  }
  hud.ask('The end, for now', 'Chapter 1 ends here. Its ending and Järnfors are not in the new look yet. Your game is kept, and goes on from here when they are.', [
    { label: 'Stay in Kallsjö', main: true, run: () => undefined },
    firstVersion,
  ]);
}

function menu(): void {
  if (busy()) return;
  letGo();
  bar.clear();
  const sure = (text: string, label: string, run: () => void) => () =>
    hud.ask('', text, [{ label, main: true, run }, { label: 'Keep playing', run: () => undefined }]);
  hud.ask('', 'Your game here is saved whenever you stop.', [
    { label: 'Keep playing', main: true, run: () => undefined },
    ...(hasOldSave(storage) && !oldSaveIsPastKallsjo(storage) ? [{ label: 'Carry on from the first version', run: sure('What you have done here is replaced by your game from the first version, as it is now. That one is not changed.', 'Replace it', carryOn) }] : []),
    { label: 'Start over', run: sure('What you have done here is forgotten. The first version is not changed.', 'Forget it', begin) },
    firstVersion,
  ]);
}

// --- Walking: keys, a stick under the thumb, or hold the mouse where she should go -------------------

const DIRS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const REACH = 44;
const held = new Set<string>();
let joy: { id: number; mouse: boolean; x: number; y: number; dx: number; dy: number; at: number; far: number } | null = null;
function letGo(): void {
  held.clear();
  joy = null;
  stick.hidden = true;
}

addEventListener('keydown', (e) => {
  if (busy()) return;
  if (e.code in DIRS) {
    e.preventDefault();
    held.add(e.code);
    return;
  }
  if (e.repeat) return;
  // A focused button answers to Space and Enter by itself.
  const button = e.target instanceof HTMLButtonElement;
  if (e.code === 'KeyE' || (!button && (e.code === 'Space' || e.code === 'Enter'))) act();
  if (e.code === 'KeyJ') openJournal();
  if (e.code === 'Escape') bar.clear();
  const n = /^Digit([1-9])$/.exec(e.code)?.[1];
  if (n && bar.key(n)) keyDownAt = performance.now();
});
let keyDownAt = 0;
addEventListener('keyup', (e) => {
  held.delete(e.code);
  // Hold the key, aim, let go; or tap it and click.
  if (e.code.startsWith('Digit') && bar.spell && mouse && performance.now() - keyDownAt > 260) castAt(mouse.x, mouse.y);
});
addEventListener('blur', () => held.clear());
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  bar.clear();
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2 || busy()) return;
  if (bar.spell) {
    castAt(e.clientX, e.clientY);
    return;
  }
  if (joy) return;
  joy = { id: e.pointerId, mouse: e.pointerType === 'mouse', x: e.clientX, y: e.clientY, dx: 0, dy: 0, at: performance.now(), far: 0 };
  canvas.setPointerCapture(e.pointerId);
  if (joy.mouse) return;
  stick.hidden = false;
  stick.style.left = `${e.clientX}px`;
  stick.style.top = `${e.clientY}px`;
  knob.style.transform = '';
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY };
  if (bar.spell && !bar.dragging) pointer = { x: e.clientX, y: e.clientY };
  if (joy?.id !== e.pointerId) return;
  joy.far += Math.hypot(e.movementX, e.movementY);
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
    // A tap on whoever or whatever the button is about does the same as the button.
    const tap = type === 'pointerup' && performance.now() - joy.at < 350 && joy.far < 12;
    joy = null;
    stick.hidden = true;
    if (tap && onSubject(e.clientX, e.clientY)) act();
  });
}

function onSubject(px: number, py: number): boolean {
  const it = life.subject();
  if (!it) return false;
  const p = it.kind === 'take' ? it.foe : it.kind === 'talk' ? life.people.find((q) => q.id === it.who)! : footOf(it.thing);
  const v = cam.view(innerWidth, innerHeight);
  const { x, y } = onScreen(p.x, p.y);
  return Math.abs(px - x) < v.s * (it.kind === 'talk' ? 0.8 : 1.5) && py < y + v.s * 0.6 && py > y - v.s * 2.2;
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
  const { signe } = life;
  const d = Math.hypot(at.x - signe.x, at.y - signe.y);
  return d < 0.3 ? [0, 0] : [(at.x - signe.x) / Math.max(d, 1), (at.y - signe.y) / Math.max(d, 1)];
}

// --- Where she is ---------------------------------------------------------------------------------------

let here = '';
let square = '';
function whereabouts(): void {
  const { signe } = life;
  const d = (p: (typeof place.map.places)[number]) => Math.hypot(p.tile.x + 0.5 - signe.x, p.tile.y + 0.5 - signe.y);
  const near = place.map.places.reduce((a, b) => (d(b) < d(a) ? b : a));
  if (near.id !== here && d(near) < 3.2) {
    here = near.id;
    // The first time, the journal says so instead.
    if (store.state.sketched.places.includes(near.id)) hud.whereabouts(near.name);
  }
  const { x, y } = life.tile;
  if (square === `${x},${y}`) return;
  square = `${x},${y}`;
  const i = y * place.w + x;
  const onIce = place.ground[i] === ICE;
  sound.step(place.map.ground[i] === PLANKS ? 'wood' : onIce ? 'ice' : 'snow');
  sound.setExposure(onIce ? 1 : 0.25);
  sound.setFireNearness(Math.max(0, 1 - Math.min(...scene.fires.map((f) => Math.hypot(f.x - signe.x, f.y - signe.y))) / 7));
}

/** The point just above someone's head, in CSS pixels, or null if they are out of sight. */
function above(who: string): { x: number; y: number } | null {
  const p = life.people.find((q) => q.id === who);
  if (!p) return null;
  const v = cam.view(innerWidth, innerHeight);
  const x = innerWidth / 2 + (p.x - v.camX) * v.s;
  const y = innerHeight / 2 + (p.y - v.camY) * v.s * v.ys - v.s * 1.75;
  return x < 0 || x > innerWidth || y < 0 || y > innerHeight + v.s ? null : { x: Math.max(80, Math.min(innerWidth - 80, x)), y: Math.max(70, y) };
}

let clock = 0;
let walked = 0;
/** How red the edges are: she was just hurt. */
let red = 0;
const hurt = document.getElementById('hurt')!;
function frame(dt: number, whole = 0): void {
  clock += dt;
  const [mx, my] = busy() ? [0, 0] : wish();
  const { signe } = life;
  // With something after her, taking aim slows the world down.
  if (!busy() || !life.foes) life.update(bar.spell && life.foes?.hunting ? dt * 0.13 : dt, mx, my, busy());
  red = Math.max(0, red - dt * 1.4);
  hurt.style.opacity = String(red);
  walked += Math.hypot(signe.vx, signe.vy) * dt;
  if (walked > 3) hint.classList.remove('on');
  whereabouts();
  const subject = busy() ? null : life.subject();
  hud.update(dt, subject?.name ?? null, busy());
  // The dialogue box takes the lower half: keep both of them above it.
  cam.follow(signe, dt, place.w, place.h, dialogue.isOpen ? -3 : 0);
  bubbles.update(dt * 1000, above, busy());
  const v = cam.frame(innerWidth, innerHeight);
  if (whole) Object.assign(v, { camX: place.w / 2, camY: place.h / 2, s: whole });
  ground.draw(scene, v, dt, clock, { storm: WIND, sight: whole ? 200 : 16, sky: SKY, colour: 1, story: 1 });
  const dpr = canvas.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const kept = { coat: A.hasKeepsake(store.state, 'coat'), swim: A.hasKeepsake(store.state, 'swim') };
  figures.draw(g, scene, signe, place.people as Life['people'], kept, v, innerWidth, innerHeight, dt, clock, WIND, {
    foes: life.foes?.all ?? [],
    tell: tuning.values.foeTell,
    aim: aiming(),
    tracks: tracks.squares,
    effect: (id) => store.state.world.objects[id]?.effect?.kind ?? null,
  });
}

function aiming(): Stir['aim'] {
  const spell: Spell | null = busy() ? null : bar.spell;
  if (!spell) return null;
  const at = cam.toGround(pointer.x, pointer.y, innerWidth, innerHeight);
  return { spell, at: life.aim(spell, at.x, at.y), reach: reachOf(spell, tuning.values) };
}

live();
sound.mountButton();
for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, () => sound.unlock(), { capture: true });
addEventListener('pagehide', () => {
  if (!busy() && store.hasSave()) life.save();
});
if (!store.hasSave() || loadError) {
  const about = 'Chapter 1 can be played here, up to its last night. Its ending and chapter 2 are only in the first version so far.';
  const past = oldSaveIsPastKallsjo(storage);
  const old = hasOldSave(storage) && !past;
  hud.ask('Vidmark', `${loadError ? `Your game could not be read: ${loadError}` : 'Kallsjö, in its new look.'}\n${past ? 'Your game has gone on to Järnfors, which is only in the first version so far. Carry on there, or begin again here: neither changes the other.' : about}`, [
    ...(past ? [{ ...firstVersion, label: 'Carry on in the first version', main: true }] : []),
    ...(old ? [{ label: 'Carry on from the first version', main: true, run: carryOn }] : []),
    { label: old ? 'Begin from the start' : 'Begin', main: !old && !past, run: begin },
    ...(past ? [] : [firstVersion]),
  ]);
} else if (pastKallsjo(store.state)) theEnd();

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
if (import.meta.env.DEV) Object.assign(window, { proto: { place, store, cam, frame, held, hud, bar, dialogue, journal, castAt, onScreen, get life() { return life; }, get signe() { return life.signe; }, get quality() { return quality; } } });
