import { Howler } from 'howler';
import { Recordings } from './recordings';

// All the game's sound. The world is recorded (recordings.ts, played with
// Howler); magic is synthesised here with Web Audio, so that it never sounds
// like anything in the world. Until a recording has arrived, or if it can't be
// fetched, its synthesised stand-in plays instead.

export type Surface = 'snow' | 'ice' | 'wood' | 'grass';

export type Effect =
  /** Thin ice complaining under someone's weight. */
  | 'creak'
  | 'crack'
  /** The whole lake, a long way off. */
  | 'groan'
  | 'splash'
  | 'strengthen'
  | 'weaken'
  | 'push'
  | 'mend'
  | 'hit'
  | 'bite'
  | 'howl'
  | 'hollow'
  | 'burn'
  | 'chime'
  | 'echo'
  | 'fall';

/** Recordings that say it all by themselves: name and loudness. */
const RECORDED: Partial<Record<Effect, readonly [clip: string, volume: number][]>> = {
  creak: [['creak', 0.5]],
  crack: [['crack', 0.8], ['break', 0.6]],
  groan: [['groan', 1]],
  splash: [['splash', 0.8]],
  hit: [['hit', 0.7]],
  bite: [['bite', 0.7]],
  howl: [['howl', 0.5]],
};

/** Something of the world in a spell: played under the synthesised sound, not instead of it. */
const UNDER: Partial<Record<Effect, readonly [clip: string, volume: number]>> = {
  strengthen: ['creak', 0.7],
  weaken: ['crack', 0.45],
  push: ['push', 0.6],
  mend: ['mend', 0.6],
  burn: ['burn', 0.8],
};

const VOLUME = 0.8;
const MUTE_KEY = 'vidmark.sound.muted';

