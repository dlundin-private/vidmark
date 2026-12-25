import { Howl } from 'howler';

// The recorded half of the sound: the world itself (ice, snow, wind, fire,
// water, wolves). Clips are CC0, from Freesound and Kenney; where each one came
// from is in assets/sounds/CREDITS.md. Several takes of the same sound are
// numbered, and one is picked at random.

const FILES = import.meta.glob<string>('../../assets/sounds/*.mp3', { eager: true, query: '?url', import: 'default' });

export type Loop = 'wind' | 'storm' | 'fire' | 'drone';
const LOOPS: readonly Loop[] = ['wind', 'storm', 'fire', 'drone'];

/** 'assets/sounds/step-ice-3.mp3' is a take of 'step-ice'. */
export function clipOf(path: string): string {
  return path.replace(/^.*\//, '').replace(/(-\d+)?\.mp3$/, '');
}

export class Recordings {
  private takes = new Map<string, Howl[]>();
  private last = new Map<string, Howl>();
  private loops = new Map<Loop, { howl: Howl; level: number }>();
  private started = false;

  /** Fetches everything. Called the first time sound is on, so a muted player downloads nothing. */
  load(): void {
    if (this.started) return;
    this.started = true;
    for (const [path, src] of Object.entries(FILES)) {
      const name = clipOf(path);
      const loop = LOOPS.find((l) => l === name);
      const howl = new Howl({ src: [src], loop: loop !== undefined, volume: loop ? 0 : 1 });
      if (loop) {
        this.loops.set(loop, { howl, level: 0 });
        howl.play();
      } else this.takes.set(name, [...(this.takes.get(name) ?? []), howl]);
    }
  }

  /** Plays one take. False if there is none, or none has arrived yet. */
  play(name: string, volume = 1, wobble = 0.06): boolean {
    const ready = (this.takes.get(name) ?? []).filter((h) => h.state() === 'loaded');
    if (ready.length === 0) return false;
    // Not the same take twice running, if there is a choice.
    const fresh = ready.length > 1 ? ready.filter((h) => h !== this.last.get(name)) : ready;
    const howl = fresh[Math.floor(Math.random() * fresh.length)]!;
    this.last.set(name, howl);
    const id = howl.play();
    howl.volume(volume, id);
    howl.rate(1 + (Math.random() * 2 - 1) * wobble, id);
    return true;
  }

  ready(loop: Loop): boolean {
    return this.loops.get(loop)?.howl.state() === 'loaded';
  }

  /** Moves a loop's volume a share of the way to where it should be. */
  ease(loop: Loop, to: number, share: number): void {
    const l = this.loops.get(loop);
    if (!l || l.howl.state() !== 'loaded' || Math.abs(to - l.level) < 0.002) return;
    l.level += (to - l.level) * share;
    l.howl.volume(l.level);
  }
}
