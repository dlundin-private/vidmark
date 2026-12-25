import source from './sound.ts?raw';
import credits from '../../assets/sounds/CREDITS.md?raw';
import { describe, expect, it, vi } from 'vitest';

vi.mock('howler', () => ({ Howl: class {} }));
const { clipOf } = await import('./recordings');

const files = Object.keys(import.meta.glob('../../assets/sounds/*.mp3', { query: '?url' }));

describe('recorded sound', () => {
  it('knows which takes belong together', () => {
    expect(clipOf('../../assets/sounds/step-ice-3.mp3')).toBe('step-ice');
    expect(clipOf('../../assets/sounds/wind.mp3')).toBe('wind');
  });

  it('has a file for every clip the game asks for', () => {
    const have = new Set(files.map(clipOf));
    const asked = [...source.matchAll(/\['([a-z-]+)', [\d.]+\]/g)].map((m) => m[1]!);
    expect(asked.length).toBeGreaterThan(8);
    for (const clip of [...asked, 'step-ice', 'step-snow', 'step-wood', 'wind', 'fire', 'drone']) expect(have, clip).toContain(clip);
  });

  it('credits every clip', () => {
    for (const f of files) expect(credits, f).toContain(`\`${clipOf(f)}`);
  });
});
