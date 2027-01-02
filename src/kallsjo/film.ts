import type { Beat, Picture } from '../../content/data/cinematics';
import { Hall } from './hall';
import { Pictures } from './pictures';
import { Throne } from './throne';

// A film between play: one picture at a time, filling the screen, with its
// words under it. Tap or Space for the next; Skip ends it. The words are in
// content/data/cinematics.ts, the pictures in pictures.ts.

/** Between one line and the next, in seconds. */
const PER_LINE = 2.6;
const FADE = 0.9;

export class Film {
  private readonly root = document.createElement('div');
  private readonly canvas = document.createElement('canvas');
  private readonly words = document.createElement('div');
  private readonly pictures = new Pictures();
  private readonly hall = new Hall();
  private readonly throne = new Throne();
  private beats: readonly Beat[] = [];
  private at = 0;
  private t = 0;
  private done: () => void = () => undefined;

  constructor() {
    this.root.id = 'film';
    this.root.hidden = true;
    this.root.tabIndex = -1;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.words.className = 'words';
    this.words.setAttribute('aria-live', 'polite');
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.textContent = 'Skip';
    skip.addEventListener('click', (e) => {
      e.stopPropagation();
      this.finish();
    });
    this.root.append(this.canvas, this.words, skip);
    this.root.addEventListener('click', () => this.next());
    this.root.addEventListener('keyup', (e) => e.stopPropagation());
    this.root.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.target !== skip && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        if (!e.repeat) this.next();
      }
      if (e.key === 'Escape') this.finish();
    });
    document.body.append(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** What is on the screen, for looking at it while building. */
  get picture(): Picture | undefined {
    return this.beats[this.at]?.picture;
  }

  play(beats: readonly Beat[], done: () => void): void {
    this.beats = beats;
    this.done = done;
    this.at = 0;
    this.root.hidden = false;
    this.root.focus();
    this.show();
  }

  /** All its lines at once, or the next picture when they are there. */
  next(): void {
    const lines = this.beats[this.at]?.lines.length ?? 0;
    if (this.t < (lines - 1) * PER_LINE) {
      this.t = lines * PER_LINE;
      return;
    }
    this.at++;
    if (this.at >= this.beats.length) this.finish();
    else this.show();
  }

  finish(): void {
    if (!this.isOpen) return;
    this.root.hidden = true;
    this.words.replaceChildren();
    this.done();
  }

  private show(): void {
    const { title, lines } = this.beats[this.at]!;
    this.t = 0;
    this.pictures.reset();
    const parts = [title, ...lines].flatMap((text, i) => {
      if (text === undefined) return [];
      const el = document.createElement(i ? 'p' : 'h2');
      el.textContent = text;
      el.dataset.at = String(Math.max(0, i - 1) * PER_LINE);
      el.style.opacity = '0';
      return [el];
    });
    this.words.replaceChildren(...parts);
  }

  frame(dt: number): void {
    const { picture } = this;
    if (!this.isOpen || !picture) return;
    this.t += dt;
    for (const p of this.words.children) (p as HTMLElement).style.opacity = String(Math.max(0, Math.min(1, (this.t - Number((p as HTMLElement).dataset.at) - 0.2) / 1.1)));
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(innerWidth * dpr);
    const h = Math.round(innerHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) Object.assign(this.canvas, { width: w, height: h });
    const g = this.canvas.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { hall, coat } = this.beats[this.at]!;
    this.pictures.coated = coat ?? true;
    this.pictures.beside = this.beats[this.at]!.empty ? null : !!this.beats[this.at]!.beside;
    this.pictures.field = this.beats[this.at]!.field ?? 'held';
    this.pictures.lamps = this.beats[this.at]!.lamps ?? 1;
    this.pictures.byFire = this.beats[this.at]!.fire ?? { ansgar: 'himself', guest: false };
    if (picture === 'throne') this.throne.draw(g, { speaker: null, sits: this.beats[this.at]!.sits ?? 'nobody', turned: false, ansgar: false, attended: false, coat: coat ?? true, light: this.beats[this.at]!.lamps ?? 0.5 }, innerWidth, innerHeight, dt, this.t);
    else if (picture !== 'hallLeft') this.pictures.paint(g, picture, innerWidth, innerHeight, dt, this.t);
    else if (hall) this.hall.draw(g, { ...hall, speaker: null, fire: 0.25, coat: false, shunned: false, left: true }, innerWidth, innerHeight, dt, this.t);
    const dark = 1 - Math.min(1, this.t / FADE);
    if (dark > 0) {
      g.fillStyle = `rgba(3,6,11,${dark})`;
      g.fillRect(0, 0, innerWidth, innerHeight);
    }
    const { secs } = this.beats[this.at]!;
    if (secs !== undefined && this.t > secs) this.next();
  }
}
