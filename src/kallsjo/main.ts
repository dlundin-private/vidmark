import { NPCS } from '../../content/data/npcs';
import storyJson from '../../content/ink/main.ink';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import { BUBBLE_MS_PER_LINE } from '../config';
import { sound } from '../audio/sound';
import { Camera } from '../look/camera';
import type { Villager } from '../look/cast';
import { Ground } from '../look/ground';
import { type Fire, ICE, type Scene } from '../look/scene';
import { fitCanvases } from '../look/stage';
import { DialogueBox } from '../screens/DialogueBox';
import { Journal } from '../screens/Journal';
import { DeathScreen, SpeechBubbles } from '../screens/Overlays';
import * as A from '../state/actions';
import { browserStorage } from '../state/save';
import { DialogueRunner } from '../systems/dialogue';
import { FLAG_EMPTY, seenInRunhem, TELLERS, tellingsLeft } from '../systems/evening';
import { nightDue, nightsOver } from '../systems/night';
import { poleSays } from '../systems/poles';
import { FLAG_VIDAR_HOME, isDark } from '../systems/wardens';
import { trackTiles } from '../systems/tracks';
import { WeaveScreen } from '../screens/WeaveScreen';
import { canReachInto } from '../systems/reach';
import { KallsjoFigures, type Stir } from './figures';
import { Film } from './film';
import { Hall } from './hall';
import { Throne } from './throne';
import { Hud } from './hud';
import { FLAG_WOLF_TRACKS, Life, type Posted } from './life';
import { FLAG_ENDED, SPRING } from './spring';
import { came, FLAG_IN, tookHerPlace } from '../systems/kronvall';
import { lampsOut, quartersDark } from '../systems/quarters';
import { firesOf, isNight, lightOf } from './light';
import { reachOf, type Magic } from './magic';
import { SpellBar } from './spellbar';
import { footOf, makePlaces, PLANKS } from './place';
import type { Folk } from './plain';
import type { Walker } from './walkers';
import { continueOldSave, hasOldSave, nearStore } from './saves';

// The game: walk in Kallsjö, in Järnfors, on Runhem's moor, on Gråslätten and in Kronvall, talk to those who
// live there, and remember it, with her magic at her fingertips (docs/new-look.md).

const places = makePlaces();
const storage = browserStorage();
const store = nearStore(storage, () => DEFAULT_TUNING, places);
const loadError = store.load();
/** Where she is. */
let place = places[store.state.map]!;

/** The light she stands in. It doesn't change at once when night falls or morning comes. */
let light = lightOf(store.state);

const groundCanvas = document.getElementById('ground') as HTMLCanvasElement;
const canvas = document.getElementById('figures') as HTMLCanvasElement;
const hint = document.getElementById('hint')!;
const stick = document.getElementById('stick')!;
const knob = stick.firstElementChild as HTMLElement;
const g = canvas.getContext('2d')!;
const ground = new Ground(groundCanvas);
let figures = new KallsjoFigures(place);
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
const film = new Film();
/** The hall in Runhem from the inside, while an evening lasts. */
const hall = new Hall();
let inHall = false;
let morningHall = false;
/** The winter hall in Kronvall from the inside, for as long as the last meeting lasts. */
const throne = new Throne();
let beforeHer = false;
const hud = new Hud({ act, journal: () => openJournal(), menu });
/** Something has the screen, and the walking waits. */
const busy = () => dialogue.isOpen || journal.isOpen || death.isOpen || weaves.isOpen || film.isOpen || hud.asking;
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
  // What she did may have put a light out.
  square = '';
  if (result === 'done') bar.clear();
  else if (result === 'short') outOfPower();
}

