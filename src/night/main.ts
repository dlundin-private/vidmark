import { sound } from '../audio/sound';
import { Figures, type Aim } from './figures';
import { Ground, type Sky, type View } from './ground';
import { GIVES, H, HOME_Y, HOUSES, NO_PREP, Night, THIN, TUNE, W, type Ev, type Keepsake, type Prep, type Spell } from './sim';
import { Evening, HOURS, LIFE, PEOPLE, type Aftermath, type Who } from './village';
import { BLANK, ECHOES, EVENING, LEAVING, MORNING, NAMES, NO_LIGHT, TALK, eveningEnding, morningLilja, morningOf, type Said } from './village-words';
import { BURNED, DEATHS, KEEPSAKES, LINES, ending } from './words';

// The page: input, camera, interface and sound around the simulation.

const STEP = 1 / 60;
const SPELLS: { id: Spell; name: string; colour: string; icon: string }[] = [
  { id: 'strengthen', name: 'Strengthen', colour: '#82e1ff', icon: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>' },
  { id: 'weaken', name: 'Weaken', colour: '#ff8a70', icon: '<path d="m13 2-3 7 4 2-5 5 2 1-2 5M10 9 4 7M14 11l6-3M9 16l-5 2M11 17l6 3"/>' },
  { id: 'push', name: 'Push', colour: '#f0f3f8', icon: '<path d="M3 12h13M12 6l6 6-6 6M21 5v14"/>' },
  { id: 'mend', name: 'Mend', colour: '#ffcd6e', icon: '<path d="M12 21c-4 0-6-2.6-6-5.6 0-4 4-5.4 4.4-10.4 3.600 1.500 7.600 5.900 7.600 10.400 0 3-2 5.600-6 5.600ZM12 21c-1.500 0-2.300-1.200-2.300-2.500 0-1.700 1.600-2.500 2.300-4.200.7 1.700 2.300 2.500 2.300 4.200 0 1.300-.8 2.500-2.300 2.500Z"/>' },
];
const CHARMS: { id: Keepsake; icon: string }[] = [
  { id: 'swim', icon: '<path d="M3 17c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0M3 21c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0M7 13l5-5 3 3 3-1"/><circle cx="16.500" cy="5" r="2"/>' },
  { id: 'coat', icon: '<path d="M9 3 5 6l-2 8 3 1v6h12v-6l3-1-2-8-4-3-3 3ZM12 6v15"/>' },
  { id: 'story', icon: '<path d="M12 6c-2-1.700-5-2-9-2v14c4 0 7 .3 9 2 2-1.700 5-2 9-2V4c-4 0-7 .3-9 2ZM12 6v14"/>' },
  { id: 'shame', icon: '<path d="M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7Z"/><circle cx="12" cy="12" r="3"/>' },
];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

const groundCanvas = document.getElementById('ground') as HTMLCanvasElement;
const canvas = document.getElementById('figures') as HTMLCanvasElement;
const frost = document.getElementById('frost')!;
const hurt = document.getElementById('hurt')!;
const ui = document.getElementById('ui')!;
const g = canvas.getContext('2d')!;
const ground = new Ground(groundCanvas);
const figures = new Figures();

// --- Interface --------------------------------------------------------------------------
const status = el('div', 'status');
const warmth = el('div', 'warmth', '<i></i>');
warmth.setAttribute('aria-label', 'Warmth');
const pips = el('div', 'pips');
const wounds = el('div', 'wounds');
status.append(warmth, pips, wounds);
const charms = el('div', 'keepsakes');
const charmButtons = CHARMS.map((c) => {
  const b = el('button', '', svg(c.icon));
  b.title = KEEPSAKES[c.id].title;
  b.setAttribute('aria-label', KEEPSAKES[c.id].title);
  b.addEventListener('click', () => openCharm(c.id));
  charms.append(b);
  return b;
});
const bar = el('div', 'spells');
const spellButtons = SPELLS.map((s, i) => {
  const b = el('button', '', `<kbd>${i + 1}</kbd>${svg(s.icon)}<span>${s.name}</span>`);
  b.style.setProperty('--c', s.colour);
  bar.append(b);
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    b.setPointerCapture(e.pointerId);
    const again = aiming === s.id;
    select(again ? null : s.id);
    dragCast = again ? null : { id: e.pointerId, out: false };
  });
  // Drag from the button and let go over the ice, or tap it and then tap the ice.
  b.addEventListener('pointermove', (e) => {
    if (dragCast?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - b.getBoundingClientRect().x - 37, e.clientY - b.getBoundingClientRect().y - 37) > 60) dragCast.out = true;
    if (dragCast.out) pointAt(e.clientX, e.clientY);
  });
  b.addEventListener('pointerup', (e) => {
    if (dragCast?.id === e.pointerId && dragCast.out) castAt(e.clientX, e.clientY);
    dragCast = null;
  });
  return b;
});
const take = el('button', 'take', 'Take everything');
take.addEventListener('click', () => askTake());
const line = el('div', 'line');
line.setAttribute('role', 'status');
const stick = el('div', 'stick', '<i></i>');
stick.hidden = true;
const veil = el('div', 'veil');
/** Hours of light left, in the evening. */
const hours = el('div', 'hours');
/** What someone says, and what she can say back. The world stays in view. */
const talk = el('div', 'talk');
talk.hidden = true;
const speak = el('button', 'speak');
speak.addEventListener('click', () => meet());
const dark = el('div', 'dark');
ui.append(status, hours, charms, bar, take, speak, line, stick, dark, talk, veil);

