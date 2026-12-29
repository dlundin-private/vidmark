import { CRAFTABLES } from '../../content/data/craft';
import type { KinAction } from '../../content/data/kin';
import type { NpcId } from '../../content/data/npcs';
import type { ThoughtAction } from '../../content/data/thought';
import type { Tuning } from '../../content/data/tuning';
import { ICE, OPEN, type Point } from '../look/scene';
import type { GameState } from '../state/GameState';
import { planCast, planPole, spellCost, type CastPlan, type Spell } from '../systems/craft';
import { planKin, type KinPlan, type KinTarget } from '../systems/kin';
import { planThought, type ThoughtPlan } from '../systems/thought';
import { cannotReach } from '../systems/reach';
import type { MapObject } from '../systems/tiledMap';
import type { WorldModel } from '../systems/world';
import type { Foe } from './foes';
import type { Place } from './place';
import type { Walker } from './walkers';

// Aiming Craft by hand, as in One Night: tap a spell, tap where. What a spell
// is allowed to do, costs and changes is the same as ever (src/systems/craft.ts);
// here a tap anywhere on the ground becomes a thing, or a round patch of ice,
// within her reach. Changes nothing, so the page can show it before it is done.

export interface Caster {
  place: Place;
  world: WorldModel;
  state: Readonly<GameState>;
  t: Tuning;
  signe: Point;
  people: readonly (Point & { id: NpcId })[];
  /** Those after her now are the wardens, or neighbours with scythes: they were somebody before. */
  wardens?: boolean;
}

/** Kin, waiting for someone to use it on. */
export interface KinSpell {
  kin: KinAction;
}
/** Thought, waiting for someone to use it on. */
export interface ThoughtSpell {
  thought: ThoughtAction;
}
/** Anything she can have at her fingertips. */
export type Magic = Spell | KinSpell | ThoughtSpell;

type Done = Extract<CastPlan, { ok: true }>;

/** Where a spell would land, and what it would do there. */
export interface Aimed extends Point {
  /** How wide it is there, in squares. */
  r: number;
  /** The way a Push goes, in radians. */
  way?: number;
  plan: { ok: true; plan: Done; closes?: Point[] } | { ok: false; reason: string };
}

export const reachOf = (spell: Magic, t: Tuning): number => ('action' in spell && spell.modifier === 'range' ? t.reachExtended : t.reach);

/** From a point to the nearest part of a thing. */
export function toThing(o: MapObject, x: number, y: number): number {
  const f = o.footprint;
  return Math.hypot(x - Math.max(f.x, Math.min(f.x + f.w, x)), y - Math.max(f.y, Math.min(f.y + f.h, y)));
}

const middle = (o: MapObject): Point => ({ x: o.footprint.x + o.footprint.w / 2, y: o.footprint.y + o.footprint.h / 2 });

/** The made thing nearest a point, of those that will do. */
function thingAt(c: Caster, x: number, y: number, within: number, will: (o: MapObject) => boolean): MapObject | null {
  let best: MapObject | null = null;
  let near = within;
  for (const o of c.place.things) {
    if (!(o.type in CRAFTABLES) || !will(o)) continue;
    const d = toThing(o, x, y);
    if (d < near) [best, near] = [o, d];
  }
  return best;
}

/** Where Kin would land: something living, her or another. */
export interface KinAimed extends Point {
  r: number;
  plan: { ok: true; kin: Extract<KinPlan, { ok: true }>; foe?: Foe; walker?: Walker } | { ok: false; reason: string };
}

/** Where Thought would reach somebody. */
export interface ThoughtAimed extends Point {
  r: number;
  plan: { ok: true; thought: Extract<ThoughtPlan, { ok: true }>; foe?: Foe; walker?: Walker } | { ok: false; reason: string };
}

type Who = Point & { target: KinTarget; foe?: Foe; walker?: Walker };

