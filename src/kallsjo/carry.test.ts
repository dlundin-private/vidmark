import { describe, expect, it } from 'vitest';
import oldJarnfors from '../../assets/maps/jarnfors.json';
import old from '../../assets/maps/kallsjo.json';
import { JF_WAS_PLACES, JF_WAS_SIZE, JF_WAS_THINGS } from '../../content/data/jarnfors-was';
import { WAS, WAS_PLACES, WAS_THINGS } from '../../content/data/kallsjo-was';
import { DEFAULT_TUNING } from '../../content/data/tuning';
import type { Tile } from '../iso/types';
import { ICE } from '../look/scene';
import * as A from '../state/actions';
import { ExploredMap } from '../state/explored';
import { createNewGame, type GameState } from '../state/GameState';
import { REST_KEY, SAVE_KEY, serialize, type SaveStorage } from '../state/save';
import { GameStore } from '../state/store';
import { parseTiledMap, type TiledJson } from '../systems/tiledMap';
import { carryOver } from './carry';
import { makePlaces } from './place';
import { continueOldSave, hasOldSave, NEAR_REST_KEY, NEAR_SAVE_KEY, nearStore } from './saves';

const was = parseTiledMap(old as unknown as TiledJson);
const wasJarnfors = parseTiledMap(oldJarnfors as unknown as TiledJson);
const places = makePlaces();
const place = places.kallsjo!;
const placeAt = (id: string) => place.map.places.find((p) => p.id === id)!.tile;
const apart = (a: Tile, b: Tile) => Math.hypot(a.x - b.x, a.y - b.y);

/** A game as the old version leaves it. */
function played(change: (s: GameState) => void): GameState {
  const s = createNewGame(DEFAULT_TUNING.basePower);
  s.position = { x: 125, y: 200 };
  change(s);
  return s;
}
const standsAt = (x: number, y: number) => carryOver(played((s) => (s.position = { x, y })), places).position!;

