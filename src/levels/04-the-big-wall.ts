import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, SAND } from './colors';

const land = (y1: number, z0: number, z1: number, flowers = false) =>
  ({ x0: -5.5, x1: 5.5, y0: DEEP, y1, z0, z1, side: flowers ? LILAC : SAND, cap: flowers ? PINK : MINT });

/** A wall; cannons and a gap; a lift that stops short; a bridge under fire; the biggest wall. Bodies: 2 + 1 + 1 + 2 + 3. */
export const theBigWall: Level = {
  id: 4, name: 'The Big Wall', time: 'afternoon', minBodies: 9, target: 3,
  lands: [land(0, -8, 8), land(5.2, -27, -8, true), land(5.2, -48, -37), land(12.3, -64, -52, true), land(12.3, -91, -79), land(19.4, -112, -91, true)],
  walls: [], spikes: [], buttons: [], gates: [],
  ferries: [{ id: 'lift', box: { x0: -2, x1: 2, y0: 4.6, y1: 5.2, z0: -51.8, z1: -48.2 }, by: { x: 0, y: 4.4, z: 0 }, period: 420 }],
  cannons: [
    { x: -12, y: 5.75, z: -15, dir: 1, every: 66, speed: 9, range: 24 },
    { x: 12, y: 5.75, z: -18.5, dir: -1, every: 66, after: 33, speed: 9, range: 24 },
    { x: -12, y: 5.75, z: -22, dir: 1, every: 66, speed: 9, range: 24 },
    { x: 12, y: 13.3, z: -71.5, dir: -1, every: 120, speed: 8, range: 24 },
    { x: -12, y: 19.95, z: -98, dir: 1, every: 66, speed: 10, range: 24 },
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 5.2, z: -10.8 }, { x: 0, y: 5.2, z: -39.5 }, { x: 0, y: 12.3, z: -54.5 }, { x: 0, y: 12.3, z: -81.5 }],
  beacon: { x: 0, y: 19.4, z: -105 },
  tips: [
    { spot: 0, before: 'A tall one. Jump, then press X near the top. The pale block shows where your step will go.', after: 'Climb up and do it again. You can jump up through a body from below.' },
    { spot: 1, before: 'Cannons! Time it, or let somebody block the way. Then jump out and press X in mid-air.', after: 'The sea is too far down to help here. Hang in the air instead.' },
    { spot: 2, before: 'The lift stops a little too low. It needs somebody on it.', after: 'They go up and down with it now. Climb on!' },
    { spot: 3, before: 'Too far for one. Build a bridge across the sky, and watch that cannon.', after: 'From one to the next, then stop again.' },
    { spot: 4, before: 'The biggest wall of all. Keep your steps close together.', after: 'One step at a time. You can see for miles up here.' },
  ],
  trees: [[-4.6, 0, 5, 1], [4.6, 0, 3, 0.9], [-4.7, 5.2, -12, 0.8], [4.7, 5.2, -25, 0.9], [-4.6, 5.2, -42, 1.1], [4.6, 5.2, -40, 0.9], [4.6, 12.3, -61, 1], [-4.6, 12.3, -55, 0.8], [-4.6, 12.3, -87, 1], [4.6, 12.3, -83, 0.9], [-4.6, 19.4, -101, 0.9], [4.6, 19.4, -103, 1.1], [-4.2, 19.4, -110, 1.2], [4.3, 19.4, -109, 1]],
};