/** Not enough Power: her own memories are what she can always spend. */
function outOfPower(): void {
  bar.clear();
  const foe = life.foes?.helpless(life.signe);
  const kept = A.spendable(store.state).length > 0;
  if (!foe && !kept) return;
  hud.ask('', `You have ${A.availablePower(store.state)} Power, and that takes more.`, [
    ...(foe ? [{ label: `Take everything from ${{ thief: 'Knut', warden: 'Vidar', wolf: 'the wolf', villager: 'them' }[life.foes!.kind]}`, run: () => life.takeFrom(foe) }] : []),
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
/** Everything that could light the ground here. Only the nearest do: the shader takes six. */
let fires: Fire[] = [];
/** Those that are near enough now. */
let closest: Fire[] = [];
function live(): void {
  life?.end();
  const next = places[store.state.map]!;
  if (next !== place) {
    place = next;
    figures = new KallsjoFigures(place);
    ground.reset();
  }
  light = lightOf(store.state);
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
    spell: (spell, at) => figures.cast(spell, at),
    blow: (x, y, hers) => {
      figures.blow(x, y, hers);
      cam.shake = Math.max(cam.shake, hers ? 0.8 : 0.4);
      if (hers) red = 1;
    },
    film: (beats, done) => {
      letGo();
      bar.clear();
      film.play(beats, done);
    },
    ask: (title, text, choices) => {
      letGo();
      bar.clear();
      hud.ask(title, text, choices);
    },
    arrived: () => life.open(),
    chapterOver,
    morning,
    hear: (knot, then) => {
      letGo();
      bar.clear();
      beforeHer = knot === 'last_meeting';
      dialogue.open(knot, () => {
        beforeHer = false;
        if (then) then();
        else life.save();
      });
    },
    died: (lines) => {
      letGo();
      bar.clear();
      death.show(lines, () => store.returnToLastRest());
    },
  });
  fires = firesOf(place.map);
  scene = { w: place.w, h: place.h, ground: place.shown, ice: place.ice, stress: place.stress, glow: place.glow, ...(place.map.numbers.crestY0 !== undefined || place.map.numbers.city ? { paved: place.paved, swept: !!place.map.numbers.city } : {}), ...(place.map.numbers.spring ? { spring: true } : {}), focus: life.signe, fires: fires.slice(0, 6) };
  journal.setMap({
    width: place.w,
    height: place.h,
    frame: (x, y) => life.world.groundFrame(x, y),
    objectAt: (x, y) => life.world.objectAt(x, y)?.type,
    places: place.map.places,
    signe: () => life.tile,
    gorge: place.map.numbers.crestY0 !== undefined,
    ...(place.map.numbers.moor !== undefined ? { moor: true, ways: place.ways.map((w) => w.points) } : {}),
  });
  cam.jump(life.signe.x, life.signe.y - 3);
  // Another place has its own names, and its own lights.
  here = square = '';
  closest = [];
  show();
}
function show(): void {
  hud.render(store.state, DEFAULT_TUNING);
  bar.render(store.state, DEFAULT_TUNING);
  // There is nothing here that needs them.
  document.body.classList.toggle('spring', store.state.map === SPRING);
  // Lamps have gone out: what lights the ground is worked out again.
  if (dark !== (dark = quartersDark(store.state))) square = '';
  const from = String(store.state.flags[FLAG_WOLF_TRACKS] ?? '');
  if (from !== tracks.from) tracks = { from, squares: from ? trackTiles(from) : new Set() };
}
let dark = 0;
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
    hud.ask('', {
      thief: "Knut can't get up. Forge, family, all of it: you could take everything he is, up here where the masons can see.",
      warden: "Vidar can't get up. There is not much left in there: a road, and some smoke. You could take that, too.",
      villager: 'They can\'t get up. You could take everything they are.',
      wolf: "The wolf can't get away from you, all ribs and teeth. You could take everything it is.",
    }[life.foes!.kind], [
      { label: 'Take everything', run: () => life.takeFrom(it.foe) },
      { label: 'Let it be', run: () => undefined },
    ]);
  } else if (it.kind === 'held') life.held();
  else if (it.kind === 'call') dialogue.open(`walks_${it.walker.id}`, life.callTo(it.walker));
  else if (it.kind === 'ring') life.ring();
  else if (it.kind === 'talk') dialogue.open(life.talkOf(it.who), life.talkTo(it.who));
  else if (it.kind === 'folk') {
    const { knot, done } = life.talkFolk(it.folk);
    dialogue.open(knot, done);
  } else if (it.kind === 'look') dialogue.open(it.thing.inspect!, life.lookAt());
  else if (life.hunted) hud.say(life.foes!.kind === 'wolf' ? 'Not with the wolves so close.' : 'Not with them so close.');
  else {
    const sit = life.canSit;
    hud.ask('', life.beforeRest, [
      ...(sit ? [{ label: 'Sit down for the evening', main: true, run: evening }] : []),
      { label: sit ? 'Go straight to bed' : store.state.map !== 'kallsjo' && store.state.map !== 'jarnfors' ? 'Rest until morning' : 'Rest', main: !sit, run: () => life.rest() },
      ...(store.state.map === 'runhem' && !sit && !isNight(store.state) ? [{ label: 'Rest until it is dark', run: () => life.rest('night') }] : []),
      ...(life.canGoNorth ? [{ label: 'Go north, over the plain', run: () => life.goNorth() }] : []),
      ...(store.state.map === 'runhem' && store.state.chapter > 3 ? [{ label: 'Go down to Gråslätten', run: () => life.travel('graslatten') }] : []),
      ...(store.state.map === 'jarnfors' && store.state.chapter > 2 ? [{ label: 'Go north to Runhem', run: () => life.travel('runhem') }] : []),
      ...(store.state.map === 'kallsjo' && store.state.chapter > 1 ? [{ label: 'Go north to Järnfors', run: () => life.travel('jarnfors') }] : []),
      ...(store.state.flags.weaves_taught || canReachInto(store.state) ? [{ label: 'Shape and choose Weaves', run: () => weaves.open() }] : []),
      { label: 'Not now', run: () => undefined },
    ]);
  }
}

