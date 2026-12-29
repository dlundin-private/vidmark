import type { Fire, Sky } from '../look/scene';
import type { GameState } from '../state/GameState';
import type { TiledMap } from '../systems/tiledMap';
import { footOf } from './place';

// What light a district lies in, and how far one sees in it. Runhem has nights;
// by day and by night it is the same map (docs/chapter-3-runhem.md).

/** Set while it is night in Runhem. */
export const FLAG_RUNHEM_NIGHT = 'runhem_night';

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
/** A moon behind cloud. The same dark as in One Night. */
const MOOR_NIGHT: Light = { sky: [0.46, 0.57, 0.73, 0], wind: 0.32, sight: 9 };

export function isNight(state: Pick<GameState, 'map' | 'flags'>): boolean {
  return state.map === 'runhem' && !!state.flags[FLAG_RUNHEM_NIGHT];
}

export function lightOf(state: Pick<GameState, 'map' | 'flags'>): Light {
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
      default: return [];
    }
  });
}
