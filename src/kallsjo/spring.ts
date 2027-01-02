import type { NpcId } from '../../content/data/npcs';
import { NPCS } from '../../content/data/npcs';
import * as A from '../state/actions';
import type { ChapterFiveRecord, GameState } from '../state/GameState';
import { liljaComes } from '../systems/kronvall';
import type { Folk } from './plain';
import type { Wanted } from './town';

// Kallsjö in spring, after the story (docs/chapter-5-kronvall.md, step 8): who
// is there, and where. What they say is in content/ink/kronvall/spring.ink.

export const SPRING = 'spring';
/** She has sat down at the end of the jetty. */
export const FLAG_OVER = 'story_over';
/** ...and the credits have been. */
export const FLAG_ENDED = 'story_ended';

/** What she did to the village in the winter is there in the spring: what was mended is whole. Where things stood on the ice doesn't matter any more. */
export function comeToSpring(s: GameState): void {
  const winter = s.elsewhere.kallsjo;
  if (s.map !== SPRING || !winter) return;
  for (const [id, { broken }] of Object.entries(winter.world.objects)) if (broken !== undefined) s.world.objects[id] ??= { broken };
  if (!s.sketched.tiles) s.sketched = structuredClone(winter.sketched);
}

const AT: Partial<Record<NpcId, readonly [number, number]>> = {
  torvald: [26.9, 71.9], ebbe: [16.5, 74.6], gerda: [43.4, 73.6], hermit: [46.5, 74.4], hollow: [23.5, 73.7], olle: [35.5, 76.5],
};

export function inSpring(s: Readonly<GameState>): Wanted[] {
  const ending = s.chapters.find((c): c is ChapterFiveRecord => c.chapter === 5)?.ending;
  const out: Wanted[] = [];
  for (const id of Object.keys(AT) as NpcId[]) {
    const { hollowed } = s.npcs[id];
    // The Reeve went north with the sled: he is here if there is nothing left of him, or if he has been sent to ask.
    if (id === 'olle' && !hollowed && ending !== 'shared' && !(ending === 'given' && wasEmptied(s, id))) continue;
    out.push({ id, name: NPCS.find((n) => n.id === id)!.name, look: id as Folk['look'], knot: `spring_${id}`, at: AT[id]!, hollow: hollowed, sits: hollowed || id === 'hollow' });
  }
  const swims = A.hasKeepsake(s as GameState, 'swim');
  const lilja = { id: 'lilja', name: swims ? 'Lilja' : 'the girl', look: 'lilja' as const, knot: 'spring_lilja' };
  if (s.npcs.lilja.hollowed) out.push({ ...lilja, at: [30.6, 82.2], hollow: true, sits: true });
  else if (wasEmptied(s, 'lilja')) out.push({ ...lilja, at: [33.5, 70.4], sits: true });
  else if (liljaComes(s)) out.push(s.flags.lilja_choice === 'wants' ? { ...lilja, at: [33.5, 70.4] } : { ...lilja, at: [31.1, 65], swims: true });
  return out;
}

const wasEmptied = (s: Readonly<GameState>, id: NpcId): boolean => s.chapters.some((c) => c.chapter === 5 && c.hollowed.includes(id));
