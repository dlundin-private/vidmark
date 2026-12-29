import type { Tile } from '../state/tile';
import type { DamOutcome } from '../systems/dam';
import type { Place } from './place';

/** What lies under water in Järnfors, once the dam is decided: the cut and the lower quarter, or most of the city. */
export function floodSquares(place: Place, outcome: DamOutcome | null): Tile[] {
  if (outcome === 'relief') return [...place.region('floodCut'), ...place.region('floodLower')];
  if (outcome === 'broken') return [...place.region('floodBreach'), ...place.region('floodCity')];
  return [];
}