/** Whoever is nearest where she points, herself included, or null if nobody is there. */
function whoAt(c: Caster, foes: readonly Foe[], walkers: readonly Walker[], tx: number, ty: number): Who | null {
  const { signe } = c;
  const all: Who[] = [
    { x: signe.x, y: signe.y, target: { kind: 'self' } },
    ...c.people.map((p): Who => ({ x: p.x, y: p.y, target: { kind: 'person', id: p.id } })),
    ...foes.filter((f) => !f.down && f.state !== 'drown').map((f): Who => ({ x: f.x, y: f.y, target: { kind: 'creature', id: f.id }, foe: f })),
    ...walkers.filter((w) => !w.down).map((w, i): Who => ({ x: w.x, y: w.y, target: { kind: 'creature', id: i }, walker: w })),
  ];
  // People stand up from their feet: a tap on a head is a tap on them.
  const far = (w: Point) => Math.min(Math.hypot(w.x - tx, w.y - ty), Math.hypot(w.x - tx, w.y - 1 - ty));
  const who = all.reduce((a, b) => (far(b) < far(a) ? b : a));
  return far(who) > 1.1 ? null : who;
}

/** Thought works on whoever has something in mind. */
export function aimThought(c: Caster, action: ThoughtAction, foes: readonly Foe[], tx: number, ty: number, walkers: readonly Walker[] = []): ThoughtAimed {
  const who = whoAt(c, foes, walkers, tx, ty);
  if (!who) return { x: tx, y: ty, r: 0.6, plan: no('Thought needs somebody to reach. Tap someone close.') };
  const at = { x: who.x, y: who.y, r: 0.6 };
  if (Math.hypot(who.x - c.signe.x, who.y - c.signe.y) > c.t.reach) return { ...at, plan: no('Too far. You can only just hear them from here.') };
  const { target, foe, walker } = who;
  const plan = planThought(c.state, c.t, action, walker ? { kind: 'walker', id: walker.id } : foe && c.wardens ? { kind: 'warden' } : target);
  return { ...at, plan: plan.ok ? { ok: true, thought: plan, ...(foe ? { foe } : {}), ...(walker ? { walker } : {}) } : plan };
}

/** Kin works on the living: whoever is nearest where she points, if they are near enough to touch. */
export function aimKin(c: Caster, action: KinAction, foes: readonly Foe[], tx: number, ty: number, walkers: readonly Walker[] = []): KinAimed {
  const { signe, t } = c;
  const who = whoAt(c, foes, walkers, tx, ty);
  if (!who) return { x: tx, y: ty, r: 0.6, plan: no('Kin works on the living. Tap yourself, or someone close.') };
  const at = { x: who.x, y: who.y, r: 0.6 };
  if (Math.hypot(who.x - signe.x, who.y - signe.y) > t.reach) return { ...at, plan: no('Too far. Kin needs you close.') };
  if (who.walker && (action === 'heal' || action === 'bolster')) return { ...at, plan: no('There is nothing wrong with their body. It is only going the wrong way.') };
  const plan = planKin(c.state, t, action, who.target);
  return { ...at, plan: plan.ok ? { ok: true, kin: plan, ...(who.foe ? { foe: who.foe } : {}), ...(who.walker ? { walker: who.walker } : {}) } : plan };
}

/** All three in one: it goes into whoever is nearest where she points. */
export interface WantAimed extends Point {
  r: number;
  plan: { ok: true; id: NpcId } | { ok: false; reason: string };
}

export function aimWant(c: Caster, tx: number, ty: number): WantAimed {
  const who = whoAt(c, [], [], tx, ty);
  if (!who || who.target.kind !== 'person') return { x: tx, y: ty, r: 0.6, plan: no('This goes into a person. Tap someone close.') };
  const at = { x: who.x, y: who.y, r: 0.6 };
  if (Math.hypot(who.x - c.signe.x, who.y - c.signe.y) > c.t.reach) return { ...at, plan: no('Too far. You have to be close.') };
  const id = who.target.id as NpcId;
  const why = cannotReach(c.state, id);
  return { ...at, plan: why ? no(why) : { ok: true, id } };
}

