import { WAS, WAS_PLACES, WAS_THINGS } from '../../content/data/kallsjo-was';
import type { Tile } from '../iso/types';
import { ICE, THIN } from '../look/scene';
import { ExploredMap } from '../state/explored';
import type { GameState, MapMemory } from '../state/GameState';
import type { Place } from './place';

// Carries a save from the old, larger Kallsjö over to the new one: where Signe
// stands, what she has pushed, the ice she has worked on, and the map in her
// journal. Everything else in a save is the same in both.
//
// The two maps have the same places, but not at the same distances from each
// other. So a spot is found by the places round it: right beside one, it keeps
// its distance to it; between them, it is weighed from all of them.

type Pair = readonly [from: Tile, to: Tile];

/** Within this many squares of a place, a spot keeps its distance to it. */
const BESIDE = 5;
/** How much smaller the new map is, for spots far from any place. */
const SHRINK = 0.35;
/** East of this on the old map is the hermit's side of the lake. */
const HERMITS_POINT = 185;

function follow(p: Tile, pairs: readonly Pair[], scale: number, beside: number): Tile {
  let x = 0;
  let y = 0;
  let sum = 0;
  let nearest = Infinity;
  let kept: Tile | null = null;
  for (const [from, to] of pairs) {
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    if (d <= beside && d < nearest) {
      nearest = d;
      kept = { x: to.x + p.x - from.x, y: to.y + p.y - from.y };
    }
    const w = 1 / Math.max(1, d) ** 3;
    x += w * (to.x + (p.x - from.x) * scale);
    y += w * (to.y + (p.y - from.y) * scale);
    sum += w;
  }
  return kept ?? { x: x / sum, y: y / sum };
}

function pairsOf(place: Place): Pair[] {
  return place.map.places.flatMap((p) => {
    const was = WAS_PLACES[p.id];
    return was ? [[{ x: was[0], y: was[1] }, p.tile] as const] : [];
  });
}

/** The free square nearest a spot that she can stand on, on ice that holds, and on the same side of the cracks. */
function standing(place: Place, spot: Tile, side: 'north' | 'south' | null): Tile {
  const { bandY0, bandY1 } = place.map.numbers;
  let best: Tile | null = null;
  let nearest = Infinity;
  for (let y = 0; y < place.h; y++) for (let x = 0; x < place.w; x++) {
    const d = Math.hypot(x - spot.x, y - spot.y);
    if (d >= nearest || (side === 'north' && y >= bandY0!) || (side === 'south' && y <= bandY1!)) continue;
    if (place.ice[y * place.w + x] === THIN || !place.isFree(x + 0.5, y + 0.5)) continue;
    nearest = d;
    best = { x, y };
  }
  return best ?? place.map.spawn;
}

/** One square of the old lake, in the new one. The rows of cracked ice stay whole rows, so a way made across them still leads across. */
function carryIce(place: Place, pairs: readonly Pair[], old: Tile): Tile {
  const n = place.map.numbers;
  if (old.y < WAS.bandY0 || old.y > WAS.bandY1) {
    const p = follow(old, pairs, SHRINK, BESIDE);
    return { x: Math.round(p.x), y: Math.round(p.y) };
  }
  const y = n.bandY0! + old.y - WAS.bandY0;
  for (const [was, now] of [[WAS.safeRouteX, n.safeRouteX!], [WAS.iceRoadX, n.iceRoadX0! + 1]] as const) {
    if (Math.abs(old.x - was) <= 3) return { x: now + old.x - was, y };
  }
  return { x: Math.round(follow({ x: old.x, y: WAS.bandY0 + 1 }, pairs, SHRINK, 0).x), y };
}

function carryMemory(place: Place, m: MapMemory): MapMemory {
  const pairs = pairsOf(place);
  const on = (t: Tile) => t.x >= 0 && t.y >= 0 && t.x < place.w && t.y < place.h;

  const objects: MapMemory['world']['objects'] = {};
  for (const [id, was] of Object.entries(m.world.objects)) {
    const o = place.map.objects.find((q) => q.id === Number(id));
    const from = WAS_THINGS[Number(id)];
    if (!o || !from) continue; // trees and sprigs that aren't on the new map
    const { at, ...rest } = was;
    objects[id] = rest;
    // She pushed it a little way: it lies as far from where it stood, if there is room.
    if (at) {
      const to = { x: o.footprint.x + at.x - from[0], y: o.footprint.y + at.y - from[1] };
      const room = place.roomFor(o, to);
      if (room) objects[id].at = to;
    }
  }

  const tiles: MapMemory['world']['tiles'] = {};
  for (const [key, was] of Object.entries(m.world.tiles)) {
    const [x, y] = key.split(',').map(Number) as [number, number];
    const to = carryIce(place, pairs, { x, y });
    if (on(to) && place.ground[to.y * place.w + to.x] === ICE) tiles[`${to.x},${to.y}`] = was;
  }

  // The journal: whatever she had sketched, where it lies now.
  const drawn = ExploredMap.fromBase64(m.sketched.tiles, WAS.size, WAS.size);
  const map = ExploredMap.empty(place.w, place.h);
  if (m.sketched.tiles) {
    for (let y = 0; y < WAS.size; y++) for (let x = 0; x < WAS.size; x++) {
      if (!drawn.has(x, y)) continue;
      const p = follow({ x, y }, pairs, SHRINK, 0);
      map.sketchAround([{ x: Math.round(p.x), y: Math.round(p.y) }], 1);
    }
  }
  map.sketchAround(place.map.places.filter((p) => m.sketched.places.includes(p.id)).map((p) => p.tile), 3);

  // The hermit's point lies beside the cracks, not north of them: there, and beside any place, the side is given.
  const p = m.position;
  const given = !p || p.x > HERMITS_POINT || pairs.some(([a]) => Math.hypot(a.x - p.x, a.y - p.y) <= BESIDE);
  const position = p && standing(place, follow(p, pairs, SHRINK, BESIDE), given ? null : p.y < WAS.bandY0 ? 'north' : 'south');
  return { world: { objects, tiles }, sketched: { tiles: map.toBase64(), places: [...m.sketched.places] }, position };
}

/** Turns a state from the old Kallsjö into one for the new. A state that is already for the new one is left alone. */
export function carryOver(state: GameState, place: Place): GameState {
  if (state.layout === 'near') return state;
  const s: GameState = { ...state, flags: { ...state.flags }, elsewhere: { ...state.elsewhere }, layout: 'near' };
  if (s.map === 'kallsjo') Object.assign(s, carryMemory(place, s));
  else if (s.elsewhere.kallsjo) s.elsewhere.kallsjo = carryMemory(place, s.elsewhere.kallsjo);
  // Where the wolves turned and fled.
  if (typeof s.flags.wolf_tracks === 'string' && s.flags.wolf_tracks) {
    const pairs = pairsOf(place);
    s.flags.wolf_tracks = s.flags.wolf_tracks.split(';').map((k) => {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const to = carryIce(place, pairs, { x, y });
      return `${to.x},${to.y}`;
    }).join(';');
  }
  return s;
}
