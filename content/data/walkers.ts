import type { Villager } from '../../src/look/cast';
import type { NpcId } from './npcs';

// Who walks north from Runhem, which night, and by which road
// (docs/chapter-3-runhem.md, step 4). The third night belongs to step 7.

export type WalkerId = 'nils' | 'neighbour1' | 'neighbour2' | 'gorge1' | 'gorge2' | 'ragna' | 'sten' | 'eskil' | 'gorge3' | 'gorge4';

export interface WalkerDef {
  id: WalkerId;
  /** Someone she can know; the others have no name here. */
  npc?: NpcId;
  /** What the button calls them. */
  called: string;
  look: Villager;
  night: 1 | 2;
  road: 'moor-road' | 'old-road';
  /** How far along the road they are when she wakes, 0..1 from the gate. */
  from: number;
  /** The hall-bell alone is enough for them. */
  bell?: true;
  /** From Järnfors: only here if the dam broke. */
  gorge?: true;
}

export const WALKERS: readonly WalkerDef[] = [
  { id: 'nils', npc: 'nils', called: 'Nils', look: 'nils', night: 1, road: 'moor-road', from: 0.35 },
  { id: 'neighbour1', called: 'the neighbour', look: 'neighbour-a', night: 1, road: 'moor-road', from: 0.12, bell: true },
  { id: 'neighbour2', called: 'the neighbour', look: 'neighbour-b', night: 1, road: 'old-road', from: 0.25, bell: true },
  { id: 'gorge1', called: 'the woman from Järnfors', look: 'gorge-a', night: 1, road: 'old-road', from: 0.45, gorge: true },
  { id: 'gorge2', called: 'the man from Järnfors', look: 'gorge-b', night: 1, road: 'moor-road', from: 0.55, gorge: true },
  { id: 'ragna', npc: 'ragna', called: 'Ragna', look: 'ragna', night: 2, road: 'moor-road', from: 0.42 },
  { id: 'eskil', npc: 'eskil', called: 'Eskil', look: 'eskil', night: 2, road: 'moor-road', from: 0.14 },
  { id: 'sten', npc: 'sten', called: 'Sten', look: 'sten', night: 2, road: 'old-road', from: 0.36 },
  { id: 'gorge3', called: 'the man from Järnfors', look: 'gorge-b', night: 2, road: 'old-road', from: 0.1, gorge: true },
  { id: 'gorge4', called: 'the woman from Järnfors', look: 'gorge-a', night: 2, road: 'moor-road', from: 0.6, gorge: true },
];
