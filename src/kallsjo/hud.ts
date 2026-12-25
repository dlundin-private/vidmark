import type { Tuning } from '../../content/data/tuning';
import * as A from '../state/actions';
import type { GameState } from '../state/GameState';
import { bellRinging, restsLeft } from '../systems/dam';

// What is on the screen besides the picture: her Power and wounds, what just
// happened, what she can do here, and simple questions.

export interface Choice {
  label: string;
  run(): void;
  main?: boolean;
}

const $ = (id: string) => document.getElementById(id)!;
/** How long a found place or a quest stays up, in seconds. */
const NEWS = 5.5;

export class Hud {
  private readonly root = $('ui');
  private readonly status = $('status');
  private readonly act = $('act') as HTMLButtonElement;
  private readonly line = $('line');
  private readonly news = $('news');
  private readonly name = $('name');
  private readonly card = $('card');
  private lineLeft = 0;
  private newsLeft = 0;
  private nameLeft = 0;
  private readonly waiting: { title: string; text: string }[] = [];

  constructor(on: { act(): void; journal(): void; menu(): void }) {
    this.act.addEventListener('click', () => on.act());
    $('journal').addEventListener('click', () => on.journal());
    $('menu').addEventListener('click', () => on.menu());
  }

  /** A question is up, and waits for an answer. */
  get asking(): boolean {
    return !this.card.hidden;
  }

  render(state: Readonly<GameState>, t: Tuning): void {
    const max = Math.max(A.maxPower(state, t), state.power);
    const pips = Array.from({ length: max }, (_, i) => el('b', i < state.power ? 'on' : ''));
    // The one-time reserve (hollowing, burned Keepsakes) never refills: it looks different.
    const once = Array.from({ length: Math.min(state.reserve, 12) }, () => el('b', 'once'));
    const wounds = Array.from({ length: t.maxWounds }, (_, i) => el('s', i < state.wounds ? 'on' : ''));
    this.status.replaceChildren(
      el('div', 'pips', [...pips, ...once]),
      ...(state.wounds > 0 ? [el('div', 'wounds', wounds)] : []),
      ...(bellRinging(state) ? [el('div', 'bell', `The dam: ${restsLeft(state) === 1 ? 'one more night' : `${restsLeft(state)} nights`}`)] : []),
    );
    this.status.setAttribute('aria-label', `Power ${state.power} of ${max}${state.reserve ? `, and ${state.reserve} once` : ''}. Wounds ${state.wounds} of ${t.maxWounds}.`);
  }

  say(text: string, ms = 4500): void {
    this.line.textContent = text;
    this.lineLeft = ms / 1000;
  }

  announce(title: string, text: string): void {
    // A quest that ends before its start has been shown: only the end is news.
    const about = title.slice(title.indexOf(': '));
    const old = this.waiting.findIndex((n) => n.title.endsWith(about));
    if (old >= 0) this.waiting.splice(old, 1);
    this.waiting.push({ title, text });
  }

  /** Another game begins: what was said in the last one is over. */
  clear(): void {
    this.waiting.length = 0;
    this.lineLeft = this.newsLeft = this.nameLeft = 0;
  }

  /** Where she is, for a moment. */
  whereabouts(name: string): void {
    this.name.textContent = name;
    this.nameLeft = 3;
  }

  /** One moment. `quiet`: something else has the screen. */
  update(dt: number, action: string | null, quiet: boolean): void {
    this.root.classList.toggle('quiet', quiet);
    this.act.hidden = action === null || quiet;
    if (action !== null && this.act.textContent !== action) this.act.textContent = action;
    if (quiet) return;
    this.newsLeft -= dt;
    if (this.newsLeft < -0.6 && this.waiting.length > 0) {
      const { title, text } = this.waiting.shift()!;
      this.news.replaceChildren(el('strong', '', title), el('span', '', text));
      this.newsLeft = this.waiting.length > 0 ? NEWS * 0.6 : NEWS;
    }
    this.news.classList.toggle('on', this.newsLeft > 0);
    // One thing at a time at the top of the screen.
    if (this.newsLeft <= 0) this.nameLeft -= dt;
    this.name.classList.toggle('on', this.nameLeft > 0 && this.newsLeft <= 0);
    this.lineLeft -= dt;
    this.line.classList.toggle('on', this.lineLeft > 0);
  }

  ask(title: string, text: string, choices: Choice[]): void {
    const buttons = choices.map((c) => {
      const b = el('button', c.main ? 'main' : '', c.label) as HTMLButtonElement;
      b.type = 'button';
      b.addEventListener('click', () => {
        this.card.hidden = true;
        c.run();
      });
      return b;
    });
    this.card.replaceChildren(el('div', 'box', [...(title ? [el('h1', '', title)] : []), ...text.split('\n').map((p) => el('p', '', p)), el('div', 'choices', buttons)]));
    this.card.hidden = false;
    buttons[0]?.focus({ preventScroll: true });
  }
}

function el(tag: string, className: string, content: string | Node[] = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (typeof content === 'string') node.textContent = content;
  else node.append(...content);
  return node;
}