let lineT = 0;
const said = new Set<string>();
function say(text: string, seconds = 3.6): void {
  line.classList.remove('echo');
  line.textContent = text;
  line.classList.add('on');
  lineT = seconds;
}
/** A line the player only needs once a night. */
function once(key: keyof typeof LINES, seconds?: number): void {
  if (said.has(key)) return;
  said.add(key);
  say(LINES[key], seconds);
}

// --- The night ----------------------------------------------------------------------------
let phase: 'evening' | 'night' | 'morning' = 'night';
let evening = new Evening();
/** Set when a night began in the village; a night on its own has no morning. */
let whole = false;
let night = new Night(1);
let playing = false;
let paused = true;
let aiming: Spell | null = null;
let dragCast: { id: number; out: boolean } | null = null;
let pointer = { x: 0, y: 0 };
let camX = W / 2;
let camY = HOME_Y;
let shake = 0;
let hold = 0;
let red = 0;
let storm = 0;
let clock = 0;
let acc = 0;
let deaths = 0;

function view(): View {
  // About twelve units across the short side; a little closer on a phone held upright.
  return { camX, camY, s: Math.min(innerWidth, innerHeight * 0.95) / (innerWidth < 600 ? 10.4 : 12.5), ys: 0.76 };
}
function toIce(px: number, py: number): { x: number; y: number } {
  const v = view();
  return { x: v.camX + (px - innerWidth / 2) / v.s, y: v.camY + (py - innerHeight / 2) / (v.s * v.ys) };
}
function select(s: Spell | null): void {
  if (!playing || paused) return;
  aiming = s;
  if (s) {
    pointer = { x: innerWidth / 2 + Math.cos(night.signe.face) * 90, y: innerHeight / 2 + Math.sin(night.signe.face) * 70 };
    if (mouse) pointer = { ...mouse };
  }
  spellButtons.forEach((b, i) => b.classList.toggle('on', SPELLS[i]!.id === s));
}
function pointAt(x: number, y: number): void {
  pointer = { x, y };
}
function castAt(x: number, y: number): void {
  if (!aiming || paused) return;
  const p = toIce(x, y);
  // Nothing there to work on: it cost nothing, and she can aim again.
  if (!night.works(aiming, p.x, p.y)) {
    night.cast(aiming, p.x, p.y);
    return;
  }
  night.cast(aiming, p.x, p.y);
  select(null);
}

/** Straight onto the ice, as the first version did. */
function start(seed: number): void {
  whole = false;
  evening = new Evening();
  goOut(new Night(seed));
}

/** What she carried when she stepped onto the ice, so that dying can bring her back there. */
let setOut: { seed: number; prep: Prep; kept: Keepsake[]; power: number } | null = null;

function again(): void {
  if (!setOut) return;
  const n = new Night(setOut.seed, setOut.prep);
  for (const k of [...n.kept]) if (!setOut.kept.includes(k)) n.kept.delete(k);
  n.power = setOut.power;
  goOut(n);
}

function goOut(n: Night): void {
  night = n;
  phase = 'night';
  setOut = { seed: n.seed, prep: n.prep, kept: [...n.kept], power: n.power };
  figures.people = villagers();
  echoT = 25;
  ground.reset();
  figures.reset();
  said.clear();
  camX = night.signe.x;
  camY = night.signe.y - 3;
  shake = hold = red = storm = acc = 0;
  playing = true;
  paused = false;
  select(null);
  veil.hidden = true;
  line.classList.remove('on');
  say(LINES.start, 5);
}

/** Everyone who is about, and which of them are empty. */
function villagers(): Map<Who, { blank: boolean }> {
  return new Map(PEOPLE.filter((p) => !(phase === 'night' && p.id === 'torvald' && night.prep.father)).map((p) => [p.id, { blank: evening.taken.has(p.id) }]));
}

// --- The evening ----------------------------------------------------------------------------
/** Where Lilja is running to, while she is in the village. */
let liljaTo: { x: number; y: number; then: () => void } | null = null;
let nearWho: Who | 'lilja' | 'home' | null = null;
let echoT = 0;

