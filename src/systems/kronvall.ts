import { KEEPSAKES, type Domain } from '../../content/data/keepsakes';
import { NPCS, type NpcId } from '../../content/data/npcs';
import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { ChapterFiveRecord, ChapterFourRecord, ChapterTwoRecord, GameState } from '../state/GameState';
import { canReachInto, makeWant } from './reach';
import { FLAG_QUARTERS } from './quarters';

// Three evenings in Kronvall (docs/chapter-5-kronvall.md, steps 2 to 7): which
// day it is, who has come for Signe's sake, what she does about Lilja, what the
// endings need, and what the chapter leaves behind. What is said is in
// content/ink/kronvall/; the hands at the doors are in src/kallsjo/crowd.ts.

type State = Readonly<GameState>;
export type Ending = ChapterFiveRecord['ending'];
export type LiljaChoice = 'reminded' | 'angry' | 'follows' | 'wants' | 'stays';
export type Door = NonNullable<ChapterFiveRecord['door']>;

const FLAG_DAY = 'kron_day';
const FLAG_CAME = 'kron_came';
const FLAG_ENDING = 'kron_ending';
/** She is on her way in to the throne. */
export const FLAG_IN = 'kron_in';
/** By which way. */
export const FLAG_DOOR = 'kron_door';
/** The third evening has come: the ledger houses are dark. */
export const FLAG_EVENING = 'kron_evening';
/** She has said yes to Maren, whether she meant it or not. */
export const FLAG_YES = 'kron_yes';
export const FLAG_CARRIED = 'kron_carried';
export const FLAG_ARMS = 'kron_arms';
export const LAST_EVENING = 3;
/** Who it is that hasn't given yet, settled when she gets here. */
const FLAG_LATE = 'kron_late';
const MOST_COME = 6;

export const cityDay = (s: State): number => Number(s.flags[FLAG_DAY] ?? 0);
export const endingOf = (s: State): Ending | null => (s.flags[FLAG_ENDING] as Ending | undefined) ?? null;
export const liljaChoice = (s: State): LiljaChoice | null => (s.flags.lilja_choice as LiljaChoice | undefined) ?? null;
/** She has asked Signe to come home with her, whoever's wish it is. */
export const liljaComes = (s: State): boolean => !s.npcs.lilja.hollowed && ['reminded', 'angry', 'follows', 'wants'].includes(liljaChoice(s) ?? '');

/** She comes to the city. Games from before there was anybody in it only know how many quarters were dark: they begin at the first evening too. */
export function comeToTheCity(s: GameState): void {
  if (s.map !== 'kronvall' || cityDay(s) > 0) return;
  s.flags[FLAG_DAY] = 1;
  s.flags[FLAG_QUARTERS] = 0;
  s.flags[FLAG_LATE] = latecomer(s);
  s.flags.kron_had_kin = s.domains.includes('kin');
  s.flags.kron_had_thought = s.domains.includes('thought');
}

/** A night goes by, and another quarter with it. Returns the day it is now. */
export function nightInTheCity(s: GameState): number {
  const day = cityDay(s);
  if (day >= LAST_EVENING) return day;
  s.flags[FLAG_DAY] = day + 1;
  s.flags[FLAG_QUARTERS] = day;
  if (day + 1 === 2) s.flags[FLAG_CAME] = whoComes(s).join(',');
  return day + 1;
}

/** On the third day she starts up the last steps, and behind her the ledger houses go out. */
export function eveningFalls(s: GameState): boolean {
  if (cityDay(s) < LAST_EVENING || s.flags[FLAG_EVENING]) return false;
  s.flags[FLAG_EVENING] = true;
  s.flags[FLAG_QUARTERS] = 3;
  return true;
}

// --- Who comes -----------------------------------------------------------------------------------------

const leaned = (s: State, id: NpcId): boolean => !!s.flags[`leaned_${id}`];
/** Gave, and chose to, and is still there. */
const trusts = (s: State, id: NpcId): boolean => A.hearth(s as GameState).includes(id) && !leaned(s, id);
const standing = (s: State, id: NpcId): boolean => !s.npcs[id].hollowed && !s.npcs[id].gone && !s.npcs[id].wants && !s.npcs[id].faithLost && !leaned(s, id);

const twoRecord = (s: State) => s.chapters.find((c): c is ChapterTwoRecord => c.chapter === 2);
const fourRecord = (s: State) => s.chapters.find((c): c is ChapterFourRecord => c.chapter === 4);

