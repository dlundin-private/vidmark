import { describe, expect, it } from 'vitest';
import * as A from '../state/actions';
import { plainSpell } from '../systems/craft';
import { game } from './play';

// The whole story in one sitting, from the awakening to the end of chapter 2,
// with nothing handed to her: only walking, talking, magic and rest.

/** Chapter 1: the way over the ice from the hermit's memory, asked for or taken; then home, and north. */
function chapterOne(g: ReturnType<typeof game>, ask: boolean): void {
  g.talk('ebbe', ask ? ['another way', 'Accept his memory'] : ['Take everything', 'Take everything']);
  g.talk('hermit', ask ? ['ice road', 'safe way across', 'Take his memory'] : ['ice road', 'Take everything', 'Take everything']);
  expect(g.walkTo(48.5, 34)).toBe(true);
  g.rest();
  expect(g.told).toContain('Chapter over');
  expect(g.store.state.chapter).toBe(2);
  g.life.travel('jarnfors');
  expect(g.store.state.map).toBe('jarnfors');
}

describe('the whole game', () => {
  it('asking: with what people gave her, she knits the dam', () => {
    const g = game();
    chapterOne(g, true);

    // Falling on the first day in the city must not lose her the city, or the way to it.
    for (let i = 0; i < 3; i++) g.store.update(A.addWound);
    expect(g.told).toContain('died');
    g.store.returnToLastRest();
    expect(g.store.state.chapter).toBe(2);
    if (g.store.state.map !== 'jarnfors') g.life.travel('jarnfors');

    g.talk('gudmund', ['Ask if the dam is safe', 'Leave']);
    g.look('place_gallery');
    g.look('place_tally_sticks');
    g.talk('gudmund', ['Tell him what the dam is saying', 'Leave']);
    g.reload();
    g.talk('arn', ["Ask why he's out here", 'Leave']);
    const cot = g.place.things.find((o) => o.id === 354)!.footprint;
    g.walkTo(cot.x + 0.5, cot.y + 0.5, 1.6);
    expect(g.life.cast(plainSpell('mend', 'object'), cot.x + 0.5, cot.y + 0.5)).toBe('done');
    g.talk('arn', ['Carry him to the Hollow-house']);
    g.wait(60);
    g.talk('edda', ['Carry water for her', 'Leave']);
    g.talk('edda', ['Ask what she holds', 'Take her memory']);
    expect(g.store.state.domains).toContain('kin');
    g.rest();
    expect(g.told).toContain('The flood-bell');
    g.reload();
    g.look('place_dam_crack', ['Knit the stone', 'what Edda gave you']);
    expect(g.store.state.flags.dam_outcome).toBe('knit');
    expect(A.echoCount(g.store.state)).toBe(0);
    g.rest();
    expect(g.store.state.chapters.at(-1)).toMatchObject({ chapter: 2, dam: 'knit' });
  }, 30_000);

  it('taking: with what she took, she holds it alone', () => {
    const g = game();
    chapterOne(g, false);
    g.talk('gudmund', ['Take everything', 'Take everything']);
    for (let i = 0; i < 3 && !g.store.state.flags.flood_bell; i++) g.rest();
    expect(g.store.state.flags.flood_bell).toBe(true);
    g.look('place_dam_crack', ['what you took from Gudmund']);
    expect(g.store.state.flags.dam_outcome).toBe('taken');
    g.rest();
    expect(g.store.state.chapters.at(-1)).toMatchObject({ chapter: 2, dam: 'taken' });
  }, 30_000);

  it('neither: she sleeps through the bell, and the story goes on', () => {
    const g = game();
    chapterOne(g, true);
    for (let i = 0; i < 12 && g.store.state.chapter === 2; i++) {
      g.rest();
      // The thieves come for the iron, and she lets them beat her: she remembers it differently.
      for (let t = 0; t < 90 && g.life.foes; t++) {
        g.wait(1);
        if (g.store.state.wounds >= 3) g.store.returnToLastRest();
      }
    }
    expect(g.store.state.chapters.at(-1)).toMatchObject({ chapter: 2, dam: 'broken' });
  }, 30_000);
});
