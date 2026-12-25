import type { Tuning } from '../../content/data/tuning';
import { REST_KEY, SAVE_KEY, SaveError, deserialize, serialize, type SaveStorage } from '../state/save';
import { GameStore } from '../state/store';
import { carryOver } from './carry';
import type { Places } from './place';

// Saves for the new look. They have the same format as the old game's, but
// are kept in a place of their own: the first version is still played, at
// classic.html, and would not understand positions on the new maps. The old game's saves are read here, never written.

export const NEAR_SAVE_KEY = 'vidmark.near.save';
export const NEAR_REST_KEY = 'vidmark.near.rest';

export function nearStore(storage: SaveStorage | null, tuning: () => Tuning, places: Places): GameStore {
  return new GameStore(storage, tuning, { saveKey: NEAR_SAVE_KEY, restKey: NEAR_REST_KEY, adapt: (s) => carryOver(s, places) });
}

export function hasOldSave(storage: SaveStorage | null): boolean {
  return storage?.getItem(SAVE_KEY) != null;
}

/** Carries on from the old game's save, and from its last rest. Returns an error message, or null. */
export function continueOldSave(storage: SaveStorage, store: GameStore, places: Places): string | null {
  const text = storage.getItem(SAVE_KEY);
  if (text === null) return 'There is no save from the old game.';
  const error = store.loadFrom(text);
  if (error) return error;
  store.save();
  storage.removeItem(NEAR_REST_KEY);
  const rest = storage.getItem(REST_KEY);
  if (rest !== null) {
    try {
      storage.setItem(NEAR_REST_KEY, serialize(carryOver(deserialize(rest), places)));
    } catch (e) {
      if (!(e instanceof SaveError)) throw e; // a damaged rest point: death starts over, as with none
    }
  }
  return null;
}
