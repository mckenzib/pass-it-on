import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, SAND } from './colors';

/** Float over, step up, hop down the stones, float a long way, climb to the beacon. Bodies: 1 + 1 + 2 + 2. */
export const firstSteps: Level = {
  id: 1, name: 'First Steps', time: 'morning', minBodies: 6, target: 3,
  lands: [
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -6, z1: 8, side: SAND, cap: MINT },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -24, z1: -14.5, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 2.9, z0: -34, z1: -24, side: LILAC, cap: PINK },
    { x0: -4, x1: -1, y0: DEEP, y1: 1.6, z0: -40.5, z1: -37.5, side: LILAC, cap: PINK },
    { x0: 0.6, x1: 3.6, y0: DEEP, y1: 0.6, z0: -47, z1: -44, side: LILAC, cap: PINK },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -60, z1: -50.5, side: SAND, cap: MINT },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -84, z1: -75, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 5.2, z0: -104, z1: -84, side: LILAC, cap: PINK },
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -16.4 }, { x: 0, y: 0, z: -52.5 }, { x: 0, y: 0, z: -77 }],
  beacon: { x: 0, y: 5.2, z: -97 },
  tips: [
    { spot: 0, before: 'Arrow keys to move, space to jump. The far side looks a bit far. Go on, jump!', after: 'Your body floats where you fell. Use it to get across!' },
    { spot: 1, before: 'Too high to jump? Press X to stop right there and become a step.', after: 'Up you go, then hop down the stones on the other side.' },
    { spot: 2, before: 'This water is too wide for one. Jump as far as you can.', after: 'Jump from the one who’s floating and go further.' },
    { spot: 3, before: 'Taller than one step. Jump, then press X near the top. The pale block shows where your step will go.', after: 'Climb up and do it again. You can jump up through a body from below.' },
  ],
  trees: [[-4.2, 0, 5, 1], [4.1, 0, 2, 0.8], [-4, 0, -20, 0.9], [4.2, 0, -16, 1.1], [4.6, 2.9, -27, 0.8], [-4.6, 2.9, -30, 1.1], [-4.2, 0, -56, 1], [4.2, 0, -58.5, 0.8], [4.2, 0, -78, 1], [-4.2, 0, -82, 0.8], [-4.6, 5.2, -88, 0.9], [4.6, 5.2, -91, 1.1], [-4.4, 5.2, -101, 1.2], [4.4, 5.2, -102, 1]],
};