/** Those who have walked here for her sake: one or two from each place, and never more than six. */
export function whoComes(s: State): NpcId[] {
  const field = fourRecord(s)?.field;
  const peace = field === 'shared' || field === 'held' || field === 'stopped';
  const places: NpcId[][] = [
    s.flags.said_jon && standing(s, 'ansgar') ? ['ansgar'] : [],
    (['hermit', 'ebbe'] as const).filter((id) => trusts(s, id)),
    [...(trusts(s, 'gudmund') ? ['gudmund' as const] : []), ...(standing(s, 'knut') && (trusts(s, 'knut') || ['spared', 'gave'].includes(twoRecord(s)?.knut ?? '') || A.promiseKept(s as GameState, 'knut_family')) ? ['knut' as const] : [])],
    [...(s.flags.vidar_home && standing(s, 'vidar') ? ['vidar' as const] : []), ...(trusts(s, 'ragna') ? ['ragna' as const] : [])],
    // The two of them come together, or neither does.
    peace && standing(s, 'gunnel') && standing(s, 'birger') ? ['gunnel', 'birger'] : trusts(s, 'tyra') ? ['tyra'] : [],
  ];
  const first = places.flatMap((p) => (p[0] === 'gunnel' ? p : p.slice(0, 1)));
  return [...first, ...places.flatMap((p) => (p[0] === 'gunnel' ? [] : p.slice(1)))].slice(0, MOST_COME);
}

export const came = (s: State): NpcId[] => String(s.flags[FLAG_CAME] ?? '').split(',').filter(Boolean) as NpcId[];

/** Everyone she has emptied, wherever it was. */
export const emptied = (s: State): NpcId[] => NPCS.filter((n) => !n.startsHollow && s.npcs[n.id].hollowed).map((n) => n.id);
/** Everyone she has reached into who is still on their feet. */
export const wanting = (s: State): NpcId[] => NPCS.filter((n) => s.npcs[n.id].wants && !s.npcs[n.id].hollowed).map((n) => n.id);
/** Those who walked north from Runhem, and are here now. */
export const walkedHere = (s: State): NpcId[] => NPCS.filter((n) => n.map === 'runhem' && s.npcs[n.id].gone && !s.npcs[n.id].hollowed).map((n) => n.id);
/** The one who hasn't given yet: whoever lost the field, or somebody of her own. */
export const latecomer = (s: State): 'alma' | 'gunnel' | 'birger' => (s.flags[FLAG_LATE] as 'alma' | undefined) ?? (['gunnel', 'birger'] as const).find((id) => s.npcs[id].gone && !s.npcs[id].hollowed) ?? 'alma';
/** Nobody struck the boy from the list, so he was sent here. */
export const arnIsHere = (s: State): boolean => twoRecord(s)?.arnSafe === false && !s.npcs.arn.hollowed;

// --- What she can do here ------------------------------------------------------------------------------

export const canReach = (s: State, t: Tuning, id: NpcId): boolean => canReachInto(s) && !s.npcs[id].hollowed && !s.npcs[id].wants && A.availablePower(s as GameState) >= t.reachCost;

/** Maren's Weave, on somebody who has been taken from home. */
export function reachHere(s: GameState, t: Tuning, id: NpcId): void {
  if (!canReach(s, t, id) || !A.spendPower(s, t.reachCost)) throw new Error(`She can't reach into "${id}"`);
  makeWant(s, t, id);
}

/** Maren herself: it works, as it always does, and there is nobody there. */
export const canReachMaren = (s: State, t: Tuning): boolean => canReachInto(s) && A.availablePower(s as GameState) >= t.reachCost;
export function reachMaren(s: GameState, t: Tuning): void {
  if (!canReachMaren(s, t) || !A.spendPower(s, t.reachCost)) throw new Error("She can't reach into Maren");
  s.flags.reached_maren = true;
}

const wokenFlag = (id: string) => `woken_${id}`;
/** Somebody who has sat down: on their feet again, until the next night. */
export const isAwake = (s: State, id: string): boolean => s.flags[wokenFlag(id)] === cityDay(s);
export const canWake = (s: State, t: Tuning): boolean => s.domains.includes('kin') && A.availablePower(s as GameState) >= t.wakeCost;
export function wake(s: GameState, t: Tuning, id: string): void {
  if (!canWake(s, t) || !A.spendPower(s, t.wakeCost)) throw new Error(`She can't wake "${id}"`);
  s.flags[wokenFlag(id)] = cityDay(s);
  s.flags.kron_woken = Number(s.flags.kron_woken ?? 0) + 1;
}