function startEvening(seed: number): void {
  whole = true;
  evening = new Evening();
  const n = new Night(seed);
  goOut(n);
  phase = 'evening';
  figures.people = villagers();
  n.calm = true;
  n.lilja.found = true;
  const far = { x: n.lilja.x, y: n.lilja.y };
  Object.assign(n.lilja, { x: 20.6, y: 69 });
  lineT = 0;
  liljaTo = {
    x: 20.6,
    y: 78.2,
    then: () => {
      const go = (what: 'reeds' | 'find') => {
        evening.farewell = what;
        discuss('Lilja', [LEAVING[what].said], [
          ['Let her go', () => {
            hush();
            liljaTo = {
              x: 19,
              y: 66,
              then: () => fade(EVENING.late, () => {
                Object.assign(n.lilja, far);
                evening.light = HOURS;
                say(EVENING.hint, 6);
              }),
            };
          }],
        ]);
      };
      discuss('Lilja', LEAVING.hello, [
        [LEAVING.reeds.label, () => go('reeds')],
        [LEAVING.find.label, () => go('find')],
      ]);
    },
  };
}

/** Out onto the ice, with what the village gave and what she took. */
function setOff(): void {
  const before = night;
  const p = evening.prep();
  const n = new Night(before.seed, p);
  for (const k of [...n.kept]) if (!before.kept.has(k)) n.kept.delete(k);
  // Whatever she burned at home is still burning in her.
  n.power += before.power - before.maxPower;
  Object.assign(n.signe, { x: before.signe.x, y: before.signe.y - 0.3, face: -Math.PI / 2 });
  goOut(n);
  if (!p.homeFire) say(LINES.noFire, 5);
}

function startMorning(): void {
  const before = night;
  const n = new Night(before.seed, { ...NO_PREP, homeFire: before.prep.homeFire });
  for (const k of [...n.kept]) if (!before.kept.has(k)) n.kept.delete(k);
  after = { evening, night: before };
  night = n;
  phase = 'morning';
  n.calm = true;
  n.ice.set(before.ice);
  Object.assign(n.signe, { x: 20.4, y: 81.6, face: Math.PI / 2 });
  Object.assign(n.lilja, { x: 18.9, y: 80.7, found: true, hollow: before.lilja.hollow, face: Math.PI / 2 });
  figures.reset();
  figures.people = villagers();
  camX = n.signe.x;
  camY = n.signe.y;
  storm = 0;
  playing = true;
  paused = false;
  say(MORNING.start, 6);
}
let after: Aftermath = { evening, night };

/** The screen goes dark for a moment, and something has changed when it comes back. */
function fade(words: string, then: () => void): void {
  paused = true;
  dark.textContent = words;
  dark.classList.add('on');
  setTimeout(() => {
    then();
    paused = !veil.hidden || !talk.hidden;
    dark.classList.remove('on');
  }, words ? 2600 : 900);
}

function hush(): void {
  talk.hidden = true;
  paused = false;
}

type Choice = [label: string, run: () => void, note?: string];
function discuss(who: string, lines: string[], choices: Choice[]): void {
  paused = true;
  held.clear();
  joy = null;
  stick.hidden = true;
  line.classList.remove('on');
  const box = el('div', 'said');
  box.append(text('h2', who), ...lines.map((l) => text('p', l.replace(/^» /, ''), l.startsWith('»') ? 'means' : '')));
  const list = el('div', 'choices');
  choices.forEach(([label, run, note], i) => {
    const b = button(label, run);
    b.dataset.key = String(i + 1);
    if (note) {
      const s = el('small');
      s.textContent = note;
      b.append(s);
    }
    list.append(b);
  });
  talk.replaceChildren(box, list);
  talk.hidden = false;
}

function meet(): void {
  if (!playing || paused || !nearWho) return;
  if (nearWho === 'home') {
    lastPage();
    return;
  }
  if (nearWho === 'lilja') {
    reply(night.kept.has('swim') ? 'Lilja' : 'The girl', morningLilja(after));
    return;
  }
  if (phase === 'morning') reply(NAMES[nearWho], morningOf(nearWho, after));
  else visit(nearWho);
}

function reply(name: string, s: Said): void {
  discuss(name, s.lines, s.reply ? [[s.reply.label, () => discuss(name, [s.reply!.said], [['Leave', hush]])], ['Leave', hush]] : [['Leave', hush]]);
}