export function aim(c: Caster, spell: Spell, tx: number, ty: number): Aimed {
  const { signe, t } = c;
  const reach = reachOf(spell, t);
  const d = Math.hypot(tx - signe.x, ty - signe.y);
  const k = d > reach ? reach / d : 1;
  // As far that way as she reaches.
  const at = { x: signe.x + (tx - signe.x) * k, y: signe.y + (ty - signe.y) * k };
  if (spell.says) return aimPole(c, spell, at);
  if (spell.action === 'push') return aimPush(c, spell, tx, ty, at);
  if (spell.action === 'mend') return aimMend(c, spell, at, reach);
  // A plain Strengthen or Weaken goes into what was tapped: a thing, or else the ice.
  const plain = spell.target === 'object' && spell.modifier === null;
  const thing = spell.target === 'object' ? thingAt(c, at.x, at.y, plain ? 0.3 : 1.2, (o) => !o.broken) : null;
  if (thing) return { ...middle(thing), r: thing.footprint.w / 2 + 0.25, plan: ruled(c, spell, thing) };
  if (!plain && spell.target === 'object') return { ...at, r: 0.6, plan: no('There is nothing made there to work on.') };
  return aimGround(c, plain ? { ...spell, target: 'surface' } : spell, at);
}

const no = (reason: string) => ({ ok: false, reason }) as const;

/** What the rules say about working on a thing. How far away it is has been seen to already. */
function ruled(c: Caster, spell: Spell, thing: MapObject): Aimed['plan'] {
  const far = { ...c.t, craftRange: 999, craftRangeExtended: 999 };
  const plan = planCast(c.world, c.state as GameState, far, spell, { kind: 'object', id: thing.id }, { x: Math.floor(c.signe.x), y: Math.floor(c.signe.y) });
  return plan.ok ? { ok: true, plan } : no(plan.reason);
}

/** A pole that calls goes into a road-pole, and nothing else. */
function aimPole(c: Caster, spell: Spell, at: Point): Aimed {
  const far = (o: MapObject) => Math.min(toThing(o, at.x, at.y), toThing(o, at.x, at.y + 1.4)); // they are tall: a tap on the rag will do
  const pole = c.place.things.filter((o) => o.type === 'road-pole' && far(o) < 1.1).sort((a, b) => far(a) - far(b))[0];
  if (!pole) return { ...at, r: 0.6, plan: no('This is for a road-pole. Tap one close by.') };
  const plan = planPole(c.state, c.t, spell, pole, c.place.map.numbers.gateY ?? Infinity);
  return { ...middle(pole), r: 0.6, plan: plan.ok ? { ok: true, plan } : no(plan.reason) };
}

function aimMend(c: Caster, spell: Spell, at: Point, reach: number): Aimed {
  const thing = thingAt(c, at.x, at.y, 1.2, (o) => o.broken) ?? thingAt(c, at.x, at.y, 0.3, () => true);
  if (thing) return { ...middle(thing), r: thing.footprint.w / 2 + 0.25, plan: toThing(thing, c.signe.x, c.signe.y) > reach ? no('Too far away.') : ruled(c, spell, thing) };
  // Ice that was broken is a broken thing too: it closes over (as in One Night).
  const r = c.t.patch + (spell.modifier === 'size' ? c.t.patchSize : 0);
  const closes = c.place.squares(at.x, at.y, r).filter((s) => c.world.isBrokenIce(s.x, s.y) && !c.place.flooded(s.x, s.y));
  if (closes.length === 0) return { ...at, r, plan: no(c.place.isWater(at.x, at.y) ? 'This water was never ice you could mend.' : 'Nothing there is broken.') };
  return { ...at, r, plan: { ok: true, closes, plan: { ok: true, spell, cost: spellCost(c.state as GameState, c.t, spell) } } };
}