function fakeStorage(): SaveStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('carrying an old save over to the new Kallsjö', () => {
  it('knows where everything stood on the old map', () => {
    expect(was.width).toBe(WAS.size);
    expect([was.numbers.bandY0, was.numbers.bandY1, was.numbers.safeRouteX, was.numbers.iceRoadX0! + 1]).toEqual([WAS.bandY0, WAS.bandY1, WAS.safeRouteX, WAS.iceRoadX]);
    expect(Object.fromEntries(was.places.map((p) => [p.id, [p.tile.x, p.tile.y]]))).toEqual(WAS_PLACES);
    const things = new Map(was.objects.map((o) => [o.id, [o.footprint.x, o.footprint.y]]));
    for (const [id, at] of Object.entries(WAS_THINGS)) expect(things.get(Number(id)), id).toEqual(at);
  });

  it('puts her down by the same place as she stood at', () => {
    for (const p of was.places) expect(apart(standsAt(p.tile.x, p.tile.y), placeAt(p.id)), p.name).toBeLessThan(3.5);
  });

  it('puts her down on her feet wherever she stood, on the same side of the cracked ice', () => {
    const wrong: string[] = [];
    for (let y = 3; y < 256; y += 11) for (let x = 3; x < 256; x += 11) {
      if (was.isBlocked(x, y) || (y >= WAS.bandY0 && y <= WAS.bandY1)) continue;
      const t = standsAt(x, y);
      const north = t.y < place.map.numbers.bandY0!;
      // East of 185 is the hermit's point, beside the cracks.
      const onLake = x < 185 && [4, 5, 10].includes(was.ground[y * 256 + x]!);
      if (!place.isFree(t.x + 0.5, t.y + 0.5) || place.ice[t.y * place.w + t.x] === 1 || (onLake && north !== y < WAS.bandY0)) wrong.push(`${x},${y} -> ${t.x},${t.y}`);
    }
    expect(wrong).toEqual([]);
  });

  it('keeps what she mended and moved, and leaves out trees that are no longer there', () => {
    const s = carryOver(played((g) => {
      A.setObjectBroken(g, 4, false);
      A.moveObject(g, 11, { x: 123, y: 193 }); // a crate, pushed two squares toward the viewer
      A.setObjectEffect(g, 4, { kind: 'strengthened', armed: false, restsLeft: 1 });
      A.setObjectBroken(g, 5000, true); // a birch
    }), places);
    const crate = place.map.objects.find((o) => o.id === 11)!.footprint;
    expect(s.world.objects).toEqual({ 4: { broken: false, effect: { kind: 'strengthened', armed: false, restsLeft: 1 } }, 11: { at: { x: crate.x, y: crate.y + 2 } } });
  });

  it('keeps a way she made across the cracked ice a way across', () => {
    for (const x of [100, 132, 144, 160]) {
      const s = carryOver(played((g) => {
        for (const y of [122, 123, 124]) A.setTileEffect(g, x, y, { kind: 'strengthened', armed: false, restsLeft: null });
      }), places);
      const tiles = Object.keys(s.world.tiles).map((k) => k.split(',').map(Number) as [number, number]);
      expect(tiles.map((t) => t[1]).sort()).toEqual([38, 39, 40]);
      expect(new Set(tiles.map((t) => t[0])).size).toBe(1);
      expect(place.ground[39 * place.w + tiles[0]![0]]).toBe(ICE);
      if (x === 144) expect(tiles[0]![0]).toBe(place.map.numbers.safeRouteX);
    }
  });

  it('draws the journal map again from what she had sketched', () => {
    const s = carryOver(played((g) => void A.sketchSeen(g, [{ x: 125, y: 200 }], 14, was, was.places)), places);
    const map = ExploredMap.fromBase64(s.sketched.tiles, place.w, place.h);
    expect(map.has(placeAt('home').x, placeAt('home').y)).toBe(true);
    expect(map.has(placeAt('hermit').x, placeAt('hermit').y)).toBe(false);
    expect(s.sketched.places).toContain('home');
  });

  it('carries a save over once only, and leaves everything that is not about where alone', () => {
    const before = played((g) => {
      A.setFlag(g, 'met_ebbe', true);
      A.recordOffering(g, 'gerda', DEFAULT_TUNING);
      A.burnKeepsake(g, 'coat', DEFAULT_TUNING);
      g.wounds = 1;
    });
    const s = carryOver(before, places);
    expect({ ...s, position: null, sketched: null, layout: undefined }).toEqual({ ...before, position: null, sketched: null, layout: undefined });
    expect(carryOver(s, places)).toBe(s);
    expect(before.position).toEqual({ x: 125, y: 200 }); // the old one is not touched
  });

  it('loads a save made by the old game, and never writes to it', () => {
    const storage = fakeStorage();
    const theirs = new GameStore(storage, () => DEFAULT_TUNING);
    theirs.update((s, t) => {
      A.recordOffering(s, 'ebbe', t);
      A.setPosition(s, { x: 137, y: 193 }); // by Old Gerda
    });
    theirs.saveRestPoint();
    theirs.update(A.addWound);
    theirs.save();
    const before = [storage.data.get(SAVE_KEY), storage.data.get(REST_KEY)];

    const store = nearStore(storage, () => DEFAULT_TUNING, places);
    expect(hasOldSave(storage)).toBe(true);
    expect(store.hasSave()).toBe(false);
    expect(continueOldSave(storage, store, places)).toBe(null);
    expect(store.state.npcs.ebbe.offered).toBe(true);
    expect(store.state.wounds).toBe(1);
    expect(apart(store.state.position!, { x: 41, y: 75 })).toBeLessThan(3);

    store.save();
    store.returnToLastRest(); // dying goes back to the old game's last rest, on the new map
    expect(store.state.wounds).toBe(0);
    expect(store.state.layout).toBe('both');
    store.newGame();
    expect([storage.data.get(SAVE_KEY), storage.data.get(REST_KEY)]).toEqual(before);
    expect(storage.data.has(NEAR_SAVE_KEY)).toBe(true);
    expect(storage.data.has(NEAR_REST_KEY)).toBe(false);
  });

  it('carries a game on in Järnfors, where she stood there, and Kallsjö as she left it', () => {
    const storage = fakeStorage();
    storage.setItem(SAVE_KEY, serialize(played((g) => {
      g.chapter = 2;
      A.setObjectBroken(g, 5, false);
      A.travel(g, 'jarnfors');
      A.setPosition(g, { x: 91, y: 63 }); // by Gudmund
      A.setObjectBroken(g, 354, false);
      A.moveObject(g, 356, { x: 22, y: 64 });
      A.sketchSeen(g, [{ x: 91, y: 63 }], 14, wasJarnfors, wasJarnfors.places);
    })));
    const store = nearStore(storage, () => DEFAULT_TUNING, places);
    expect(continueOldSave(storage, store, places)).toBe(null);
    const { state } = store;
    expect(state.map).toBe('jarnfors');
    expect(apart(state.position!, { x: 50, y: 41 })).toBeLessThan(3);
    expect(state.world.objects[354]).toEqual({ broken: false });
    expect(state.world.objects[356]!.at).toEqual({ x: 4, y: 34 });
    expect(state.sketched.places).toContain('mason-yard');
    expect(state.elsewhere.kallsjo!.world.objects[5]).toEqual({ broken: false });
  });

  it('knows where everything stood in the old Järnfors, and puts her on her feet there, whatever has been flooded', () => {
    expect(wasJarnfors.width).toBe(JF_WAS_SIZE);
    expect(Object.fromEntries(wasJarnfors.places.map((p) => [p.id, [p.tile.x, p.tile.y]]))).toEqual(JF_WAS_PLACES);
    const things = new Map(wasJarnfors.objects.map((o) => [o.id, [o.footprint.x, o.footprint.y]]));
    for (const [id, at] of Object.entries(JF_WAS_THINGS)) expect(things.get(Number(id)), id).toEqual(at);
    const wrong: string[] = [];
    for (const outcome of [null, 'relief', 'broken'] as const) for (let y = 3; y < 128; y += 9) for (let x = 3; x < 128; x += 9) {
      if (wasJarnfors.isBlocked(x, y)) continue;
      const s = carryOver(played((g) => {
        g.chapter = 2;
        A.travel(g, 'jarnfors');
        g.position = { x, y };
        if (outcome) g.flags.dam_outcome = outcome;
      }), places);
      const t = s.position!;
      if (!places.jarnfors!.isFree(t.x + 0.5, t.y + 0.5) || s.world.tiles[`${t.x},${t.y}`]) wrong.push(`${outcome} ${x},${y} -> ${t.x},${t.y}`);
    }
    expect(wrong).toEqual([]);
  });

  it('carries Järnfors over in a save the new look made before it had Järnfors, and leaves its Kallsjö alone', () => {
    const s = carryOver(played((g) => {
      g.chapter = 2;
      A.travel(g, 'jarnfors');
      A.setPosition(g, { x: 91, y: 63 });
      A.travel(g, 'kallsjo');
      A.setPosition(g, { x: 30, y: 79 });
      g.layout = 'near';
    }), places);
    expect(s.position).toEqual({ x: 30, y: 79 });
    expect(apart(s.elsewhere.jarnfors!.position!, { x: 50, y: 41 })).toBeLessThan(3);
  });
});
