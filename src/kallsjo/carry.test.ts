import { describe, expect, it } from 'vitest';
import old from '../../assets/maps/kallsjo.json';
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
import { Place } from './place';
import { continueOldSave, hasOldSave, NEAR_REST_KEY, NEAR_SAVE_KEY, nearStore, oldSaveIsPastKallsjo, pastKallsjo } from './saves';

const was = parseTiledMap(old as unknown as TiledJson);
const place = new Place();
const placeAt = (id: string) => place.map.places.find((p) => p.id === id)!.tile;
const apart = (a: Tile, b: Tile) => Math.hypot(a.x - b.x, a.y - b.y);

/** A game as the old version leaves it. */
function played(change: (s: GameState) => void): GameState {
  const s = createNewGame(DEFAULT_TUNING.basePower);
  s.position = { x: 125, y: 200 };
  change(s);
  return s;
}
const standsAt = (x: number, y: number) => carryOver(played((s) => (s.position = { x, y })), place).position!;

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
    }), place);
    const crate = place.map.objects.find((o) => o.id === 11)!.footprint;
    expect(s.world.objects).toEqual({ 4: { broken: false, effect: { kind: 'strengthened', armed: false, restsLeft: 1 } }, 11: { at: { x: crate.x, y: crate.y + 2 } } });
  });

  it('keeps a way she made across the cracked ice a way across', () => {
    for (const x of [100, 132, 144, 160]) {
      const s = carryOver(played((g) => {
        for (const y of [122, 123, 124]) A.setTileEffect(g, x, y, { kind: 'strengthened', armed: false, restsLeft: null });
      }), place);
      const tiles = Object.keys(s.world.tiles).map((k) => k.split(',').map(Number) as [number, number]);
      expect(tiles.map((t) => t[1]).sort()).toEqual([38, 39, 40]);
      expect(new Set(tiles.map((t) => t[0])).size).toBe(1);
      expect(place.ground[39 * place.w + tiles[0]![0]]).toBe(ICE);
      if (x === 144) expect(tiles[0]![0]).toBe(place.map.numbers.safeRouteX);
    }
  });

  it('draws the journal map again from what she had sketched', () => {
    const s = carryOver(played((g) => void A.sketchSeen(g, [{ x: 125, y: 200 }], 14, was, was.places)), place);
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
    const s = carryOver(before, place);
    expect({ ...s, position: null, sketched: null, layout: undefined }).toEqual({ ...before, position: null, sketched: null, layout: undefined });
    expect(carryOver(s, place)).toBe(s);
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

    const store = nearStore(storage, () => DEFAULT_TUNING, place);
    expect(hasOldSave(storage)).toBe(true);
    expect(store.hasSave()).toBe(false);
    expect(continueOldSave(storage, store, place)).toBe(null);
    expect(store.state.npcs.ebbe.offered).toBe(true);
    expect(store.state.wounds).toBe(1);
    expect(apart(store.state.position!, { x: 41, y: 75 })).toBeLessThan(3);

    store.save();
    store.returnToLastRest(); // dying goes back to the old game's last rest, on the new map
    expect(store.state.wounds).toBe(0);
    expect(store.state.layout).toBe('near');
    store.newGame();
    expect([storage.data.get(SAVE_KEY), storage.data.get(REST_KEY)]).toEqual(before);
    expect(storage.data.has(NEAR_SAVE_KEY)).toBe(true);
    expect(storage.data.has(NEAR_REST_KEY)).toBe(false);
  });

  it('knows a game that has gone on past Kallsjö, so that it is not led back into a dead end', () => {
    const holding = (text: string | null): SaveStorage => ({ getItem: (k) => (k === SAVE_KEY ? text : null), setItem: () => undefined, removeItem: () => undefined });
    const inKallsjo = played(() => undefined);
    const inJarnfors = played((s) => {
      s.chapter = 2;
      A.travel(s, 'jarnfors');
    });
    expect(oldSaveIsPastKallsjo(holding(serialize(inKallsjo)))).toBe(false);
    expect(oldSaveIsPastKallsjo(holding(serialize(inJarnfors)))).toBe(true);
    expect(oldSaveIsPastKallsjo(holding(null))).toBe(false);
    expect(oldSaveIsPastKallsjo(holding('not a save'))).toBe(false);
    // One that was carried over before this was checked is still known for what it is.
    expect(pastKallsjo(carryOver(inJarnfors, place))).toBe(true);
  });

  it('takes a save from Järnfors back to Kallsjö, and keeps Järnfors as she left it', () => {
    const storage = fakeStorage();
    storage.setItem(SAVE_KEY, serialize(played((g) => {
      g.chapter = 2;
      A.setObjectBroken(g, 5, false);
      A.travel(g, 'jarnfors');
      A.setPosition(g, { x: 30, y: 40 });
    })));
    const store = nearStore(storage, () => DEFAULT_TUNING, place);
    expect(continueOldSave(storage, store, place)).toBe(null);
    expect(store.state.map).toBe('kallsjo');
    expect(apart(store.state.position!, placeAt('home'))).toBeLessThan(2);
    expect(store.state.world.objects[5]).toEqual({ broken: false });
    expect(store.state.elsewhere.jarnfors!.position).toEqual({ x: 30, y: 40 });
  });
});