class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private fire: GainNode | null = null;
  private drone: GainNode | null = null;
  private muted = readMuted();
  private open = 0.25;
  private near = 0;
  /** Gusts: the storm swells and drops by itself, never twice the same. */
  private gust = 1;
  private gustTo = 1;
  private readonly recordings = new Recordings();
  private button: HTMLButtonElement | null = null;

  /** Browsers start audio only after a tap or key press: call from any input. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    // An audio context of its own: Howler throws its first one away when it sees
    // fit (_unlockAudio), and everything connected to it falls silent.
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : VOLUME;
    this.master.connect(ctx.destination);
    Howler.volume(VOLUME);
    Howler.mute(this.muted);
    if (!this.muted) this.recordings.load();
    this.noise = makeNoise(ctx);
    this.startWind();
    this.startDrone();
    this.startFire();
    window.setInterval(() => this.mix(), 100);
  }

  /** The mute button, top right beside the gear. */
  mountButton(): void {
    if (this.button) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sound-toggle';
    b.style.cssText =
      'position:fixed;z-index:7;top:max(8px, env(safe-area-inset-top));right:max(52px, calc(env(safe-area-inset-right) + 44px));' +
      'width:36px;height:36px;border-radius:8px;border:1px solid #4a4337;background:rgba(22,20,17,0.8);color:#e8e2d6;font:16px system-ui;cursor:pointer;';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      this.unlock();
      this.setMuted(!this.muted);
    });
    document.body.appendChild(b);
    this.button = b;
    this.renderButton();
  }

  /** `remember`: whether the choice is saved for next time (the prototype page only borrows the sound). */
  setMuted(muted: boolean, remember = true): void {
    this.muted = muted;
    try {
      if (remember) localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // Storage blocked: the setting lasts this visit only.
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : VOLUME, this.ctx.currentTime, 0.05);
      Howler.mute(muted);
      if (!muted) this.recordings.load();
    }
    this.renderButton();
  }

  /** How windy it sounds: out on the open ice it blows harder. */
  setExposure(open: number): void {
    this.open = open;
  }

  /** 0..1: how close the village fire is. */
  setFireNearness(near: number): void {
    this.near = near;
  }

  /** Ten times a second: wind, fire and music glide to where they should be. */
  private mix(): void {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const r = this.recordings;
    this.wind?.gain.gain.setTargetAtTime(r.ready('wind') ? 0 : 0.05 + 0.07 * this.open, t, 1);
    this.fire?.gain.setTargetAtTime(r.ready('fire') ? 0 : 0.12 * this.near, t, 0.4);
    this.drone?.gain.setTargetAtTime(r.ready('drone') ? 0 : 0.025, t, 2);
    // Two stretches of the same wind: a low one that is always there, and hard gusts that come with the storm.
    if (Math.random() < 0.025) this.gustTo = 0.45 + Math.random() * 0.75;
    this.gust += (this.gustTo - this.gust) * 0.06;
    const storm = Math.max(0, (this.open - 0.4) / 0.6);
    r.ease('wind', 0.2 + 0.25 * this.open, 0.08);
    r.ease('storm', 0.75 * storm * this.gust, 0.12);
    r.ease('fire', 0.9 * this.near * this.near, 0.22);
    // The music is under everything, and hardly there.
    r.ease('drone', 0.22, 0.03);
  }

  step(surface: Surface): void {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    if (this.recordings.play(`step-${surface}`, surface === 'ice' ? 0.4 : 0.45, 0.1)) return;
    const t = ctx.currentTime;
    if (surface === 'wood') {
      this.tone(140 + Math.random() * 30, 0.06, 'triangle', 0.12, t);
      this.burst(t, 0.05, 900, 4, 0.05);
    } else if (surface === 'ice') {
      this.burst(t, 0.07, 3200 + Math.random() * 800, 6, 0.06);
      this.tone(1800 + Math.random() * 300, 0.04, 'sine', 0.015, t);
    } else if (surface === 'grass') {
      this.burst(t, 0.09, 480 + Math.random() * 120, 1.2, 0.05);
    } else {
      // Snow: a soft crunch.
      this.burst(t, 0.12, 1400 + Math.random() * 400, 1.2, 0.09);
    }
  }

  play(effect: Effect): void {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const takes = RECORDED[effect];
    if (takes) {
      const [clip, volume] = takes[Math.floor(Math.random() * takes.length)]!;
      if (this.recordings.play(clip, volume)) return;
    }
    const under = UNDER[effect];
    if (under) this.recordings.play(...under);
    const t = ctx.currentTime;
    switch (effect) {
      case 'creak':
        this.step('ice');
        break;
      case 'crack':
      case 'groan':
        for (let i = 0; i < 4; i++) this.burst(t + i * 0.035 + Math.random() * 0.02, 0.05, 2500 - i * 300, 8, 0.25);
        this.tone(90, 0.5, 'sine', 0.2, t, 45);
        break;
      case 'splash':
        this.burst(t + 0.1, 0.6, 700, 0.8, 0.25);
        this.tone(220, 0.25, 'sine', 0.05, t + 0.1, 80);
        break;
      case 'strengthen':
        this.chord([196, 293.7, 392], 1.1, 'sine', 0.06, t);
        this.burst(t, 0.4, 5000, 3, 0.02);
        break;
      case 'weaken':
        this.chord([207.7, 220], 0.9, 'triangle', 0.05, t, -40);
        this.burst(t + 0.2, 0.1, 2200, 7, 0.08);
        break;
      case 'push':
        this.burst(t, 0.5, 300, 0.7, 0.18, 120);
        this.tone(70, 0.4, 'sine', 0.12, t);
        break;
      case 'mend':
        this.chord([261.6, 329.6, 392, 523.3], 1.2, 'sine', 0.05, t, 0, 0.07);
        break;
      case 'hit':
        this.tone(110, 0.2, 'square', 0.08, t, 50);
        this.burst(t, 0.15, 600, 1, 0.2);
        break;
      case 'bite':
        this.burst(t, 0.08, 1800, 2, 0.3);
        this.tone(160, 0.15, 'sawtooth', 0.06, t, 90);
        break;
      case 'howl':
        this.glide([300, 520, 470, 380], 2.4, 0.05, t);
        this.glide([240, 430, 400], 2.0, 0.03, t + 0.6);
        break;
      case 'hollow':
        // A low swell that swallows itself: everything, at once.
        this.chord([55, 82.4, 110, 164.8], 2.6, 'sine', 0.09, t, 0, 0, true);
        this.burst(t, 2.0, 400, 0.5, 0.08);
        break;
      case 'burn':
        this.burst(t, 1.2, 1200, 0.6, 0.14, -800);
        this.tone(440, 1.0, 'sine', 0.03, t, -300);
        break;
      case 'chime':
        this.chord([523.3, 659.3, 784], 1.6, 'sine', 0.035, t, 0, 0.12);
        break;
      case 'echo':
        this.burst(t, 1.4, 900, 12, 0.05);
        this.tone(311, 1.2, 'sine', 0.015, t, -20);
        break;
      case 'fall':
        this.chord([65.4, 77.8, 98], 3.5, 'sine', 0.1, t, -20, 0, true);
        break;
    }
  }

  // --- Building blocks --------------------------------------------------------------

  private out(): AudioNode {
    return this.master!;
  }

  /** Filtered noise, for crunches, cracks, splashes and breath. */
  private burst(at: number, dur: number, freq: number, q: number, vol: number, sweep = 0): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, at);
    if (sweep) f.frequency.linearRampToValueAtTime(Math.max(60, freq + sweep), at + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.01, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(this.out());
    src.start(at, Math.random() * 1.5, dur + 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, at: number, slide = 0): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slide) o.frequency.linearRampToValueAtTime(Math.max(20, freq + slide), at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(this.out());
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  /** Several tones; `spread` staggers them like an arpeggio; `swell` fades in slowly. */
  private chord(freqs: number[], dur: number, type: OscillatorType, vol: number, at: number, slide = 0, spread = 0, swell = false): void {
    const ctx = this.ctx!;
    freqs.forEach((freq, i) => {
      const start = at + i * spread;
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq, start);
      if (slide) o.frequency.linearRampToValueAtTime(freq + slide, start + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + (swell ? dur * 0.45 : 0.02));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(this.out());
      o.start(start);
      o.stop(start + dur + 0.05);
    });
  }

  /** A voice sliding through pitches: the wolves. */
  private glide(freqs: number[], dur: number, vol: number, at: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    const step = dur / (freqs.length - 1);
    freqs.forEach((f, i) => (i === 0 ? o.frequency.setValueAtTime(f, at) : o.frequency.linearRampToValueAtTime(f, at + i * step)));
    const vib = ctx.createOscillator();
    vib.frequency.value = 5;
    const vibGain = ctx.createGain();
    vibGain.gain.value = 6;
    vib.connect(vibGain).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(this.out());
    o.start(at);
    vib.start(at);
    o.stop(at + dur + 0.05);
    vib.stop(at + dur + 0.05);
  }

  private startWind(): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 0.6;
    // Gusts: a slow wobble on the filter.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain).connect(filter.frequency);
    const gain = ctx.createGain();
    gain.gain.value = 0.07;
    src.connect(filter).connect(gain).connect(this.out());
    src.start();
    lfo.start();
    this.wind = { gain, filter };
  }

  /** Music, for now: two low, slightly detuned notes that change every half minute or so. */
  private startDrone(): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.value = 0.025;
    this.drone = g;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    g.connect(filter).connect(this.out());
    const notes = [
      [73.4, 110],
      [65.4, 98],
      [58.3, 87.3],
      [73.4, 116.5],
    ];
    const oscs = [0, 1].map((i) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = notes[0]![i]!;
      o.detune.value = i === 0 ? -6 : 7;
      o.connect(g);
      o.start();
      return o;
    });
    let n = 0;
    window.setInterval(() => {
      n = (n + 1) % notes.length;
      oscs.forEach((o, i) => o.frequency.setTargetAtTime(notes[n]![i]!, ctx.currentTime, 4));
    }, 28000);
  }

  /** The village fire's crackle, loud only when Signe is close to it. */
  private startFire(): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2500;
    const crackle = ctx.createGain();
    crackle.gain.value = 0;
    // Pops: a fast random-ish flicker on the gain.
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.5;
    const level = ctx.createGain();
    level.gain.value = 0;
    lfo.connect(lfoGain).connect(crackle.gain);
    src.connect(f).connect(crackle).connect(level).connect(this.out());
    src.start();
    lfo.start();
    this.fire = level;
  }

  private renderButton(): void {
    if (!this.button) return;
    this.button.textContent = this.muted ? '🔇' : '🔊';
    this.button.title = this.muted ? 'Sound off' : 'Sound on';
    this.button.setAttribute('aria-label', this.muted ? 'Turn sound on' : 'Turn sound off');
  }
}

function makeNoise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Sound starts muted for now (Daniel); the speaker button turns it on, and that choice is remembered. */
function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) !== '0';
  } catch {
    return true;
  }
}

/** The one sound system, page-wide. */
export const sound = new Sound();
