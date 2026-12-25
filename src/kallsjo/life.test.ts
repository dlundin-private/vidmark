import { describe, expect, it } from 'vitest';
import type { NpcId } from '../../content/data/npcs';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { onRoute } from './place';
import { DT, game } from './play';

describe('the new Kallsjö, lived in', () => {
  it('lets both quests be finished by walking and talking', () => {
    const g = game();
    g.talk('ebbe', ["another way", 'Accept his memory']);
    expect(g.outcome('nets')).toBe('offering');
    g.talk('hermit', ['ice road', 'safe way across', 'Take his memory']);
    expect(g.store.state.flags.knows_safe_route).toBe(true);
    expect(g.outcome('ice-road')).toBe(null);
    expect(g.walkTo(48.5, 34)).toBe(true);
    expect(g.outcome('ice-road')).toBe('route');
    expect(g.store.state.wounds).toBe(0);
    expect(g.told).toContain('Quest done: The ice road');
    // The road is open again, right where it always went.
    expect(g.walkTo(37.5, 34)).toBe(true);
    expect(g.life.world.isDangerousIce(37, 39, true)).toBe(false);
    expect(g.store.state.wounds).toBe(0);
  });

  it('lets them end the dark way too: everything taken', () => {
    const g = game();
    g.talk('ebbe', ['Take everything', 'Take everything']);
    expect(g.outcome('nets')).toBe('hollowed');
    g.talk('hermit', ['ice road', 'Take everything', 'Take everything']);
    expect(g.walkTo(48.5, 34)).toBe(true);
    expect(g.outcome('ice-road')).toBe('hollowed');
    expect(g.life.people.find((p) => p.id === 'hermit')!.hollow).toBe(true);
  });

  it('leaves the way round by the shore open, as the old map does, but that is not crossing the ice', () => {
    const g = game();
    g.store.update((s) => A.setFlag(s, 'heard_ice_road', true));
    expect(g.walkTo(40.5, 9.5)).toBe(true); // the cairn: what is written there is one way to the hermit's trust
    expect(g.walkTo(37.5, 34)).toBe(true);
    expect(g.store.state.flags.crossed_cracked_ice).toBeUndefined();
    expect(g.outcome('ice-road')).toBe(null);
    expect(g.store.state.wounds).toBe(0);
  });

  it('opens the ice under her where it is cracked, and lets her climb out where it held', () => {
    const g = game();
    g.walkTo(37.5, 43);
    for (let i = 0; i < 60 && g.store.state.wounds === 0; i++) g.life.update(DT, 0, -1);
    expect(g.store.state.wounds).toBe(1);
    expect(g.store.state.flags.fell_through_cracked_ice).toBe(true);
    expect(g.life.signe.y).toBeGreaterThan(40.5);
    expect(g.life.world.isDangerousIce(g.life.tile.x, g.life.tile.y, true)).toBe(false);
    expect(g.place.isFree(g.life.signe.x, g.life.signe.y)).toBe(true);
    expect(g.store.state.flags.crossed_cracked_ice).toBeUndefined();
  });

  it('remembers it differently after the last wound: back to the last rest', () => {
    const g = game();
    g.walkTo(25.5, 82.2, 0.6);
    g.life.rest();
    for (let i = 0; i < 3; i++) g.store.update(A.addWound);
    expect(g.told).toContain('died');
    const y = g.life.signe.y;
    g.wait(1);
    g.life.update(DT, 0, -1);
    expect(g.life.signe.y).toBe(y);
    g.store.returnToLastRest();
    expect(g.store.state.wounds).toBe(0);
  });

  it('saves when she stops, and finds her there again', () => {
    const g = game();
    g.talk('gerda');
    const at = { ...g.life.signe };
    g.reload();
    expect(Math.hypot(g.life.signe.x - at.x, g.life.signe.y - at.y)).toBeLessThan(1);
    expect(g.store.state.flags.met_gerda).toBe(true);
  });

  it('lets people go about their day: they walk, meet and talk, and stay out of the water', () => {
    const g = game();
    const home = new Map(g.life.people.map((p) => [p.id, { x: p.x, y: p.y }]));
    const went = new Map<NpcId, number>();
    for (let t = 0; t < 420; t += DT) {
      g.life.update(DT, 0, 0);
      for (const p of g.life.people) {
        if (g.place.isWater(p.x, p.y)) throw new Error(`${p.id} in the water at ${p.x},${p.y}`);
        went.set(p.id, Math.max(went.get(p.id) ?? 0, Math.hypot(p.x - home.get(p.id)!.x, p.y - home.get(p.id)!.y)));
      }
    }
    for (const id of ['ebbe', 'gerda', 'olle', 'lilja'] as const) expect(went.get(id), id).toBeGreaterThan(1);
    expect(went.get('hollow')).toBe(0);
    expect(g.spoken.length).toBeGreaterThan(6);
  });

  it('can reach and talk to all seven', () => {
    const g = game();
    for (const p of g.life.people) g.talk(p.id);
    expect(Object.keys(g.store.state.impressions).length).toBeGreaterThanOrEqual(5);
  });

  it('offers her own fire from where she wakes up', () => {
    expect(game().life.subject()?.name).toBe('Rest at home');
  });

  it('says why she goes no further north, until there is a reason to: then the road goes on to Järnfors, and back', () => {
    const north = (prepare: (s: GameState) => void) => {
      const g = game((store) => store.update(prepare));
      Object.assign(g.life.signe, { x: 48.5, y: 1 });
      g.answers.push('Go north');
      g.life.update(DT, 0, -1);
      return g;
    };
    expect(north(() => undefined).told.join(' ')).toContain('Not today');
    expect(north((s) => A.setFlag(s, 'ice_road_open', true)).told.join(' ')).toContain('Rest at home');
    const g = north((s) => (s.chapter = 2));
    expect(g.store.state.map).toBe('jarnfors');
    expect(g.life.people.map((p) => p.id)).toContain('edda');
    expect(g.films.map((b) => b.title)).toContain('Järnfors');
    g.answers.push('Go home');
    Object.assign(g.life.signe, { x: 9.5, y: 87 });
    g.life.update(DT, 0, 1);
    expect(g.store.state.map).toBe('kallsjo');
    expect(g.life.people.map((p) => p.id)).toContain('ebbe');
  });

  it('moves the hermit to the village fire once he has given his memory away', () => {
    const g = game((store) => store.update((s, t) => A.recordOffering(s, 'hermit', t)));
    g.wait(60);
    const hermit = g.life.people.find((p) => p.id === 'hermit')!;
    expect(Math.hypot(hermit.x - 30.5, hermit.y - 77.5)).toBeLessThan(4);
  });

  it('shows her the way she was given, and takes it away again once the road is open', () => {
    const g = game();
    const lit = () => g.place.glow.reduce((n, v, i) => n + (v > 0 && onRoute(g.place.map, (i % g.place.w) + 0.5) ? 1 : 0), 0);
    expect(lit()).toBe(0);
    g.store.update((s) => A.setFlag(s, 'knows_safe_route', true));
    expect(lit()).toBeGreaterThan(5);
    g.store.update((s) => A.setFlag(s, 'ice_road_open', true));
    expect(lit()).toBe(0);
  });
});