/** An evening in Runhem's hall: listening, until the wood is gone. Then the night. */
function evening(): void {
  life.sitDown();
  inHall = true;
  const listen = (knot: string) => {
    const before = structuredClone(store.state);
    dialogue.open(knot, () => {
      if (life.eveningGoesOn(before)) return listen('evening.choose');
      const taken = A.echoes(store.state).length > A.echoes(before).length;
      hud.ask('', taken ? 'Nobody says anything after that. They go, and they do not turn their backs to you.' : 'The hall is dark, and it smells of smoke and wet wool. What you were told is in your journal, under People.', [
        { label: 'Sleep', main: true, run: () => {
          inHall = false;
          life.rest(nightDue(store.state) ? 'night' : 'morning');
        } },
      ]);
    });
  };
  listen('evening');
}

/** The morning after a night: the hall again, and who is on the bench. */
function morning(): void {
  letGo();
  bar.clear();
  inHall = morningHall = true;
  dialogue.open('morning', () => {
    inHall = morningHall = false;
    life.save();
    if (nightsOver(store.state)) lastMorning();
  });
}

function openJournal(): void {
  if (busy()) return;
  letGo();
  bar.clear();
  journal.open();
}

function begin(): void {
  store.newGame();
  hint.classList.add('on');
  life.open();
}

function carryOn(): void {
  const error = storage && continueOldSave(storage, store, places);
  if (!error) goOn();
  if (error) hud.ask('', `The save from the first version could not be read. ${error}`, [{ label: 'Begin from the start', main: true, run: begin }]);
}

/** What the page does when a chapter's film is over. */
function chapterOver(chapter: number): void {
  if (chapter === 1) northward();
  else if (chapter === 2) theEnd();
  else if (chapter === 3) life.travel('graslatten');
  else if (chapter === 4) toKronvall();
  // Nobody comes home in spring who has taken her place.
  else if (chapter === 5 && !tookHerPlace(store.state)) life.travel(SPRING);
  else theVeryEnd();
}

