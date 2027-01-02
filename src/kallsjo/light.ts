import type { Fire, Sky } from '../look/scene';
import type { GameState } from '../state/GameState';
import { dayOf, LAST_DAY, lightLeft } from '../systems/days';
import { FLAG_RUNHEM_NIGHT } from '../systems/night';
import type { TiledMap } from '../systems/tiledMap';
import { footOf } from './place';

// What light a district lies in, and how far one sees in it. Runhem has nights;
// by day and by night it is the same map (docs/chapter-3-runhem.md).

export interface Light {
  sky: Sky;
  /** 0..1 */
  wind: number;
  /** How far one can see, in squares. */
  sight: number;
}

/** A winter afternoon, already on its way to dusk. */
const AFTERNOON: Light = { sky: [0.98, 0.95, 1.02, 0.86], wind: 0.14, sight: 16 };
/** Nothing up there to take the light away. */
const MOOR: Light = { sky: [0.96, 0.98, 1.05, 0.9], wind: 0.22, sight: 18 };
/** No wind, and no shadows. It gets darker as the parts of the day go. */
const plain = (left: number): Light => ({ sky: [1.08, 0.96, 0.82, 0.62 + 0.075 * left], wind: 0, sight: 15 + left });
/** Before the sun, the fifth morning. */
const DAWN: Light = { sky: [0.94, 0.86, 0.8, 0.74], wind: 0, sight: 17 };
/** It is always evening there, and every window has a lamp in it. */
const CITY: Light = { sky: [0.66, 0.72, 0.92, 0.44], wind: 0.04, sight: 16 };
/** Where the lamps have gone out. */
const DARK_CITY: Light = { sky: [0.48, 0.58, 0.8, 0.24], wind: 0.04, sight: 12 };
/** The sun, for the first time. */
const SPRING: Light = { sky: [1.1, 1.05, 0.93, 1], wind: 0.03, sight: 20 };
/** A moon behind cloud. The same dark as in One Night. */
const MOOR_NIGHT: Light = { sky: [0.46, 0.57, 0.73, 0], wind: 0.32, sight: 9 };

export function isNight(state: Pick<GameState, 'map' | 'flags'>): boolean {
  return state.map === 'runhem' && !!state.flags[FLAG_RUNHEM_NIGHT];
}

/** `out`: the lamps are out where she stands. */
export function lightOf(state: Pick<GameState, 'map' | 'flags'>, out = false): Light {
  if (state.map === 'kronvall') return out ? DARK_CITY : CITY;
  if (state.map === 'spring') return SPRING;
  if (state.map === 'graslatten') return dayOf(state as GameState) >= LAST_DAY ? DAWN : plain(lightLeft(state as GameState));
  return isNight(state) ? MOOR_NIGHT : state.map === 'runhem' ? MOOR : AFTERNOON;
}

/** Every fire and lit window that throws light on the ground; lanterns come and go with the map's things. */
export function firesOf(map: TiledMap): Fire[] {
  return map.objects.flatMap((o): Fire[] => {
    const { x, y, w, h } = o.footprint;
    switch (o.type) {
      case 'firepit': return [{ ...footOf(o), r: 3 }];
      case 'forge': return [{ x: x + 0.8, y: y + h + 0.3, r: 2.4 }];
      case 'longhall': return [{ x: x + w / 2, y: y + h + 0.5, r: 2.3 }];
      case 'turf-house': return [{ x: x + w * (o.id % 2 ? 0.71 : 0.29), y: y + h + 0.4, r: 0.9 }];
      case 'soup-kettle': return [{ ...footOf(o), r: 2.4 }];
      case 'bake-house': return [{ x: x + w * (o.id % 2 ? 0.71 : 0.29), y: y + h + 0.4, r: 1.8 }];
      case 'street-lamp': return [{ ...footOf(o), r: 1.45 }];
      case 'gate-pier': return [{ ...footOf(o), r: 1.45 }];
      default: return [];
    }
  });
}
