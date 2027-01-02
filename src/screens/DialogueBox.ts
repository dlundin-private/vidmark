import type { NpcId } from '../../content/data/npcs';
import type { DialogueRunner, DialogueStep } from '../systems/dialogue';
/**
 * The dialogue box: an HTML overlay so text stays readable at any zoom and on
 * phones. Tap, click, Space or Enter continues; choices are buttons, or the
 * number keys 1-9.
 */
export class DialogueBox {
  private readonly root: HTMLDivElement;
  private step: DialogueStep = { kind: 'end' };
  private onClose: (() => void) | null = null;
  /** What was said last: it stays while she chooses what to answer. */
  private said: HTMLElement[] = [];

  constructor(private readonly runner: DialogueRunner) {
    this.root = document.createElement('div');
    this.root.className = 'dlg';
    this.root.hidden = true;
    this.root.addEventListener('click', (e) => {
      if (this.step.kind === 'line' && !(e.target as HTMLElement).closest('button')) this.advance();
    });
    document.body.appendChild(this.root);

    // Capture phase, so the game never sees keys meant for the dialogue.
    window.addEventListener('keydown', (e) => this.onKey(e), true);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** Who said what is on the screen, if anyone did. */
  get speaker(): string | null {
    return this.step.kind === 'line' ? this.step.speaker : null;
  }

  /** Opens a conversation: a person's id, or any knot (a place Signe looks at). */
  open(who: NpcId | string, onClose: () => void): void {
    this.runner.start(who);
    this.onClose = onClose;
    this.said = [];
    this.root.hidden = false;
    this.advance();
  }

  private advance(): void {
    this.step = this.runner.next();
    if (this.step.kind === 'end') return this.close();
    this.render();
  }

  private choose(index: number): void {
    this.runner.choose(index);
    this.advance();
  }

  private close(): void {
    this.runner.stop();
    this.root.hidden = true;
    this.root.replaceChildren();
    const done = this.onClose;
    this.onClose = null;
    done?.();
  }

  private render(): void {
    const step = this.step;
    const box = document.createElement('div');
    box.className = 'dlg-box';
    if (step.kind === 'line') {
      this.said = [
        ...(step.speaker ? [el('div', 'dlg-speaker', step.speaker)] : []),
        el('p', step.speaker ? 'dlg-text' : 'dlg-text dlg-narration', step.text),
      ];
      box.append(...this.said, el('div', 'dlg-hint', '▾'));
    } else if (step.kind === 'choices') {
      const list = el('div', 'dlg-choices', '');
      step.options.forEach((option, i) => {
        const b = el('button', 'dlg-choice', '');
        b.append(el('span', 'dlg-key', `${i + 1}. `), option);
        b.type = 'button';
        // Something she can think, but not do.
        if (option.startsWith('…')) b.classList.add('dim');
        b.addEventListener('click', () => this.choose(i));
        list.append(b);
      });
      box.append(...this.said, list);
    }
    this.root.replaceChildren(box);
  }

  private onKey(e: KeyboardEvent): void {
    if (!this.isOpen) return;
    if ((e.target as HTMLElement).closest?.('.dbg-panel')) return;
    e.stopPropagation();
    e.preventDefault();
    if (e.repeat) return;
    if (this.step.kind === 'line' && (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E')) {
      this.advance();
    } else if (this.step.kind === 'choices') {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= this.step.options.length) this.choose(n - 1);
    }
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}