/** The story is told. */
function theVeryEnd(): void {
  const spring = store.state.map === SPRING;
  hud.ask('The end', `Thank you for playing. Your game is kept as it is.${spring ? '' : ' It could have gone otherwise.'}`, [
    ...(spring ? [{ label: 'Stay by the lake a while', main: true, run: () => undefined }] : []),
    { label: 'Begin again', main: !spring, run: () => sureTo('What you have done here is forgotten.', 'Forget it', begin) },
  ]);
}

/** Chapter 1 is over, and she is still at home: never leave anyone looking for the way. */
function northward(): void {
  hud.ask('Järnfors', 'The Tithe has gone north with her, on the road you opened. There is nothing to wait for here.', [
    { label: 'Go north to Järnfors', main: true, run: () => life.travel('jarnfors') },
    { label: 'Stay in Kallsjö a while', run: () => hud.say('The village is quieter now. When you are ready, take the road north, or ask for it by your fire.', 7000) },
  ]);
}

/** Chapter 2 is over: as far as the story is written, but not as far as she can walk. */
function theEnd(): void {
  hud.ask('The end, for now', 'Chapter 2 is over. The road goes on north, to Runhem. You can walk there, by day and by night, meet its people, sit with them in the evening, go out after those who walk north in the night, and find out what Ylva keeps that is her own. Your game is kept.', [
    { label: 'Go north to Runhem', main: true, run: () => life.travel('runhem') },
    { label: 'Stay in Järnfors a while', run: () => undefined },
    { label: 'Start over', run: () => sureTo('What you have done here is forgotten.', 'Forget it', begin) },
  ]);
}

/** The last night in Runhem is over, and the road north is open. */
function lastMorning(): void {
  hud.ask('', 'That was the last night in Runhem. The road north is open. When you take it, the chapter is over.', [
    { label: 'Go north', main: true, run: () => life.goNorth() },
    { label: 'Stay in Runhem a while', run: () => hud.say('When you are ready, follow the poles north to the end of them, or ask for the road by the fire in the hall.', 7000) },
  ]);
}

/** Chapter 3 is over, and she is still in Runhem. */
function overThePlain(): void {
  hud.ask('Gråslätten', 'The poles have ended. The road goes on without them, down onto a grey plain where something stands in rows.', [
    { label: 'Go down to Gråslätten', main: true, run: () => life.travel('graslatten') },
    { label: 'Stay in Runhem a while', run: () => undefined },
  ]);
}

/** Chapter 4 is over, and she is still on the plain. */
function toKronvall(): void {
  hud.ask('Kronvall', 'The road goes on north, over the plain. There is a light at the end of it, and Lilja is there.', [
    { label: 'Go on to Kronvall', main: true, run: () => life.travel('kronvall') },
    { label: 'Stay on the plain a while', run: () => undefined },
  ]);
}

/** A game taken up again: its film if she has not seen it, or where the story stands. */
function goOn(): void {
  const { chapter, map } = store.state;
  if (chapter === 3 && map === 'jarnfors') theEnd();
  else if (chapter > 4 && map === 'graslatten') toKronvall();
  // The page was closed while it ended, or while she stood before her.
  else if (map === 'kronvall' && (chapter > 5 || store.state.flags[FLAG_IN])) life.takeUp();
  else if (store.state.flags[FLAG_ENDED]) theVeryEnd();
  else if (chapter === 4 && map === 'runhem') overThePlain();
  else if (chapter === 2 && map === 'kallsjo') northward();
  // The page was closed before the last morning had been told to its end.
  else if (map === 'runhem' && nightsOver(store.state) && !store.state.flags.last_morning) morning();
  else life.open();
}

function sureTo(text: string, label: string, run: () => void): void {
  hud.ask('', text, [{ label, main: true, run }, { label: 'Keep playing', run: () => undefined }]);
}

