import record from '../../assets/maps/first-version.json';

// What tests need to know of the first version's larger maps (docs/first-version.md):
// the things that saves refer to by id, and the ground at every few squares.

type Raw = { id: number; name: string; type?: string; properties?: { name: string; value: unknown }[] };

function recordOf({ step, stood, objects }: { step: number; stood: string[]; objects: Raw[] }) {
  return {
    /** Every thing there, as the maps of today describe theirs. */
    things: objects.map((o) => {
      const p = new Map((o.properties ?? []).map((q) => [q.name, q.value]));
      return { id: o.id, name: o.name, type: o.type || o.name, npc: p.get('npc') ?? null, inspect: p.get('inspect') ?? null, rest: p.get('rest') === true, broken: p.get('broken') === true, show: p.get('show') ?? null };
    }),
    /** Squares she could stand on, spread over the map. */
    stood: stood.flatMap((row, j) => [...row].flatMap((c, i) => (c === '#' ? [] : [{ x: 3 + i * step, y: 3 + j * step, ice: c === '~' }]))),
  };
}

export const FIRST_KALLSJO = recordOf(record.kallsjo as Parameters<typeof recordOf>[0]);
export const FIRST_JARNFORS = recordOf(record.jarnfors as Parameters<typeof recordOf>[0]);