function visit(who: Who): void {
  const e = evening;
  const p = TALK[who];
  const name = NAMES[who];
  if (e.taken.has(who)) {
    discuss(name, [BLANK[who]], [['Leave', hush]]);
    return;
  }
  const help = e.helped.get(who);
  const lines = [help ? p.after[help] : e.seen ? p.knows : p.hello];
  if (!help && !e.seen && e.light === 0) lines.push(NO_LIGHT);
  const choices: Choice[] = [];
  if (e.canAsk(who)) {
    choices.push([p.ask, () => {
      const pick = (kind: 'gift' | 'small'): Choice => [p[kind].label, () => {
        e.ask(who, kind);
        sound.play(kind === 'gift' ? 'chime' : 'echo');
        if (kind === 'gift' && who !== 'torvald' && who !== 'olle') figures.react({ k: 'light', x: night.signe.x, y: night.signe.y });
        discuss(name, [...p[kind].said, `» ${p[kind].means}`], [['Go', () => {
          hush();
          say(EVENING.hours[e.light] ?? '', 4);
        }]]);
      }, 'uses an hour of light'];
      discuss(name, p.answer, [pick('gift'), pick('small'), ['Not now', hush]]);
    }]);
  }
  const takeAll: Choice = ['Take everything', () => {
    discuss(name, ['You could reach in and take all of it. Every winter, every face, every word. It would take no time at all.'], [
      ['Take everything', () => {
        if (!e.take(who)) return;
        sound.play('hollow');
        figures.people = villagers();
        const at = PEOPLE.find((q) => q.id === who)!;
        figures.react({ k: 'take', who: 'wolf', x: at.x, y: at.y });
        const wasSeen = e.seen === who;
        discuss(name, [EVENING.taken, p.taken, `» ${LIFE} Power, to spend tonight.`], [['Go', () => {
          hush();
          if (wasSeen) say(EVENING.seen, 4);
        }]]);
      }],
      ['Let it be', hush],
    ]);
  }];
  // Once she has done it, it is the first thing she thinks of (Daniel's rule for the hunger).
  if (e.taken.size > 0) choices.unshift(takeAll);
  else choices.push(takeAll);
  choices.push(['Leave', hush]);
  discuss(name, lines, choices);
}

/** Walking about at home: who is near, and whether she has reached the ice. */
function aboutTown(dt: number): void {
  const s = night.signe;
  const l = night.lilja;
  if (liljaTo) {
    const dx = liljaTo.x - l.x;
    const dy = liljaTo.y - l.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.3) {
      const { then } = liljaTo;
      liljaTo = null;
      l.vx = l.vy = 0;
      then();
    } else {
      l.vx = (dx / d) * 5.4;
      l.vy = (dy / d) * 5.4;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.face = Math.atan2(dy, dx);
    }
    nearWho = null;
    return;
  }
  nearWho = evening.near(s.x, s.y);
  if (phase === 'morning') {
    const home = HOUSES[0]!;
    if (Math.hypot(l.x - s.x, l.y - s.y) < 1.8) nearWho = 'lilja';
    if (Math.hypot(home.x - 1.15 - s.x, home.y + 0.3 - s.y) < 1.3) nearWho = 'home';
    if (s.y < HOME_Y - 0.2 && lineT <= 0) say(MORNING.ice);
    return;
  }
  if (s.y > HOME_Y - 0.2) return;
  if (evening.light === 0) {
    setOff();
    return;
  }
  discuss('The ice', [`${EVENING.hours[evening.light] ?? 'There is light left for three.'} But the cold hasn't settled yet, either.`], [
    ['Go now', () => {
      hush();
      setOff();
    }],
    ['Not yet', () => {
      s.y = HOME_Y + 0.7;
      s.vy = 0;
      hush();
    }],
  ]);
}

/** The light in the sky, for each hour. */
const DUSK: Sky[] = [[0.34, 0.42, 0.68, 0.5], [0.46, 0.46, 0.7, 0.75], [0.66, 0.54, 0.66, 0.88], [0.86, 0.66, 0.64, 0.94]];
const DAWN: Sky = [0.86, 0.88, 0.96, 0.97];
const NIGHT_SKY: Sky = [0.46, 0.57, 0.73, 0];
let sky: [number, number, number, number] = [...NIGHT_SKY];

function card(...nodes: (HTMLElement | string)[]): HTMLElement {
  const c = el('div', 'card');
  c.append(...nodes);
  veil.replaceChildren(c);
  veil.hidden = false;
  paused = true;
  select(null);
  aiming = null;
  spellButtons.forEach((b) => b.classList.remove('on'));
  held.clear();
  joy = null;
  stick.hidden = true;
  return c;
}
function button(text: string, run: () => void, cls = ''): HTMLButtonElement {
  const b = el('button', cls);
  b.textContent = text;
  b.addEventListener('click', run);
  return b;
}
function text(tag: 'h1' | 'h2' | 'p', t: string, cls = ''): HTMLElement {
  const e = el(tag, cls);
  e.textContent = t;
  return e;
}
function row(...b: HTMLElement[]): HTMLElement {
  const r = el('div', 'row');
  r.append(...b);
  return r;
}
function resume(): void {
  veil.hidden = true;
  paused = false;
}

function openCharm(id: Keepsake): void {
  if (!playing || paused || !night.kept.has(id)) return;
  const k = KEEPSAKES[id];
  if (phase === 'morning') {
    card(text('h2', k.title), text('p', k.memory), row(button('Keep it', resume)));
    return;
  }
  // The card names only what she gains (Daniel). What she loses, she finds out.
  card(
    text('h2', k.title),
    text('p', k.memory),
    row(
      button(`Burn it: +${TUNE.burn[id]} Power`, () => {
        resume();
        night.burn(id);
      }, 'burn'),
      button('Keep it', resume),
    ),
  );
}