function menu(): void {
  if (busy()) return;
  letGo();
  bar.clear();
  const sure = (text: string, label: string, run: () => void) => () => sureTo(text, label, run);
  hud.ask('', 'Your game here is saved whenever you stop.', [
    { label: 'Keep playing', main: true, run: () => undefined },
    ...(hasOldSave(storage) ? [{ label: 'Carry on from the first version', run: sure('What you have done here is replaced by your game from the first version, as it is now. That one is kept as it is.', 'Replace it', carryOn) }] : []),
    { label: 'Start over', run: sure('What you have done here is forgotten.', 'Forget it', begin) },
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
  const p = it.kind === 'held' ? life.signe : it.kind === 'take' ? it.foe : it.kind === 'call' ? it.walker : it.kind === 'folk' ? it.folk : it.kind === 'talk' ? life.people.find((q) => q.id === it.who)! : footOf(it.thing);
  const v = cam.view(innerWidth, innerHeight);
  const { x, y } = onScreen(p.x, p.y);
  return Math.abs(px - x) < v.s * (it.kind === 'talk' || it.kind === 'call' || it.kind === 'folk' ? 0.8 : 1.5) && py < y + v.s * 0.6 && py > y - v.s * 2.2;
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

/** Whether the lamps are out there. */
const out = (x: number, y: number): boolean => lampsOut(store.state, place.map.numbers, { x, y });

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
  sound.step(place.map.ground[i] === PLANKS ? 'wood' : onIce ? 'ice' : scene.spring ? 'grass' : 'snow');
  sound.setExposure(onIce ? 1 : 0.25);
  const near6 = (f: Fire) => Math.hypot(f.x - signe.x, f.y - signe.y);
  const lit = [...fires, ...place.things.filter((o) => o.type === 'lantern' && !isDark(store.state, o.id)).map((o): Fire => ({ ...footOf(o), r: 1.6 }))].filter((f) => !place.flooded(f.x, f.y - 1.5) && !out(f.x, f.y - 0.5)).sort((a, b) => near6(a) - near6(b));
  closest = lit.slice(0, 6);
  sound.setFireNearness(lit.length ? Math.max(0, 1 - near6(lit[0]!) / 7) : 0);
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
  if (film.isOpen) {
    film.frame(dt);
    return;
  }
  clock += dt;
  const [mx, my] = busy() ? [0, 0] : wish();
  const { signe } = life;
  // With something after her, taking aim slows the world down.
  if (!busy() || !life.foes) life.update(bar.spell && life.foes?.hunting ? dt * 0.13 : dt, mx, my, busy());
  red = Math.max(0, red - dt * 1.4);
  hurt.style.opacity = String(red);
  walked += Math.hypot(signe.vx, signe.vy) * dt;
  if (walked > 3) hint.classList.remove('on');
  const to = lightOf(store.state, out(signe.x, signe.y));
  const ks = 1 - Math.exp(-1.1 * dt);
  const ease = (a: number, b: number) => a + (b - a) * ks;
  light = { sky: [ease(light.sky[0], to.sky[0]), ease(light.sky[1], to.sky[1]), ease(light.sky[2], to.sky[2]), ease(light.sky[3], to.sky[3])], wind: ease(light.wind, to.wind), sight: ease(light.sight, to.sight) };
  figures.sky = light.sky;
  whereabouts();
  // On the open moor the day drowns them out.
  const dim = place.map.numbers.moor === undefined ? 1 : 1 - 0.6 * light.sky[3];
  if (inHall) return drawHall(dt);
  if (beforeHer) return drawThrone(dt);
  scene.fires = closest.map((f) => ({ ...f, r: f.r * dim }));
  const subject = busy() ? null : life.subject();
  hud.update(dt, subject?.name ?? null, busy());
  // The dialogue box takes the lower half: keep both of them above it.
  cam.follow(signe, dt, place.w, place.h, dialogue.isOpen ? -3 : 0);
  bubbles.update(dt * 1000, above, busy());
  const v = cam.frame(innerWidth, innerHeight);
  if (whole) Object.assign(v, { camX: place.w / 2, camY: place.h / 2, s: whole });
  ground.draw(scene, v, dt, clock, { storm: light.wind, sight: whole ? 200 : light.sight, sky: light.sky, colour: 1, story: 1 });
  const dpr = canvas.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const kept = { coat: A.hasKeepsake(store.state, 'coat'), swim: A.hasKeepsake(store.state, 'swim') };
  figures.draw(g, scene, signe, [...(place.people as (Life['people'][number] | Posted | Walker | Folk)[]), ...(life.crowd?.all ?? [])], kept, v, innerWidth, innerHeight, dt, clock, light.wind, {
    foes: life.foes?.all ?? [],
    kind: life.foes?.kind ?? 'wolf',
    tell: DEFAULT_TUNING.foeTell,
    foreseen: life.foes?.foresee(signe) ?? [],
    aim: aiming(),
    tracks: life.walkers?.prints() ?? tracks.squares,
    out,
    dark: (id) => isDark(store.state, id),
    effect: (id) => store.state.world.objects[id]?.effect?.kind ?? (poleSays(store.state, id) ? 'strengthened' : null),
  });
}

function drawHall(dt: number): void {
  const s = store.state;
  const left = tellingsLeft(s);
  const evenings = !morningHall;
  const bowl = s.flags.bowl_moved ? 'hers' : 'end';
  const dpr = canvas.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  hud.update(dt, null, true);
  sound.setFireNearness(0.4 + 0.2 * left);
  hall.draw(g, {
    bench: TELLERS.map((who) => ({ who: who as Villager, hollow: s.npcs[who].hollowed, gone: !!s.npcs[who].gone || (evenings && !!s.flags[FLAG_EMPTY] && who !== 'ylva') })),
    speaker: NPCS.find((n) => n.name === dialogue.speaker)?.id ?? null,
    // In the morning somebody has just lit it; on the last one she is up before them.
    fire: evenings ? Math.min(1, left / DEFAULT_TUNING.tellings) : nightsOver(s) ? 0.3 : 0.7,
    coat: A.hasKeepsake(s, 'coat'),
    bowl,
    shunned: seenInRunhem(s),
    door: s.flags[FLAG_VIDAR_HOME] && !s.npcs.vidar.hollowed && !s.flags[FLAG_EMPTY] ? 'vidar' : null,
    guests: s.flags.dam_outcome === 'broken',
  }, innerWidth, innerHeight, dt, clock);
}

function drawThrone(dt: number): void {
  const s = store.state;
  const dpr = canvas.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  hud.update(dt, null, true);
  sound.setFireNearness(0);
  throne.draw(g, {
    speaker: dialogue.speaker, sits: 'maren', turned: !!s.flags.told_maren_jon, ansgar: came(s).includes('ansgar'), attended: true, coat: A.hasKeepsake(s, 'coat'), light: 0.35,
  }, innerWidth, innerHeight, dt, clock);
}

function aiming(): Stir['aim'] {
  const spell: Magic | null = busy() ? null : bar.spell;
  if (!spell) return null;
  const at = cam.toGround(pointer.x, pointer.y, innerWidth, innerHeight);
  return { spell, at: life.aimAny(spell, at.x, at.y), reach: reachOf(spell, DEFAULT_TUNING) };
}

live();
sound.mountButton();
for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, () => sound.unlock(), { capture: true });
addEventListener('pagehide', () => {
  if (!busy() && store.hasSave()) life.save();
});
if (!store.hasSave() || loadError) {
  const old = hasOldSave(storage);
  hud.ask('Vidmark', `${loadError ? `Your game could not be read: ${loadError}` : 'Magic is memory. Every bit of it costs someone a piece of who they are.'}\nFive chapters: Kallsjö, Järnfors, Runhem, Gråslätten and Kronvall.`, [
    ...(old ? [{ label: 'Carry on from the first version', main: true, run: carryOn }] : []),
    { label: old ? 'Begin from the start' : 'Begin', main: !old, run: begin },
  ]);
} else goOn();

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
if (import.meta.env.DEV) Object.assign(window, { proto: { get place() { return place; }, ground, store, cam, frame, held, hud, film, bar, dialogue, journal, castAt, onScreen, get life() { return life; }, get signe() { return life.signe; }, get quality() { return quality; } } });
