/**
 * Speech bubbles over people's heads (meetings between villagers), and the
 * death screen. HTML over the game, like the dialogue box, so text stays
 * readable on phones.
 */

export interface BubbleLine {
  /** Who says it (a person id), and the text. */
  who: string;
  text: string;
}

/** Plays a meeting's lines one after another above the speakers. */
export class SpeechBubbles {
  private readonly root: HTMLDivElement;
  private queue: BubbleLine[] = [];
  private current: { line: BubbleLine; el: HTMLDivElement; until: number } | null = null;
  private clock = 0;

  constructor(private readonly msPerLine: number) {
    this.root = document.createElement('div');
    this.root.className = 'bubbles';
    document.body.appendChild(this.root);
  }

  /** Queues a meeting; returns how long it will take in ms. */
  play(lines: BubbleLine[]): number {
    this.queue.push(...lines);
    return (this.queue.length + (this.current ? 1 : 0)) * this.msPerLine;
  }

  clear(): void {
    this.queue = [];
    this.current?.el.remove();
    this.current = null;
  }

  /**
   * Advances time and moves the bubble to its speaker. `screenPos` gives the
   * CSS-pixel point above a person's head, or null if they are off screen.
   */
  update(deltaMs: number, screenPos: (who: string) => { x: number; y: number } | null, hidden: boolean): void {
    this.clock += deltaMs;
    if (this.current && this.clock >= this.current.until) {
      this.current.el.remove();
      this.current = null;
    }
    if (!this.current && this.queue.length > 0) {
      const line = this.queue.shift()!;
      const el = document.createElement('div');
      el.className = 'bubble';
      el.textContent = line.text;
      this.root.appendChild(el);
      this.current = { line, el, until: this.clock + this.msPerLine };
    }
    if (!this.current) return;
    const p = hidden ? null : screenPos(this.current.line.who);
    this.current.el.hidden = !p;
    if (p) this.current.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
  }
}

/** The death screen: lines from the "death" knot, then a way back to the last rest. */
export class DeathScreen {
  private readonly root: HTMLDivElement;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'death';
    this.root.hidden = true;
    document.body.appendChild(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** Shows the lines one by one, then the button. */
  show(lines: string[], onContinue: () => void): void {
    const box = document.createElement('div');
    box.className = 'death-box';
    lines.forEach((text, i) => {
      const p = document.createElement('p');
      p.textContent = text;
      p.style.animationDelay = `${i * 1.6}s`;
      box.appendChild(p);
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Remember it again';
    button.style.animationDelay = `${lines.length * 1.6}s`;
    button.addEventListener('click', () => {
      this.root.hidden = true;
      this.root.replaceChildren();
      onContinue();
    });
    box.appendChild(button);
    this.root.replaceChildren(box);
    this.root.hidden = false;
  }
}
