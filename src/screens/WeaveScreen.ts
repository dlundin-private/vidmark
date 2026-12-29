import { CRAFT, KIN, svg, THOUGHT } from '../look/icons';
import { ACTIONS, MODIFIERS, TARGETS, type CraftAction, type WeaveModifier, type WeaveTarget } from '../../content/data/craft';
import { KEEPSAKES } from '../../content/data/keepsakes';
import { NPCS } from '../../content/data/npcs';
import type { GameStore } from '../state/store';
import * as A from '../state/actions';
import type { WeaveAnchor, SavedWeave } from '../state/GameState';
import { heard } from '../systems/evening';
import { canShapePole, heardDef } from '../systems/poles';
import { allowedModifiers, allowedTargets, spellCost, weaveSpell } from '../systems/craft';
import { canReachInto } from '../systems/reach';

/**
 * The Weave crafting screen (design: "Weaves are built and saved in a crafting
 * screen; cost is calculated from the parts"): action + target + one modifier,
 * optionally anchored in a memory, which is consumed for good.
 *
 * Signe carries only a few Weaves ready at once (tuning.weaveSlots); the rest
 * she knows. Shaping new Weaves and refocusing which she carries takes the
 * quiet of home (lore draft, docs/decisions.md); elsewhere this only shows
 * what she carries.
 */
export class WeaveScreen {
  private readonly root: HTMLDivElement;
  private action: CraftAction = 'weaken';
  private target: WeaveTarget = 'surface';
  private modifier: WeaveModifier | null = 'trigger';
  private anchor: WeaveAnchor | null = null;
  /** Shaping a pole that calls, and what it is to say. */
  private says: string | null = null;
  /** Shaping what goes into a person. */
  private wants = false;
  private name = '';
  /** The memory that was about to be consumed: the second press does it. */
  private confirming = '';

