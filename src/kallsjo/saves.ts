import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { REST_KEY, SAVE_KEY, SaveError, deserialize, serialize, type SaveStorage } from '../state/save';
import { GameStore } from '../state/store';
import { carryOver } from './carry';
import type { Place } from './place';

// Saves for the new Kallsjö. They have the same format as the old game's, but
// are kept in a place of their own: the first version is still played, at
// classic.html, and would not understand positions on the new map. The old game's saves are read here, never written.

export const NEAR_SAVE_KEY = 'vidmark.near.save';
export const NEAR_REST_KEY = 'vidmark.near.rest';

/** Every state the new Kallsjö plays has its positions on the new map, and has Signe in Kallsjö: Järnfors comes in step 6. */
function adapt(state: GameState, place: Place): GameState {
  const s = carryOver(state, place);
  if (s.map !== 'kallsjo') A.travel(s, 'kallsjo');
  return s;
}

export function nearStore(storage: SaveStorage | null, tuning: () => Tuning, place: Place): GameStore {
  return new GameStore(storage, tuning, { saveKey: NEAR_SAVE_KEY, restKey: NEAR_REST_KEY, adapt: (s) => adapt(s, place) });
}

export function hasOldSave(storage: SaveStorage | null): boolean {
  return storage?.getItem(SAVE_KEY) != null;
}

/** Whether a game has gone past what the new look has: chapter 1, in Kallsjö. */
export function pastKallsjo(state: Readonly<GameState>): boolean {
  return state.chapter > 1 || state.map !== 'kallsjo';
}

/** Whether the first version's game has: then it is there it goes on. */
export function oldSaveIsPastKallsjo(storage: SaveStorage | null): boolean {
  const text = storage?.getItem(SAVE_KEY);
  if (text == null) return false;
  try {
    return pastKallsjo(deserialize(text));
  } catch (e) {
    if (!(e instanceof SaveError)) throw e;
    return false;
  }
}

/** Carries on from the old game's save, and from its last rest. Returns an error message, or null. */
export function continueOldSave(storage: SaveStorage, store: GameStore, place: Place): string | null {
  const text = storage.getItem(SAVE_KEY);
  if (text === null) return 'There is no save from the old game.';
  const error = store.loadFrom(text);
  if (error) return error;
  store.save();
  storage.removeItem(NEAR_REST_KEY);
  const rest = storage.getItem(REST_KEY);
  if (rest !== null) {
    try {
      storage.setItem(NEAR_REST_KEY, serialize(adapt(deserialize(rest), place)));
    } catch (e) {
      if (!(e instanceof SaveError)) throw e; // a damaged rest point: death starts over, as with none
    }
  }
  return null;
}
