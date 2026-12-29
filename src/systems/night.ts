import { HEARD } from '../../content/data/heard';
import { KEEPSAKES, type KeepsakeId } from '../../content/data/keepsakes';
import { WALKERS, type WalkerDef, type WalkerId } from '../../content/data/walkers';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { eveningsSat, heard } from './evening';

// The nights in Runhem (docs/chapter-3-runhem.md, step 4). After an evening in
// the hall some of them get up and walk north, calm and glad. What Signe has
// been told can turn them round; whoever is still walking in the morning is
// gone. Where they are on the moor is src/kallsjo/walkers.ts.

/** Set while it is night in Runhem. */
export const FLAG_RUNHEM_NIGHT = 'runhem_night';
const FLAG_NIGHTS = 'runhem_nights';
const FLAG_ALOUD = 'told_aloud';
const FLAG_RUNG = 'bell_rung';
const FLAG_GATE = 'gate_held';
/** The lanterns at the mark were out, and the sled's runners weak, when the night began (src/systems/wardens.ts). */
export const FLAG_DARK = 'lanterns_out';
export const FLAG_RUNNERS = 'runners_gone';
export const NIGHTS = 3;
/** The posts of the north gate, and the hall-bell, on the map. */
const GATEPOSTS = [4, 5];
export const HALL_BELL = 2;

/** `walk_nils`: how far along the road they are, in squares; or what became of them. */
const walkFlag = (id: WalkerId) => `walk_${id}`;
const triedFlag = (id: WalkerId, what: string) => `tried_${id}_${what}`;
const hurryFlag = (id: WalkerId) => `hurry_${id}`;

export type Fate = 'home' | 'gone' | 'hollow';

export const walkerDef = (id: string): WalkerDef => {
  const def = WALKERS.find((w) => w.id === id);
  if (!def) throw new Error(`Nobody called "${id}" walks`);
  return def;
};

export const nightsHad = (s: Readonly<GameState>): number => Number(s.flags[FLAG_NIGHTS] ?? 0);

/** All three nights are over: there is only the road north left. */
export const nightsOver = (s: Readonly<GameState>): boolean => nightsHad(s) >= NIGHTS && !s.flags[FLAG_RUNHEM_NIGHT];

/** She has sat an evening through, and has not seen the night that follows it. */
export const nightDue = (s: Readonly<GameState>): boolean => s.map === 'runhem' && nightsHad(s) < Math.min(NIGHTS, eveningsSat(s));

/** How far along they are, or null if they are not walking. */
export function walkedTo(s: Readonly<GameState>, id: WalkerId): number | null {
  const v = s.flags[walkFlag(id)];
  return typeof v === 'number' ? v : null;
}

export const fateOf = (s: Readonly<GameState>, id: WalkerId): Fate | null => {
  const v = s.flags[walkFlag(id)];
  return v === 'home' || v === 'gone' || v === 'hollow' ? v : null;
};

/** Everyone who walked on the last night came home as themselves. */
export const nobodyLost = (s: Readonly<GameState>): boolean =>
  WALKERS.every((w) => w.night !== nightsHad(s) || fateOf(s, w.id) === null || fateOf(s, w.id) === 'home');

/** Everyone who is out there now, on their way north. */
export const walking = (s: Readonly<GameState>): WalkerDef[] => WALKERS.filter((w) => walkedTo(s, w.id) !== null);

/** The last of them, on the third night: Maren speaks through whoever it is, once. */
export const lastToWalk = (s: Readonly<GameState>): WalkerDef | undefined => walking(s).find((w) => w.last);

/** They get up and go. `length`: of each road, in squares. Before the rest that takes the gate's Craft with it, see `gateHeld`. */
export function beginNight(s: GameState, length: (road: WalkerDef['road']) => number, held: number): void {
  const night = nightsHad(s) + 1;
  s.flags[FLAG_NIGHTS] = night;
  s.flags[FLAG_GATE] = held > 0;
  for (const w of WALKERS) {
    if (w.night !== night) continue;
    if (w.npc && (s.npcs[w.npc].hollowed || s.npcs[w.npc].gone)) continue; // a Hollow walks nowhere
    if (w.gorge && s.flags.dam_outcome !== 'broken') continue;
    if (w.insteadOf && !s.npcs[w.insteadOf].hollowed) continue;
    s.flags[walkFlag(w.id)] = Math.max(0, w.from * length(w.road) - held);
  }
}