  constructor(
    private readonly store: GameStore,
    /** True while Signe is by the fire at home, where she can shape and refocus. */
    private readonly atHome: () => boolean,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'weave';
    this.root.hidden = true;
    this.root.tabIndex = -1; // so that keys still reach it when a pressed button is drawn anew
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    for (const type of ['keydown', 'keyup'] as const) {
      this.root.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === 'keydown' && (e as KeyboardEvent).key === 'Escape') this.close();
      });
    }
    document.body.appendChild(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(): void {
    this.confirming = '';
    this.root.hidden = false;
    this.render();
  }

  close(): void {
    this.root.hidden = true;
    this.root.replaceChildren();
  }

  private render(): void {
    const state = this.store.state;
    const t = this.store.tuningValues;
    if (!allowedTargets(this.action).includes(this.target)) this.target = allowedTargets(this.action)[0]!;
    if (this.modifier && !allowedModifiers(this.action, this.target).includes(this.modifier)) this.modifier = null;
    const anchors = A.availableAnchors(state);
    if (this.anchor && !anchors.some((a) => JSON.stringify(a) === JSON.stringify(this.anchor))) this.anchor = null;
    if (this.says && (!canShapePole(state) || !heard(state).some((h) => h.id === this.says))) this.says = null;
    const cost = spellCost(state, t, { action: this.action, target: this.target, modifier: this.modifier, anchored: !!this.anchor });
    const autoName = [ACTIONS.find((a) => a.id === this.action)!.name, this.target !== 'object' ? this.target : '', this.modifier ?? '']
      .filter(Boolean).join(' · ');

    const panel = el('div', 'weave-panel');
    const home = this.atHome();
    panel.append(
      el('div', 'weave-head', '', [el('strong', '', 'Weaves'), btn('×', () => this.close())]),
      el('p', 'weave-intro', `A Weave is Craft shaped ahead of time and carried ready, the way you carry a memory. You can carry ${t.weaveSlots} at once; a fourth would press on something of your own. The ones you carry are on the bar at the bottom.`),
    );
    this.carried(panel, home);
    if (!home) {
      panel.append(el('p', 'weave-away', 'Shaping a new Weave, or changing which ones you carry, takes quiet. Do it by the fire at home: tap your house.'));
      this.show(panel);
      return;
    }

    if (this.says) return this.pole(panel, this.says);
    if (this.wants && canReachInto(state)) return this.reach(panel);
    const actionDef = ACTIONS.find((a) => a.id === this.action)!;
    const targetDef = TARGETS.find((x) => x.id === this.target)!;
    const modifierDef = MODIFIERS.find((m) => m.id === this.modifier);
    panel.append(
      el('div', 'weave-section', 'Shape a new Weave'),
      this.first(actionDef.description),
      group('2. What it works on', TARGETS.filter((x) => allowedTargets(this.action).includes(x.id))
        .map((x) => choice(x.name, this.target === x.id, () => { this.target = x.id; this.render(); })), targetDef.description),
      group('3. Extra twist (modifier)', [
        choice('None', this.modifier === null, () => { this.modifier = null; this.render(); }),
        ...MODIFIERS.filter((m) => allowedModifiers(this.action, this.target).includes(m.id))
          .map((m) => choice(m.name, this.modifier === m.id, () => { this.modifier = m.id; this.render(); })),
      ], modifierDef ? `${modifierDef.description} Costs ${t.modifierCost} more.` : 'No twist: the action as it is.'),
      group('4. Bind it to a memory (optional)', [
        choice('None', this.anchor === null, () => { this.anchor = null; this.render(); }),
        ...anchors.map((a) => choice(anchorName(a), JSON.stringify(this.anchor) === JSON.stringify(a), () => { this.anchor = a; this.render(); })),
      ], this.anchor ? anchorCost(this.anchor) : 'An ordinary Weave: what it does fades when you rest.'),
    );

    const nameInput = document.createElement('input');
    nameInput.placeholder = autoName;
    nameInput.value = this.name;
    nameInput.maxLength = 28;
    nameInput.addEventListener('input', () => (this.name = nameInput.value));
    // Action + an object + no twist is the plain action itself: only worth saving bound to a memory.
    const justTheAction = this.target === 'object' && this.modifier === null && !this.anchor;
    if (justTheAction) {
      panel.append(el('p', 'weave-away', `That is just ${actionDef.name}, which you can always do from the bar. Add a twist, aim it at the ice, or bind it to a memory.`));
      this.show(panel);
      return;
    }
    const asked = this.anchor !== null && this.confirming === JSON.stringify(this.anchor);
    const save = btn(asked ? 'Yes, consume it for good' : this.anchor ? `Consume and save · ${cost} Power to cast` : `Save · ${cost} Power to cast`, () => {
      if (this.anchor && !asked) {
        this.confirming = JSON.stringify(this.anchor);
        return this.render();
      }
      this.confirming = '';
      const weave = {
        id: `w${Date.now().toString(36)}`,
        name: this.name.trim() || autoName,
        action: this.action,
        target: this.target,
        modifier: this.modifier,
        anchor: this.anchor,
      };
      this.store.update((s, tt) => A.saveWeave(s, weave, tt));
      this.name = '';
      this.anchor = null;
      this.render();
    });
    save.className = asked ? 'weave-save sure' : 'weave-save';
    const full = A.heldWeaves(state).length >= t.weaveSlots;
    if (full && !asked) save.textContent += ' (known, not carried: slots full)';
    if (asked && this.anchor) panel.append(el('p', 'weave-away', `${anchorName(this.anchor)} will be consumed into this Weave for good. ${anchorCost(this.anchor)}`));
    panel.append(el('div', 'weave-save-row', '', [nameInput, save]));

    this.show(panel);
  }

  /** What it does: one of Craft's four, or, with Thought as well, a pole that calls. */
  private first(explain: string): HTMLElement {
    const { state } = this.store;
    return group('1. What it does', [
      ...ACTIONS.map((a) => choice(a.name, !this.says && !this.wants && this.action === a.id, () => { this.says = null; this.wants = false; this.action = a.id; this.render(); }, CRAFT[a.id])),
      ...(canShapePole(state) ? [choice('A pole that calls', this.says !== null, () => { this.says = heard(state)[0]!.id; this.wants = false; this.render(); }, THOUGHT.send)] : []),
      ...(canReachInto(state) ? [choice('Reach into someone', this.wants, () => { this.wants = true; this.says = null; this.render(); }, KIN.calm)] : []),
    ], explain);
  }

  /** Craft and Thought together: what the pole is to say is all there is to choose. */
  private pole(panel: HTMLElement, says: string): void {
    const { state, tuningValues: t } = this.store;
    panel.append(
      el('div', 'weave-section', 'Shape a new Weave'),
      this.first('Craft and Thought together. A road-pole says one thing you have heard to everyone who goes past it, until morning. It works while you sleep. What they have given you, they have again for as long as it takes to hear it.'),
      group('2. What it says', heard(state).map((h) => choice(h.says, h.id === says, () => { this.says = h.id; this.render(); })), heardDef(says).text),
      el('p', 'weave-away', 'Those who walk have a good start when you wake. A pole close to the town may be behind them already.'),
    );
    const known = state.weaves.some((w) => w.says === says);
    const full = A.heldWeaves(state).length >= t.weaveSlots;
    const save = btn(known ? 'You know this one already' : `Save · ${t.callPoleCost} Power to cast${full ? ' (known, not carried: slots full)' : ''}`, () => {
      const weave: SavedWeave = { id: `w${Date.now().toString(36)}`, name: heardDef(says).says, action: 'strengthen', target: 'object', modifier: null, anchor: null, says };
      this.store.update((s, tt) => A.saveWeave(s, weave, tt));
      this.render();
    });
    save.className = 'weave-save';
    save.disabled = known;
    panel.append(el('div', 'weave-save-row', '', [save]));
    this.show(panel);
  }

  /** Craft, Kin and Thought together. There is nothing to choose. */
  private reach(panel: HTMLElement): void {
    const { state, tuningValues: t } = this.store;
    const known = state.weaves.some((w) => w.wants);
    const full = A.heldWeaves(state).length >= t.weaveSlots;
    panel.append(
      el('div', 'weave-section', 'Shape a new Weave'),
      this.first('Craft, Kin and Thought together. It makes somebody want what you want. It does not fail, and it does not fade.'),
    );
    const save = btn(known ? 'You know this one already' : `Save · ${t.reachCost} Power to cast${full ? ' (known, not carried: slots full)' : ''}`, () => {
      const weave: SavedWeave = { id: `w${Date.now().toString(36)}`, name: 'Reach into someone', action: 'mend', target: 'object', modifier: null, anchor: null, wants: true };
      this.store.update((s, tt) => A.saveWeave(s, weave, tt));
      this.render();
    });
    save.className = 'weave-save';
    save.disabled = known;
    panel.append(el('div', 'weave-save-row', '', [save]));
    this.show(panel);
  }

  /** Puts the new page where the old one was, scrolled as far. */
  private show(panel: HTMLElement): void {
    const at = this.root.firstElementChild?.scrollTop ?? 0;
    const focused = this.root.contains(document.activeElement);
    this.root.replaceChildren(panel);
    if (focused) this.root.focus({ preventScroll: true });
    panel.scrollTop = at;
  }

  /** The Weaves she carries (slots) and the ones she knows; at home she can refocus. */
  private carried(panel: HTMLElement, home: boolean): void {
    const state = this.store.state;
    const t = this.store.tuningValues;
    const held = A.heldWeaves(state);
    const known = state.weaves.filter((w) => !state.heldWeaves.includes(w.id));
    const row = (w: (typeof state.weaves)[number], actions: HTMLElement[]) =>
      el('div', 'weave-saved', '', [
        el('span', 'weave-name', w.name),
        el('span', 'weave-dim', ` ${weaveTitle(w)} · ${spellCost(state, t, weaveSpell(w))} Power`),
        ...actions,
      ]);
    const slots: HTMLElement[] = held.map((w) => row(w, home ? [btn('Set down', () => { this.store.update((s) => A.releaseWeave(s, w.id)); this.render(); })] : []));
    for (let i = held.length; i < t.weaveSlots; i++) slots.push(el('div', 'weave-empty', '— empty —'));
    panel.append(group(`Carried (${held.length} of ${t.weaveSlots})`, slots, held.length === 0 ? 'Nothing carried yet.' : 'Ready to cast from the bar.'));

    if (known.length > 0) {
      const full = held.length >= t.weaveSlots;
      panel.append(group('Known, not carried', known.map((w) => row(w, home ? [
        btn(full ? 'Carry (set one down first)' : 'Carry', () => { this.store.update((s, tt) => A.holdWeave(s, w.id, tt)); this.render(); }),
        ...(w.anchor ? [el('span', 'weave-dim', ' · permanent')] : [btn('Forget', () => { this.store.update((s) => A.deleteWeave(s, w.id)); this.render(); })]),
      ] : [])), home ? 'Refocus: set one down, then carry another.' : 'You need to be home to carry these.'));
    }
  }
}

