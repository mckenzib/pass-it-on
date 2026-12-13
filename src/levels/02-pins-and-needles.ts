import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, ROCK, SAND } from './colors';

/** A flat bed of spikes the full width of the path, level with land at height y. */
const bed = (y: number, z0: number, z1: number) => ({ x0: -5, x1: 5, y0: y - 3, y1: y, z0, z1 });
const floor = (y: number, z0: number, z1: number) => ({ x0: -5, x1: 5, y0: DEEP, y1: y - 0.7, z0, z1, side: ROCK, cap: ROCK });

/** Short bed, long bed with a safe spot, spiky moat and two beams, a bed with no safe spot, then a leap and a raft. Bodies: 1 + 2 + 1 + 2 + 1. */
export const pinsAndNeedles: Level = {
  id: 2, name: 'Pins and Needles', time: 'morning', minBodies: 7, target: 3,
  lands: [
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -5, z1: 8, side: SAND, cap: MINT },
    floor(0, -13.5, -5),
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -23, z1: -13.5, side: LILAC, cap: PINK },
    floor(0, -39, -23),
    { x0: -1.6, x1: 1.6, y0: DEEP, y1: 0, z0: -32, z1: -30, side: LILAC, cap: PINK },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -46, z1: -39, side: SAND, cap: MINT },
    floor(0, -50, -46),
    { x0: -5, x1: 5, y0: DEEP, y1: 2.9, z0: -57, z1: -50, side: LILAC, cap: PINK },
    floor(2.9, -71, -57),
    { x0: -3.2, x1: -1.4, y0: DEEP, y1: 2.9, z0: -64.5, z1: -57, side: LILAC, cap: PINK },
    { x0: 1.4, x1: 3.2, y0: DEEP, y1: 2.9, z0: -71, z1: -63.5, side: LILAC, cap: PINK },
    { x0: -5, x1: 5, y0: DEEP, y1: 2.9, z0: -78.5, z1: -71, side: LILAC, cap: PINK },
    floor(2.9, -93, -78.5),
    { x0: -5, x1: 5, y0: DEEP, y1: 2.9, z0: -101, z1: -93, side: LILAC, cap: PINK },
    { x0: -4, x1: 4, y0: DEEP, y1: 0, z0: -118, z1: -111, side: SAND, cap: MINT },
    { x0: -5, x1: 5, y0: DEEP, y1: 0, z0: -147, z1: -132, side: SAND, cap: MINT },
  ],
  walls: [],
  spikes: [
    bed(0, -13.5, -5),
    bed(0, -30, -23), { ...bed(0, -32, -30), x1: -1.6 }, { ...bed(0, -32, -30), x0: 1.6 }, bed(0, -39, -32),
    bed(0, -50, -46),
    { ...bed(2.9, -64.5, -57), x1: -3.2 }, { ...bed(2.9, -63.5, -57), x0: -1.4 },
    { ...bed(2.9, -71, -64.5), x1: 1.4 }, { ...bed(2.9, -71, -63.5), x0: 3.2 },
    bed(2.9, -93, -78.5),
  ],
  buttons: [], gates: [],
  ferries: [{ id: 'raft', box: { x0: -1.6, x1: 1.6, y0: -0.5, y1: 0, z0: -121.5, z1: -118.3 }, by: { x: 0, y: 0, z: -10.2 }, period: 560 }],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -15.6 }, { x: 0, y: 0, z: -41 }, { x: 0, y: 2.9, z: -73 }, { x: 0, y: 2.9, z: -95 }],
  beacon: { x: 0, y: 0, z: -141 },
  tips: [
    { spot: 0, before: 'Too many spikes to jump. Somebody has to go first.', after: 'That’s a safe place to land now.' },
    { spot: 1, before: 'An even longer one, with a safe spot in the middle.', after: 'Look for the next gap that’s too long to jump.' },
    { spot: 2, before: 'Spikes, then a ledge. One step in mid-air is enough, if it’s in the right place.', after: 'Up, then mind your feet on the beams.' },
    { spot: 3, before: 'No safe spot this time. You’ll have to make your own.', after: 'Every body is somewhere new to land.' },
    { spot: 4, before: 'Back over the water. Take a run at it!', after: 'Now wait for the raft and ride it to the beacon.' },
  ],
  trees: [[-4.2, 0, 4, 1], [4.2, 0, 1, 0.9], [-4.2, 0, -20, 0.8], [4.3, 0, -17, 1], [4.2, 0, -43, 0.9], [-4.2, 2.9, -53, 0.9], [4.3, 2.9, -55, 0.8], [-4.2, 2.9, -75, 1], [4.2, 2.9, -98, 1], [-4.2, 2.9, -96, 0.8], [-3.2, 0, -116, 0.8], [-4.2, 0, -136, 1.1], [4.2, 0, -139, 1], [-3.8, 0, -145, 0.9]],
};
