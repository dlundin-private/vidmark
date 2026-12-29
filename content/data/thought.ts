import type { NpcId } from './npcs';
import type { TuningKey } from './tuning';

// Thought: the mind (docs/chapter-3-runhem.md, step 5). Signe gains it from
// Ylva, by asking, for a promise, or by taking everything. Craft works on made
// things and Kin on the living; Thought works on what somebody remembers,
// sees and wants. What each ability does is from the chapter's draft.

export type ThoughtAction = 'send' | 'frighten' | 'read' | 'remind';

export interface ThoughtDef {
  id: ThoughtAction;
  name: string;
  description: string;
  costTuning: TuningKey;
}

export const THOUGHT_ACTIONS: readonly ThoughtDef[] = [
  { id: 'send', name: 'Send', description: "A sound or a sight in someone's mind: they go to see. In a fight, an enemy goes for where you aren't, once.", costTuning: 'thoughtSendCost' },
  { id: 'frighten', name: 'Frighten', description: 'Someone leaves, and keeps away until you have rested. In a fight, those close to you back off for a while.', costTuning: 'thoughtFrightenCost' },
  { id: 'read', name: 'Read', description: 'What someone is keeping quiet about, so that you can ask. In a fight, where each of them will go next.', costTuning: 'thoughtReadCost' },
  { id: 'remind', name: 'Remind', description: 'Give back, for a moment, what somebody has lost or given away. Never works on a Hollow.', costTuning: 'thoughtRemindCost' },
];

export function thoughtDef(id: ThoughtAction): ThoughtDef {
  return THOUGHT_ACTIONS.find((a) => a.id === id)!;
}

/** Those who have lost something without giving it to Signe: Remind has something to give back. */
export const FADED: readonly NpcId[] = ['nils', 'sten', 'vidar'];