function askTake(): void {
  if (!playing || paused) return;
  const target = night.takeable();
  if (!target) return;
  const lilja = target.who === 'lilja';
  if (!lilja) {
    night.take();
    return;
  }
  card(
    text('h2', night.kept.has('swim') ? 'Lilja' : 'The girl'),
    text('p', 'You could reach into her and take all of it. You have always known how.'),
    row(button('Take everything', () => { resume(); night.take(); }), button('Let it be', resume)),
  );
}

function title(): void {
  const best = Number(read('kept') ?? -1);
  card(
    text('h1', 'One Night'),
    text('p', 'An evening, a night and a morning. Your sister is out on the ice. Bring her home before the cold does.'),
    row(button('Play with sound', () => begin(true), 'main'), button('Play without', () => begin(false))),
    ...(best >= 0 ? [row(button('Straight onto the ice', () => {
      // With sound or without, as last time.
      sound.setMuted(read('sound') !== 'on', false);
      sound.unlock();
      veil.hidden = true;
      start(newSeed());
    }))] : []),
    text('p', matchMedia('(hover: none)').matches ? 'Drag anywhere to walk. On the ice, tap a spell, then tap where.' : 'WASD or hold the mouse to walk, E to talk. On the ice, press 1–4, then click. Aiming slows the night.', 'dim'),
    text('p', best >= 0 ? `Your best night: home with ${best} of 4 memories.` : 'A prototype for Vidmark. Ten minutes or so.', 'dim'),
    text('p', 'Drawn live, without an engine; built with TypeScript and Vite. Sounds from Freesound and Kenney (CC0), played with Howler.', 'dim'),
  );
}
function begin(withSound: boolean): void {
  write('sound', withSound ? 'on' : 'off');
  sound.setMuted(!withSound, false);
  sound.unlock();
  veil.hidden = true;
  startEvening(newSeed());
}
function newSeed(): number {
  return (Date.now() / 1000) | 0;
}

/** Home, after the morning: what is left of all of them. */
function lastPage(): void {
  playing = false;
  const n = after.night as Night;
  const e = ending(n, !evening.taken.has('torvald'));
  card(text('h2', e.title), ...e.lines.map((l) => text('p', l)), ...eveningEnding(evening).map((l) => text('p', l)), stats(n), row(button('Another evening', () => startEvening(newSeed()), 'main'), button('Straight onto the ice', () => start(newSeed()))));
  veil.querySelector('button')?.focus();
}
function stats(n: Night): HTMLElement {
  const gone = CHARMS.filter((c) => !n.kept.has(c.id)).length;
  return text('p', `${Math.floor(n.time / 60)} min ${Math.round(n.time % 60)} s on the ice · ${gone === 0 ? 'nothing burned' : `${gone} burned`} · ${n.wounds} ${n.wounds === 1 ? 'wound' : 'wounds'}`, 'dim');
}

function finish(): void {
  const n = night;
  if (!n.over) return;
  playing = false;
  if (n.over.won) {
    if (n.kept.size > Number(read('kept') ?? -1) && !n.lilja.hollow) write('kept', String(n.kept.size));
    if (whole) {
      fade('', startMorning);
      return;
    }
    const e = ending(n);
    card(text('h2', e.title), ...e.lines.map((l) => text('p', l)), stats(n), row(button('Another night', () => start(newSeed()), 'main'), button('Begin with the evening', () => startEvening(newSeed()))));
  } else {
    deaths++;
    card(
      text('p', DEATHS[n.over.cause!]),
      text('h2', 'No. That isn\'t what happened.'),
      text('p', deaths % 2 ? 'You must be remembering it wrong.' : 'You were there. Think.'),
      row(button('Remember it again', again, 'main'), whole ? button('Back to the evening', () => startEvening(n.seed)) : button('Another night', () => start(newSeed()))),
    );
  }
  veil.querySelector('button')?.focus();
}
function read(k: string): string | null {
  try {
    return localStorage.getItem(`vidmark.night.${k}`);
  } catch {
    return null;
  }
}
function write(k: string, v: string): void {
  try {
    localStorage.setItem(`vidmark.night.${k}`, v);
  } catch {
    // Storage blocked: the best night is forgotten, fittingly.
  }
}

// --- Input ------------------------------------------------------------------------------------
const held = new Set<string>();
const DIRS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
let mouse: { x: number; y: number } | null = null;
let joy: { id: number; x: number; y: number; dx: number; dy: number; mouse: boolean } | null = null;
let keyDownAt = 0;

