import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, SAND } from './colors';

/** Two steps up the wall, then one left hanging over the gap. */
export const theBigWall: Level = {
  id: 4, name: 'The Big Wall', time: 'afternoon', minBodies: 3, target: 3,
  lands: [
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -8, z1: 8, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 5.2, z0: -18, z1: -8, side: LILAC, cap: PINK },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 5.2, z0: -42, z1: -28, side: SAND, cap: MINT },
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 5.2, z: -11 }],
  beacon: { x: 0, y: 5.2, z: -35 },
  tips: [
    { spot: 0, before: 'A tall one. Jump, then press X near the top. The pale block shows where your step will go.', after: 'Climb up and do it again. You can jump up through a body from below.' },
    { spot: 1, before: 'The sea is too far down to help here. Jump out, then press X in mid-air.', after: 'There’s somewhere to land now.' },
  ],
  trees: [[-4.6, 0, 5, 1], [4.6, 0, 3, 0.9], [-4.7, 5.2, -15, 0.9], [4.7, 5.2, -10, 0.8], [-4.6, 5.2, -33, 1.1], [4.6, 5.2, -31, 0.9], [-4.2, 5.2, -40, 1], [4.3, 5.2, -39.5, 1.2]],
};