function weaveTitle(w: SavedWeave): string {
  if (w.says) return 'a pole that calls';
  if (w.wants) return 'somebody, close by';
  return [w.action, w.target, w.modifier].filter(Boolean).join(' + ') + (w.anchor ? ' (anchored: permanent)' : '');
}

function anchorName(a: WeaveAnchor): string {
  if (a.kind === 'keepsake') return `Keepsake: ${KEEPSAKES.find((k) => k.id === a.id)!.title.toLowerCase()}`;
  const who = NPCS.find((n) => n.id === a.npc)!.name;
  return a.kind === 'offering' ? `${who}'s Offering` : `The Echo of ${who}`;
}

function anchorCost(a: WeaveAnchor): string {
  if (a.kind === 'keepsake') return 'Strongest and permanent; you lose the memory, as if burned.';
  if (a.kind === 'offering') return 'Permanent; costs one point of Hearth Power for good.';
  return 'Permanent; the Echo lives on in the Weave.';
}

/** A row of choices with the current choice explained underneath (visible text: phones can't hover). */
function group(title: string, children: HTMLElement[], explain: string): HTMLElement {
  return el('div', 'weave-group', '', [el('div', 'weave-title', title), el('div', 'weave-choices', '', children), el('p', 'weave-explain', explain)]);
}

function choice(label: string, active: boolean, onClick: () => void, look?: { colour: string; icon: string }): HTMLElement {
  const b = btn(label, onClick);
  if (look) {
    b.style.setProperty('--c', look.colour);
    b.insertAdjacentHTML('afterbegin', svg(look.icon));
  }
  b.className = active ? 'weave-choice active' : 'weave-choice';
  return b;
}

function btn(text: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

function el(tag: string, className: string, text = '', children: (Node | string)[] = []): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  node.append(...children);
  return node;
}