addEventListener('keydown', (e) => {
  if (e.code in DIRS) {
    held.add(e.code);
    if (!paused) e.preventDefault();
  }
  if (e.repeat) return;
  if (!talk.hidden) {
    const n = Number(/^Digit([1-9])$/.exec(e.code)?.[1] ?? 0);
    if (n) talk.querySelector<HTMLButtonElement>(`[data-key="${n}"]`)?.click();
    return;
  }
  if (paused) return;
  if (phase !== 'night') {
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      meet();
    }
    return;
  }
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  if (i >= 0) {
    const s = SPELLS[i]!.id;
    select(aiming === s ? null : s);
    keyDownAt = performance.now();
  }
  if (e.code === 'Escape') select(null);
  if (e.code === 'KeyE') askTake();
});
addEventListener('keyup', (e) => {
  held.delete(e.code);
  const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
  // Hold the key, aim, let go; or tap it and click.
  if (i >= 0 && aiming === SPELLS[i]!.id && mouse && performance.now() - keyDownAt > 220) castAt(mouse.x, mouse.y);
});
addEventListener('blur', () => held.clear());
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  select(null);
});
canvas.addEventListener('pointerdown', (e) => {
  if (!playing || paused || e.button === 2) return;
  if (aiming) {
    pointAt(e.clientX, e.clientY);
    castAt(e.clientX, e.clientY);
    return;
  }
  if (joy) return;
  // Tapping someone she is standing beside is a way of speaking to them.
  const who = nearWho && nearWho !== 'home' ? (nearWho === 'lilja' ? night.lilja : PEOPLE.find((p) => p.id === nearWho)!) : null;
  const at = toIce(e.clientX, e.clientY);
  if (who && phase !== 'night' && Math.abs(at.x - who.x) < 0.7 && at.y < who.y + 0.4 && at.y > who.y - 1.9) {
    meet();
    return;
  }
  joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, mouse: e.pointerType === 'mouse' };
  canvas.setPointerCapture(e.pointerId);
  if (!joy.mouse) {
    stick.hidden = false;
    stick.style.left = `${e.clientX}px`;
    stick.style.top = `${e.clientY}px`;
    (stick.firstChild as HTMLElement).style.transform = '';
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY };
  if (aiming && !dragCast) pointAt(e.clientX, e.clientY);
  if (joy?.id === e.pointerId && !joy.mouse) {
    const dx = e.clientX - joy.x;
    const dy = e.clientY - joy.y;
    const d = Math.hypot(dx, dy);
    const k = Math.min(1, 44 / (d || 1));
    joy.dx = Math.abs(d) < 7 ? 0 : (dx * k) / 44;
    joy.dy = Math.abs(d) < 7 ? 0 : (dy * k) / 44;
    (stick.firstChild as HTMLElement).style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }
});
for (const type of ['pointerup', 'pointercancel'] as const) {
  canvas.addEventListener(type, (e) => {
    if (joy?.id !== e.pointerId) return;
    joy = null;
    stick.hidden = true;
  });
}

function moveInput(): { mx: number; my: number } {
  let mx = 0;
  let my = 0;
  for (const k of held) {
    mx += DIRS[k]?.[0] ?? 0;
    my += DIRS[k]?.[1] ?? 0;
  }
  if (joy) {
    if (joy.mouse && mouse) {
      const p = toIce(mouse.x, mouse.y);
      const dx = p.x - night.signe.x;
      const dy = p.y - night.signe.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.35) {
        mx = dx / d;
        my = dy / d;
      }
    } else {
      mx = joy.dx;
      my = joy.dy;
    }
  }
  return { mx, my };
}

// --- What happens, as the player feels it --------------------------------------------------------
let stepT = 0;
function react(e: Ev): void {
  figures.react(e);
  const near = 'x' in e ? Math.max(0, 1 - Math.hypot(e.x - night.signe.x, e.y - night.signe.y) / 13) : 1;
  switch (e.k) {
    case 'crack':
      if (near > 0.6) {
        sound.play('creak');
        shake = Math.max(shake, 0.06);
      }
      break;
    case 'break':
      if (near > 0.3) sound.play('crack');
      shake = Math.max(shake, 0.28 * near);
      break;
    case 'splash':
      if (near > 0.1) sound.play('splash');
      break;
    case 'thud':
      if (near > 0.2) sound.play('hit');
      shake = Math.max(shake, 0.25 * near);
      if (night.wolves.some((w) => w.state === 'stunned' && w.t > 2.3)) once('crate');
      break;
    case 'shatter':
      sound.play('hit');
      once('fish');
      break;
    case 'light':
      sound.play('mend');
      break;
    case 'freeze':
      sound.play('strengthen');
      break;
    case 'cast':
      sound.play(e.spell);
      if (e.spell === 'push') shake = Math.max(shake, 0.18);
      break;
    case 'bite':
      sound.play('bite');
      shake = 0.7;
      hold = 0.09;
      red = 1;
      navigator.vibrate?.(60);
      break;
    case 'burn':
      sound.play('burn');
      say(BURNED, 5);
      hold = 0.25;
      shake = 0.4;
      break;
    case 'take':
      sound.play('hollow');
      say(e.who === 'lilja' ? LINES.takeLilja : LINES.takeWolf, 5);
      hold = 0.3;
      break;
    case 'howl':
      sound.play('howl');
      once('wolves');
      break;
    case 'found':
      sound.play('chime');
      say(night.kept.has('swim') ? LINES.foundKnown : LINES.foundStranger, 5.5);
      break;
    case 'turn':
      sound.play('groan');
      shake = 0.8;
      break;
    case 'wasted':
      say(e.spell === 'mend' && e.water ? LINES.mendWater : LINES.wasted, 3);
      break;
    case 'nopower':
      pips.classList.remove('short');
      void pips.offsetWidth;
      pips.classList.add('short');
      once('nopower', 5);
      break;
    case 'maren':
      figures.ghost = 9;
      sound.play('chime');
      say(LINES.maren, 7);
      break;
    case 'firedies':
      once('firedies');
      break;
    case 'end':
      sound.play(e.won ? 'chime' : 'fall');
      setTimeout(finish, e.won ? 1500 : 1300);
      break;
    default:
      break;
  }
}