/** Maren gives her what she hasn't got. It is a fair offer. */
export function gift(s: GameState, d: Domain): void {
  if (!s.domains.includes(d)) s.domains.push(d);
  s.flags[`kron_gift_${d}`] = true;
}

// --- What the endings need -----------------------------------------------------------------------------

/** Many: five people, or more than have given and stayed themselves. */
export function emptiedMany(s: State, t: Tuning): boolean {
  const n = emptied(s).length;
  return n >= t.manyEmptied || n > NPCS.filter((p) => s.npcs[p.id].offered && !s.npcs[p.id].hollowed).length;
}
/** The places where somebody trusts her: gave, wasn't leaned on, and hasn't been reached into. */
export const placesThatTrust = (s: State): string[] => [...new Set(NPCS.filter((n) => trusts(s, n.id)).map((n) => n.map ?? 'kallsjo'))];
export const listens = (s: State, t: Tuning): boolean => Number(s.flags.kron_good ?? 0) >= t.answersNeeded;
export const canGiveBack = (s: State, t: Tuning): boolean => listens(s, t) && A.hasKeepsake(s as GameState, 'coat') && !emptiedMany(s, t);
export const canShare = (s: State, t: Tuning): boolean => listens(s, t) && !emptiedMany(s, t) && placesThatTrust(s).length >= t.sharePlaces;

/** The chapter ended with her in the chair. */
export const tookHerPlace = (s: State): boolean => s.chapters.some((c) => c.chapter === 5 && c.ending === 'taken');

export function endWith(s: GameState, e: Ending): void {
  s.flags[FLAG_ENDING] = e;
  delete s.flags[FLAG_IN];
}

/** What becomes of the dam in Järnfors, when nobody in Kronvall holds it up any more. */
export function damAfter(s: State, e: Ending): 'gone' | 'holds' | 'breaks' {
  const dam = twoRecord(s)?.dam;
  if (dam === 'broken') return 'gone';
  // Knit, or relieved, it needs nobody; and a mason who is himself can learn to hold the rest.
  if (dam === 'knit' || dam === 'relief' || e === 'taken' || e === 'shared' || e === 'given') return 'holds';
  return s.npcs.gudmund.hollowed ? 'breaks' : 'holds';
}

export function summariseChapterFive(s: State): ChapterFiveRecord {
  const state = s as GameState;
  const tove = s.flags.tove_told;
  return {
    chapter: 5,
    ending: endingOf(s)!,
    answered: !s.flags.kron_unanswered,
    good: Number(s.flags.kron_good ?? 0),
    jon: !!s.flags.told_maren_jon,
    lilja: s.npcs.lilja.hollowed ? 'hollow' : (liljaChoice(s) ?? 'left'),
    tove: tove === 'laugh' || tove === 'story' ? tove : null,
    came: came(s),
    door: (s.flags[FLAG_DOOR] as Door | undefined) ?? null,
    arms: Number(s.flags[FLAG_ARMS] ?? 0),
    woken: Number(s.flags.kron_woken ?? 0),
    gave: NPCS.filter((n) => s.npcs[n.id].offered).map((n) => n.id),
    hollowed: emptied(s),
    wants: wanting(s),
    dam: damAfter(s, endingOf(s)!),
    burned: KEEPSAKES.filter((k) => s.keepsakes[k.id].formed && !A.hasKeepsake(state, k.id)).map((k) => k.id),
  };
}

/** The story is decided. Giving back is the one ending that changes what she carries: everything goes, and her magic with it. */
export function endChapterFive(s: GameState): ChapterFiveRecord {
  const record = summariseChapterFive(s);
  s.chapters.push(record);
  s.chapter = 6;
  if (record.ending === 'given') {
    for (const n of NPCS) {
      const p = s.npcs[n.id];
      // Maren burned him: there is nothing of Jon to give back.
      if (n.id !== 'jon') p.hollowed = false;
      p.offered = false;
    }
    s.domains = [];
    s.power = s.reserve = 0;
    s.weaves = [];
    s.heldWeaves = [];
  }
  if (record.ending !== 'taken' && liljaComes(s)) s.npcs.lilja.gone = false;
  if (record.ending === 'given' && record.lilja === 'hollow') s.npcs.lilja.gone = false;
  return record;
}