function aimGround(c: Caster, spell: Spell, at: Point): Aimed {
  const { t, world, place } = c;
  const r = (spell.target === 'area' ? t.patchArea : t.patch) + (spell.modifier === 'size' ? t.patchSize : 0);
  const fail = (reason: string): Aimed => ({ ...at, r, plan: no(reason) });
  const all = place.squares(at.x, at.y, r).filter((s) => world.isWorkable(s.x, s.y));
  if (all.length === 0) return fail(place.isWater(at.x, at.y) ? 'There is no ice there to work on. Broken ice can be mended.' : 'Only things, ice and planks can be worked on.');
  let tiles = all;
  if (spell.action === 'weaken') {
    const under = spell.modifier === 'trigger' ? undefined : c.people.find((p) => Math.hypot(p.x - at.x, p.y - at.y) < r + 0.5);
    if (under) return fail('Someone is standing on that ice.');
    tiles = all.filter((s) => {
      if (world.tileEffect(s.x, s.y)?.kind === 'strengthened') return false; // strengthened ice holds
      if (world.objectAt(s.x, s.y)) return false; // and so does ice under markers and reeds
      return Math.hypot(s.x + 0.5 - c.signe.x, s.y + 0.5 - c.signe.y) > 1.25; // never under her own feet
    });
    if (tiles.length === 0) return fail(all.length === 1 || Math.hypot(at.x - c.signe.x, at.y - c.signe.y) < 1.2 ? 'Not the ice under your own feet.' : 'That ice will not take it.');
  } else if (all.every((s) => world.tileEffect(s.x, s.y)?.kind === 'strengthened')) return fail('That ice holds already.');
  return { ...at, r, plan: { ok: true, plan: { ok: true, spell, cost: spellCost(c.state as GameState, t, spell), tiles } } };
}

/** Straight away from her: the thing tapped, or the first one that way. */
function aimPush(c: Caster, spell: Spell, tx: number, ty: number, at: Point): Aimed {
  const { signe, t, place } = c;
  const reach = reachOf(spell, t);
  const moves = (o: MapObject) => !!CRAFTABLES[o.type]?.pushable && !(o.broken && o.type === 'crate') && toThing(o, signe.x, signe.y) <= reach;
  const way = Math.atan2(ty - signe.y, tx - signe.x);
  let thing = thingAt(c, tx, ty, 0.9, moves);
  if (!thing) {
    let near = Infinity;
    for (const o of place.things) {
      if (!moves(o)) continue;
      const m = middle(o);
      const along = (m.x - signe.x) * Math.cos(way) + (m.y - signe.y) * Math.sin(way);
      const off = Math.abs((m.x - signe.x) * Math.sin(way) - (m.y - signe.y) * Math.cos(way));
      if (along > 0.2 && off < 0.7 + along * 0.1 && along < near) [thing, near] = [o, along];
    }
  }
  if (!thing) {
    const fixed = thingAt(c, tx, ty, 0.3, () => true);
    return { ...at, r: 0.6, way, plan: no(fixed ? 'It will not move.' : 'Nothing that way can be pushed. Crates, sleds and markers can.') };
  }
  const m = middle(thing);
  const aimed = { ...m, r: thing.footprint.w / 2 + 0.2, way: Math.atan2(m.y - signe.y, m.x - signe.x) };
  const to = slide(c, thing, aimed.way);
  if (!to) return { ...aimed, plan: no('Something is in the way.') };
  return { ...aimed, plan: { ok: true, plan: { ok: true, spell, cost: spellCost(c.state as GameState, t, spell), object: c.world.object(thing.id)!, pushTo: to } } };
}

/** Where a thing comes to rest: it goes on until something stops it, further on ice than on land. */
function slide(c: Caster, o: MapObject, way: number): Point | null {
  const { place, world, t } = c;
  const f = o.footprint;
  let left = 1;
  let last: Point | null = null;
  for (let s = 0.25; left > 0 && s < 40; s += 0.25) {
    const x = Math.round(f.x + Math.cos(way) * s);
    const y = Math.round(f.y + Math.sin(way) * s);
    for (let ty = y; ty < y + f.h; ty++) for (let tx = x; tx < x + f.w; tx++) {
      const other = world.objectAt(tx, ty);
      if (!world.inMap(tx, ty) || (world.isBlocked(tx, ty) && other?.id !== o.id)) return last;
    }
    if (x !== f.x || y !== f.y) last = { x, y };
    const onIce = place.ground[y * place.w + x] === ICE && place.ice[y * place.w + x] !== OPEN;
    left -= 0.25 / (onIce ? t.slideOnIce : t.slideOnLand);
  }
  return last;
}

