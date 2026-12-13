import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, ROCK, SAND } from './colors';

/** One body across the first bed, then one on each side of the safe island in the second. */
export const pinsAndNeedles: Level = {
  id: 2, name: 'Pins and Needles', time: 'morning', minBodies: 3, target: 3,
  lands: [
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -5, z1: 8, side: SAND, cap: MINT },
    { x0: -5, x1: 5, y0: DEEP, y1: -0.7, z0: -13.5, z1: -5, side: ROCK, cap: ROCK },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -23, z1: -13.5, side: LILAC, cap: PINK },
    { x0: -5, x1: 5, y0: DEEP, y1: -0.7, z0: -39, z1: -23, side: ROCK, cap: ROCK },
    { x0: -1.6, x1: 1.6, y0: DEEP, y1: 0, z0: -32, z1: -30, side: LILAC, cap: PINK },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -52, z1: -39, side: SAND, cap: MINT },
  ],
  walls: [],
  spikes: [
    { x0: -5, x1: 5, y0: -3, y1: 0, z0: -13.5, z1: -5 },
    { x0: -5, x1: 5, y0: -3, y1: 0, z0: -30, z1: -23 },
    { x0: -5, x1: -1.6, y0: -3, y1: 0, z0: -32, z1: -30 },
    { x0: 1.6, x1: 5, y0: -3, y1: 0, z0: -32, z1: -30 },
    { x0: -5, x1: 5, y0: -3, y1: 0, z0: -39, z1: -32 },
  ],
  buttons: [], gates: [],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -15.6 }],
  beacon: { x: 0, y: 0, z: -46 },
  tips: [
    { spot: 0, before: 'Too many spikes to jump. Somebody has to go first.', after: 'That’s a safe place to land now.' },
    { spot: 1, before: 'An even longer one, with a safe spot in the middle.', after: 'Look for the next gap that’s too long to jump.' },
  ],
  trees: [[-4.2, 0, 4, 1], [4.2, 0, 1, 0.9], [-4.2, 0, -20, 0.8], [4.3, 0, -17, 1], [-4.2, 0, -43, 1.1], [4.2, 0, -48, 1], [-3.6, 0, -50.5, 0.8]],
};
