import { ACTIONS } from '../../content/data/craft';
import { KIN_ACTIONS } from '../../content/data/kin';
import type { Tuning } from '../../content/data/tuning';
import { CRAFT, KIN, svg } from '../look/icons';
import * as A from '../state/actions';
import type { GameState, SavedWeave } from '../state/GameState';
import { plainSpell, spellCost, weaveSpell } from '../systems/craft';
import { hasKin } from '../systems/kin';
import type { Magic } from './magic';

// The spells at her fingertips, worked the way One Night's are: tap one and
// then tap where, drag from it to where, or press its number and click.

interface Slot {
  id: string;
  key: string;
  button: HTMLButtonElement;
  spell: Magic;
}

export interface BarHooks {
  /** Aiming began, changed or stopped. */
  aiming(spell: Magic | null): void;
  /** The finger is here, on its way to where the spell should go. */
  point(x: number, y: number): void;
  cast(x: number, y: number): void;
}

export class SpellBar {
  private readonly root = document.getElementById('spells')!;
  private slots: Slot[] = [];
  private on: string | null = null;
  private drag: { id: number; out: boolean; x: number; y: number } | null = null;
  private drawn = '';

  constructor(private readonly hooks: BarHooks) {}

  get spell(): Magic | null {
    return this.slots.find((s) => s.id === this.on)?.spell ?? null;
  }

  /** A finger that went down on a spell is still down: the tap that follows is not a second one. */
  get dragging(): boolean {
    return this.drag !== null;
  }

  select(id: string | null): void {
    this.on = id === this.on ? null : id;
    for (const s of this.slots) {
      s.button.classList.toggle('on', s.id === this.on);
      s.button.setAttribute('aria-pressed', String(s.id === this.on));
    }
    this.hooks.aiming(this.spell);
  }

  /** On a narrow screen there is room for one kind at a time: Craft, or Kin. */
  private show(kin: boolean): void {
    this.root.classList.toggle('show-kin', kin);
    this.root.querySelectorAll('.kinds button').forEach((b, i) => b.setAttribute('aria-pressed', String(kin === (i === 1))));
  }

  /** Puts away what she was about to cast. */
  clear(): void {
    this.drag = null;
    if (this.on) this.select(null);
  }

  /** The number keys, in the order the spells stand. True if one was meant. */
  key(k: string): boolean {
    const slot = this.slots.find((s) => s.key === k);
    if (!slot) return false;
    this.show('kin' in slot.spell);
    this.select(slot.id);
    return true;
  }

  render(state: Readonly<GameState>, t: Tuning): void {
    const held = A.heldWeaves(state as GameState);
    const kin = hasKin(state);
    const cost = (s: Magic) => ('kin' in s ? 0 : spellCost(state as GameState, t, s));
    const all: { id: string; name: string; note: string; spell: Magic; weave?: SavedWeave }[] = [
      ...ACTIONS.map((a) => ({ id: a.id, name: a.name, note: a.description, spell: plainSpell(a.id, 'object') })),
      ...(kin ? KIN_ACTIONS.map((a) => ({ id: `kin-${a.id}`, name: a.name, note: a.description, spell: { kin: a.id } })) : []),
      ...held.map((w) => ({ id: w.id, name: w.name, note: `${w.name}: ${cost(weaveSpell(w))} Power`, spell: weaveSpell(w), weave: w })),
    ];
    const has = A.availablePower(state as GameState);
    this.root.classList.toggle('spent', has < 1);
    const key = JSON.stringify(all.map((s) => [s.id, s.name, s.weave ? cost(s.spell) : 0]));
    if (key === this.drawn) return;
    this.drawn = key;
    this.drag = null;
    this.slots = all.map((s, i) => ({ id: s.id, key: String(i + 1), spell: s.spell, button: this.button(s.id, i + 1, s.name, s.note, s.spell, s.weave ? cost(s.spell) : 0) }));
    const plain = document.createElement('div');
    plain.className = 'plain';
    plain.append(...this.slots.slice(0, ACTIONS.length).map((s) => s.button));
    const living = document.createElement('div');
    living.className = 'plain living';
    living.append(...this.slots.filter((s) => 'kin' in s.spell).map((s) => s.button));
    const kinds = document.createElement('div');
    kinds.className = 'kinds';
    if (kin) kinds.append(...['Craft', 'Kin'].map((name, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.addEventListener('click', () => {
        this.clear();
        this.show(i === 1);
      });
      return b;
    }));
    const weaves = document.createElement('div');
    weaves.className = 'weaves';
    weaves.append(...this.slots.filter((s) => s.id && held.some((w) => w.id === s.id)).map((s) => s.button));
    this.root.classList.toggle('two', kin);
    this.root.replaceChildren(weaves, kinds, plain, ...(kin ? [living] : []));
    this.show(kin && this.root.classList.contains('show-kin'));
    document.documentElement.style.setProperty('--kinds', kin ? '1' : '0');
    // What else is at the bottom of the screen makes room for them.
    document.documentElement.style.setProperty('--weaves', String(held.length));
    if (this.on && !this.spell) this.on = null;
    for (const s of this.slots) s.button.classList.toggle('on', s.id === this.on);
  }

  private button(id: string, n: number, name: string, note: string, spell: Magic, cost: number): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = note;
    const look = 'kin' in spell ? KIN[spell.kin] : CRAFT[spell.action];
    b.style.setProperty('--c', look.colour);
    b.innerHTML = `<kbd>${n > 9 ? '' : n}</kbd>${svg(look.icon)}`;
    const label = document.createElement('span');
    label.textContent = name;
    b.append(label);
    if (cost) {
      const c = document.createElement('small');
      c.textContent = String(cost);
      c.setAttribute('aria-label', `${cost} Power`);
      b.append(c);
    }
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      b.setPointerCapture(e.pointerId);
      const again = this.on === id;
      this.select(id);
      this.drag = again ? null : { id: e.pointerId, out: false, x: e.clientX, y: e.clientY };
    });
    b.addEventListener('pointermove', (e) => {
      if (this.drag?.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - this.drag.x, e.clientY - this.drag.y) > 60) this.drag.out = true;
      if (this.drag.out) this.hooks.point(e.clientX, e.clientY);
    });
    b.addEventListener('pointerup', (e) => {
      const d = this.drag;
      this.drag = null;
      if (d?.id === e.pointerId && d.out) this.hooks.cast(e.clientX, e.clientY);
    });
    b.addEventListener('pointercancel', () => (this.drag = null));
    // Pressed without a pointer: a keyboard, or something that reads the screen.
    b.addEventListener('click', (e) => {
      if (e.detail === 0) this.select(id);
    });
    return b;
  }
}