/** Whoever she took from in the evening is out here with her. */
function whisper(dt: number): void {
  const lives = [...evening.taken];
  if (lives.length === 0) return;
  echoT -= dt;
  if (echoT > 0 || lineT > 0) return;
  echoT = 22 + Math.random() * 16;
  const says = ECHOES[lives[Math.floor(Math.random() * lives.length)]!];
  sound.play('echo');
  say(says[Math.floor(Math.random() * says.length)]!, 3.2);
  line.classList.add('echo');
}

/** Says what a thing is for, the first time she is near it. */
let leftT = 0;
function notice(dt: number): void {
  const s = night.signe;
  let thin = false;
  let open = false;
  let gives = false;
  for (let a = 0; a < 8; a++) {
    const x = s.x + Math.cos(a * 0.785) * 2;
    const y = s.y + Math.sin(a * 0.785) * 2;
    const i = night.at(x, y);
    if (night.isOpen(x, y)) open = true;
    else if (night.ground[i] === 0 && night.ice[i] === THIN) {
      thin = true;
      if (night.stress[i]! >= GIVES) gives = true;
    }
  }
  // This one can't wait its turn.
  if (night.inWater && night.kept.has('swim')) once('swim', 3);
  if (lineT > 0) return;
  if (gives) once('gives');
  if (thin && night.kept.has('story')) once('dark');
  if (open) once('water', 4.5);
  if (night.things.some((t) => t.kind === 'brazier' && t.fire <= 0 && Math.hypot(t.x - s.x, t.y - s.y) < 4)) once('brazier');
  if (night.warmth < 30) once('cold');
  if (night.father && Math.hypot(night.father.x - s.x, night.father.y - s.y) < 9) once('father');
  if (night.markers.some((m) => Math.hypot(m.x - s.x, m.y - s.y) < 3)) once('route');
  const l = night.lilja;
  leftT -= dt;
  if (l.found && l.stuck > 0.8 && leftT <= 0) {
    leftT = 12;
    say(LINES.left);
  }
  if (night.wolves.some((w) => w.state === 'drown')) once('drown');
}

// --- Every frame -------------------------------------------------------------------------------------
function hud(): void {
  const n = night;
  (warmth.firstChild as HTMLElement).style.transform = `scaleX(${n.warmth / 100})`;
  warmth.classList.toggle('low', n.warmth < 35);
  const own = Math.min(n.power, n.maxPower);
  const key = `${own}/${n.maxPower}/${n.power}`;
  if (pips.dataset.key !== key) {
    pips.dataset.key = key;
    pips.setAttribute('aria-label', `Power ${n.power}`);
    pips.replaceChildren(...Array.from({ length: Math.max(n.maxPower, n.power) }, (_, i) => el('b', i >= n.maxPower ? 'once' : i < own ? 'on' : '')));
  }
  if (wounds.childElementCount !== n.wounds) wounds.replaceChildren(...Array.from({ length: n.wounds }, () => el('s')));
  bar.classList.toggle('empty', n.power < 1);
  charmButtons.forEach((b, i) => {
    const gone = !n.kept.has(CHARMS[i]!.id);
    b.classList.toggle('gone', gone);
    b.disabled = gone;
    if (gone) {
      b.title = '';
      b.setAttribute('aria-label', 'Something was here');
    } else {
      b.title = KEEPSAKES[CHARMS[i]!.id].title;
      b.setAttribute('aria-label', KEEPSAKES[CHARMS[i]!.id].title);
    }
  });
  take.hidden = !playing || paused || !n.takeable();
  charms.hidden = !playing;
  status.hidden = bar.hidden = !playing || phase !== 'night';
  hours.hidden = !playing || phase !== 'evening' || evening.farewell === null || liljaTo !== null;
  if (hours.dataset.key !== String(evening.light)) {
    hours.dataset.key = String(evening.light);
    hours.setAttribute('aria-label', `Light left: ${evening.light} of ${HOURS} hours`);
    hours.replaceChildren(...Array.from({ length: HOURS }, (_, i) => el('b', i < evening.light ? 'on' : '')));
  }
  speak.hidden = !playing || paused || phase === 'night' || nearWho === null;
  if (!speak.hidden) {
    const name = nearWho === 'home' ? 'Go in' : nearWho === 'lilja' ? `Talk to ${n.kept.has('swim') ? 'Lilja' : 'the girl'}` : `Talk to ${NAMES[nearWho as Who].replace('The', 'the')}`;
    if (speak.textContent !== name) speak.textContent = name;
  }
}

