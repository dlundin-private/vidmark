import { NPCS, type NpcId } from '../../content/data/npcs';
import { FADED, thoughtDef, type ThoughtAction } from '../../content/data/thought';
import type { Tuning } from '../../content/data/tuning';
import type { WalkerId } from '../../content/data/walkers';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { turned, walkedTo, walkerDef } from './night';

// Thought (docs/chapter-3-runhem.md, step 5): what it can be used on, what it
// costs, and leaning on people, which always works. The game never says what
// that is. It only keeps count of whom, for a later chapter.

/** What a Thought ability is aimed at. A creature is anyone in a fight; a warden is one who was somebody before. */
export type ThoughtTarget = { kind: 'self' } | { kind: 'person'; id: NpcId } | { kind: 'creature' } | { kind: 'warden' } | { kind: 'walker'; id: WalkerId };
export type ThoughtPlan = { ok: true; action: ThoughtAction; target: ThoughtTarget; cost: number } | { ok: false; reason: string };

/** `frightened_nils`: they keep away from where she did it until she has rested. */
export const frightenedFlag = (id: NpcId) => `${A.FRIGHTENED}${id}`;
/** `read_nils`: she knows what they are keeping quiet about; `asked_about_nils`: and has asked. */
export const readFlag = (id: NpcId) => `read_${id}`;
const askedFlag = (id: NpcId) => `asked_about_${id}`;
const leanedFlag = (id: NpcId | WalkerId) => `leaned_${id}`;

export const hasThought = (s: Readonly<GameState>): boolean => s.domains.includes('thought');

const lost = (s: Readonly<GameState>, id: NpcId): boolean => s.npcs[id].offered || (FADED.includes(id) && !(id === 'sten' && s.flags.sten_told === 'true'));

/** The knot a conversation begins at: with something read and not asked, she can ask it first. */
export const talkKnot = (s: Readonly<GameState>, id: NpcId): string =>
  s.npcs[id].wants && !s.npcs[id].hollowed ? `wants_you:${id}:${NPCS.find((n) => n.id === id)!.name}` :
  s.flags[readFlag(id)] && !s.flags[askedFlag(id)] && !s.npcs[id].hollowed ? `about_${id}` : id;

/** Checks a Thought ability against its target. Changes nothing. */
export function planThought(s: Readonly<GameState>, t: Tuning, action: ThoughtAction, target: ThoughtTarget): ThoughtPlan {
  const fail = (reason: string): ThoughtPlan => ({ ok: false, reason });
  if (!hasThought(s)) return fail('You have no Thought in you.');
  if (target.kind === 'self') return fail(`${thoughtDef(action).name} works on others, not on yourself.`);
  if (target.kind === 'person') {
    const n = s.npcs[target.id];
    if (n.gone) return fail('They are not here.');
    if (n.hollowed) return fail('There is nobody in there to reach.');
    if (n.wants) return fail('They want what you want already.');
    if (action === 'frighten' && s.flags[frightenedFlag(target.id)]) return fail('They are frightened enough.');
    if (action === 'read' && s.flags[readFlag(target.id)]) return fail('You know already. You could ask.');
    if (action === 'remind' && !lost(s, target.id)) return fail('Nothing you can reach is missing in them.');
  }
  if (target.kind === 'creature' && action === 'remind') return fail('There is nothing in there to give back.');
  if (target.kind === 'walker') {
    if (action === 'frighten') return fail('It finds nothing to hold on to. They are not afraid of anything tonight.');
    const { npc } = walkerDef(target.id);
    if (action === 'remind' && !(npc && lost(s, npc))) return fail('Nothing is missing in them. They have it all with them, and are on their way to give it.');
  }
  return { ok: true, action, target, cost: t[thoughtDef(action).costTuning] };
}

/** Uses a checked ability: spends Power, and changes what the game remembers of it. */
export function castThought(s: GameState, plan: Extract<ThoughtPlan, { ok: true }>): void {
  if (!A.spendPower(s, plan.cost)) return;
  const { action, target } = plan;
  if (target.kind === 'person') {
    if (action === 'frighten') s.flags[frightenedFlag(target.id)] = true;
    if (action === 'read') s.flags[readFlag(target.id)] = true;
  }
  if (target.kind === 'walker' && action === 'remind') turned(s, target.id);
}

/** She could ask them for something, and lean on it a little. */
export const canLean = (s: Readonly<GameState>, t: Tuning, id: NpcId): boolean =>
  hasThought(s) && A.availablePower(s as GameState) >= t.leanCost && !s.npcs[id].offered && !s.npcs[id].hollowed && !s.npcs[id].wants && offeringOf(id) !== undefined;

export const offeringOf = (id: NpcId): string | undefined => NPCS.find((n) => n.id === id)!.offering;

/** It always works, and counts in full. */
export function lean(s: GameState, t: Tuning, id: NpcId): void {
  if (!canLean(s, t, id)) throw new Error(`She can't lean on "${id}"`);
  A.spendPower(s, t.leanCost);
  s.flags[leanedFlag(id)] = true;
  A.recordOffering(s, id, t);
}

export const canLeanHome = (s: Readonly<GameState>, t: Tuning): boolean => hasThought(s) && A.availablePower(s as GameState) >= t.leanCost;

/** The same, to someone on their way north: they go home. */
export function leanHome(s: GameState, t: Tuning, id: WalkerId): void {
  if (!canLeanHome(s, t) || walkedTo(s, id) === null) throw new Error(`She can't lean on "${id}"`);
  A.spendPower(s, t.leanCost);
  s.flags[leanedFlag(id)] = true;
  turned(s, id);
}

/** Ylva trusts her: she has listened, somebody is home because of her, and nobody here is empty because of her. */
export function ylvaGives(s: Readonly<GameState>): 'ask' | 'bargain' | null {
  const here = NPCS.filter((n) => n.map === 'runhem').map((n) => n.id);
  if (s.npcs.ylva.offered || here.some((id) => s.npcs[id].hollowed)) return null;
  const listened = !!(s.flags.heard_saint || s.flags.heard_tove);
  const calledHome = Object.entries(s.flags).some(([k, v]) => k.startsWith('walk_') && v === 'home');
  if (listened && calledHome) return 'ask';
  return s.promises.some((p) => p.kept === true) ? 'bargain' : null;
}
