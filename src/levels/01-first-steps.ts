import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, SAND } from './colors';

/** One body to float on, one to stand on. */
export const firstSteps: Level = {
  id: 1, name: 'First Steps', time: 'morning', minBodies: 2, target: 3,
  lands: [
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -6, z1: 8, side: SAND, cap: MINT },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -24, z1: -14.5, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 2.9, z0: -40, z1: -24, side: LILAC, cap: PINK },
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -16.4 }],
  beacon: { x: 0, y: 2.9, z: -34 },
  tips: [
    { spot: 0, before: 'Arrow keys to move, space to jump. The far side looks a bit far. Go on, jump!', after: 'Your body floats where you fell. Use it to get across!' },
    { spot: 1, before: 'Too high to jump? Press X to stop right there and become a step.', after: 'Now jump on yourself, then run to the beacon.' },
  ],
  trees: [[-4.2, 0, 5, 1], [4.1, 0, 2, 0.8], [-4, 0, -20, 0.9], [4.2, 0, -16, 1.1], [4.6, 2.9, -27, 0.8], [-4.6, 2.9, -30, 1.1], [-4.4, 2.9, -38, 1], [4.5, 2.9, -37, 1.2]],
};
