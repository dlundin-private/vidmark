// Timing of how people move about and speak up. Gameplay tuning (Power, costs,
// wounds) belongs in content/data/tuning.ts, not here.

/** People walk a little slower than Signe. */
export const PERSON_WALK_MS_PER_TILE = 340;
/** How long someone stands still between little walks, in ms (min, max). */
export const PERSON_IDLE_MS: readonly [number, number] = [3000, 9000];
/** Time between two people meeting to talk, in ms (min, max). */
export const MEETING_INTERVAL_MS: readonly [number, number] = [14000, 30000];
/** How long each line of a meeting stays in its speech bubble. */
export const BUBBLE_MS_PER_LINE = 3200;
/** Time between two Echoes speaking up inside Signe, in ms (min, max). */
export const ECHO_INTERVAL_MS: readonly [number, number] = [40000, 90000];