/** She has shut the north gate and put Craft in it: it takes them a while to get past. */
export const gateHeld = (s: Readonly<GameState>): boolean => GATEPOSTS.some((id) => s.world.objects[id]?.effect?.kind === 'strengthened');
export const wasHeld = (s: Readonly<GameState>): boolean => !!s.flags[FLAG_GATE];

/** Kept with the game, so that a reload finds them where they were. */
export function keepWalk(s: GameState, id: WalkerId, d: number): void {
  if (walkedTo(s, id) !== null) s.flags[walkFlag(id)] = Math.round(d * 10) / 10;
}

export function turned(s: GameState, id: WalkerId): void {
  if (walkedTo(s, id) !== null) s.flags[walkFlag(id)] = 'home';
}

/** Up at the mark, and helped onto the sled. */
export function reached(s: GameState, id: WalkerId): void {
  if (walkedTo(s, id) === null) return;
  s.flags[walkFlag(id)] = 'gone';
  const { npc } = walkerDef(id);
  if (npc) s.npcs[npc].gone = true;
}

/** Signe has emptied them where they stood. */
export function emptied(s: GameState, id: WalkerId): void {
  s.flags[walkFlag(id)] = 'hollow';
}

/** She has been told this, and has not tried it on them tonight. */
export const canSay = (s: Readonly<GameState>, id: WalkerId, what: string): boolean =>
  heard(s).some((h) => h.id === what) && !s.flags[triedFlag(id, what)];

/** Whether this is what turns them round. What they have given her is not in them any more. (Remind puts it back for as long as it takes.) */
function callsHome(s: Readonly<GameState>, id: WalkerId, what: string): boolean {
  const h = HEARD.find((q) => q.id === what);
  const { npc } = walkerDef(id);
  return !!h && !!npc && h.calls === npc && !(h.given && s.npcs[npc].offered);
}

/** Says it to them. The right thing turns them round; anything else, and they walk on a little faster. */
export function sayTo(s: GameState, id: WalkerId, what: string): boolean {
  if (!HEARD.some((q) => q.id === what)) throw new Error(`Nobody tells "${what}"`);
  s.flags[triedFlag(id, what)] = true;
  if (callsHome(s, id, what)) {
    turned(s, id);
    return true;
  }
  s.flags[hurryFlag(id)] = hurry(s, id) + 1;
  return false;
}

/** How many times they have been called by the wrong thing tonight. */
export const hurry = (s: Readonly<GameState>, id: WalkerId): number => Number(s.flags[hurryFlag(id)] ?? 0);

/** Tells a Keepsake aloud, all of it: it goes out into the snow, and does not come back. No Power comes of it. */
export function tellAloud(s: GameState, id: KeepsakeId): void {
  if (!A.hasKeepsake(s, id) || KEEPSAKES.find((k) => k.id === id)!.hiddenUntilLate) throw new Error(`She can't tell "${id}"`);
  s.keepsakes[id].status = 'burned';
  s.flags[FLAG_ALOUD] = true;
}

/** Whether she just told one, once. */
export function wasAloud(s: GameState): boolean {
  const told = !!s.flags[FLAG_ALOUD];
  delete s.flags[FLAG_ALOUD];
  return told;
}

/** The bell hangs as it should, somebody is out there, and it has not been rung tonight. */
export const canRing = (s: Readonly<GameState>): boolean => s.world.objects[HALL_BELL]?.broken === false && walking(s).length > 0 && !s.flags[FLAG_RUNG];

/** Rings the hall-bell. Those it is enough for turn round. */
export function ringBell(s: GameState): void {
  s.flags[FLAG_RUNG] = true;
  for (const w of walking(s)) if (w.bell) turned(s, w.id);
}

/** Morning, or she has left: whoever is still walking has got there. */
export function endNight(s: GameState): boolean {
  const was = !!s.flags[FLAG_RUNHEM_NIGHT] && FLAG_GATE in s.flags;
  for (const w of walking(s)) reached(s, w.id);
  for (const key of Object.keys(s.flags)) if (/^(tried|hurry|pole)_/.test(key)) delete s.flags[key];
  for (const key of [FLAG_RUNG, FLAG_GATE, FLAG_ALOUD, FLAG_RUNHEM_NIGHT, FLAG_DARK, FLAG_RUNNERS]) delete s.flags[key];
  return was;
}