/** Lowered while playing if the device can't keep up. */
let quality = 1;
function resize(): void {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  // The ice is soft enough to draw at a lower resolution: phones stay cool.
  const k = Math.min(1.25, dpr, 1300 / Math.max(innerWidth, innerHeight)) * quality;
  groundCanvas.width = Math.round(innerWidth * k);
  groundCanvas.height = Math.round(innerHeight * k);
}
addEventListener('resize', resize);

function frame(dt: number): void {
  clock += dt;
  lineT -= dt;
  if (lineT <= 0) line.classList.remove('on');
  hold = Math.max(0, hold - dt);
  if (playing && !paused && hold <= 0) {
    // Aiming slows the night almost to a stop: time to think, not to rest.
    acc = Math.min(0.1, acc + dt * (aiming ? 0.13 : 1));
    while (acc >= STEP) {
      acc -= STEP;
      night.step(STEP, moveInput());
      for (const e of night.events.splice(0)) react(e);
      const v = Math.hypot(night.signe.vx, night.signe.vy);
      stepT += v * STEP;
      if (stepT > 1.15 && !night.inWater) {
        stepT = 0;
        sound.step(night.ground[night.at(night.signe.x, night.signe.y)] === 1 ? 'snow' : 'ice');
      }
    }
    if (phase === 'night') {
      notice(dt);
      whisper(dt);
    } else aboutTown(dt);
  }
  const s = night.signe;
  const wantX = s.x + s.vx * 0.42;
  const wantY = s.y + s.vy * 0.5 - (s.y > HOME_Y - 2 ? 1.5 : 0);
  const k = 1 - Math.exp(-3.4 * dt);
  camX += (Math.max(4, Math.min(W - 4, wantX)) - camX) * k;
  camY += (Math.max(3, Math.min(H - 4, wantY)) - camY) * k;
  shake = Math.max(0, shake - dt * 1.7);
  red = Math.max(0, red - dt * 1.6);
  if (phase !== 'night') storm = 0.12;
  else storm += ((night.lilja.found ? 0.85 : Math.min(0.4, night.time / 500)) - storm) * (1 - Math.exp(-0.5 * dt));
  const v = view();
  const amp = shake * shake * 0.5;
  v.camX += (Math.random() - 0.5) * amp;
  v.camY += (Math.random() - 0.5) * amp;
  const wanted = phase === 'evening' ? DUSK[evening.light]! : phase === 'morning' ? DAWN : NIGHT_SKY;
  const ks = 1 - Math.exp(-1.1 * dt);
  sky = sky.map((c, i) => c + (wanted[i]! - c) * ks) as typeof sky;
  figures.sky = sky;
  ground.draw(night, v, dt, clock, storm, 9 - storm * 2.4, sky);
  figures.colour = ground.colour;
  const dpr = canvas.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const aim: Aim | null = aiming ? { spell: aiming, ...toIce(pointer.x, pointer.y) } : null;
  figures.draw(g, night, v, innerWidth, innerHeight, dt, clock, storm, aim);
  frost.style.opacity = String(playing ? Math.max(0, Math.min(1, (52 - night.warmth) / 48)) * (0.88 + 0.12 * Math.sin(clock * 2.6)) : 0);
  hurt.style.opacity = String(red * 0.9);
  sound.setExposure(0.4 + storm * 0.6);
  sound.setFireNearness(Math.max(0, ...night.fires().map((f) => 1 - Math.hypot(f.x - s.x, f.y - s.y) / 7)));
  hud();
}

let last = performance.now();
let slow = 0;
function loop(now: number): void {
  // Two seconds' worth of slow frames, and the ice is drawn a little softer.
  const ms = now - last;
  if (playing && !paused && ms < 200) slow = ms > 24 ? slow + ms : Math.max(0, slow - ms * 2);
  if (slow > 2000 && quality > 0.5) {
    quality *= 0.8;
    slow = 0;
    resize();
  }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame(dt);
  requestAnimationFrame(loop);
}

resize();
title();
requestAnimationFrame(loop);
if (import.meta.env.DEV) Object.assign(window, { proto: { get night() { return night; }, get evening() { return evening; }, get phase() { return phase; }, frame, start, startEvening, castAt, select, held, meet, get near() { return nearWho; } } });
