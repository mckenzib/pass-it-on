import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, SAND, SKY } from './colors';

/** Walls reach past the land on both sides, so nobody can hop round the end. */
const wall = (z0: number, z1: number, y1: number, gap0: number, gap1: number) => [
  { x0: -9, x1: gap0, y0: DEEP, y1, z0, z1, color: SKY },
  { x0: gap1, x1: 9, y0: DEEP, y1, z0, z1, color: SKY },
];

/** One body on the first button. Then one on the floor button, and two for the button on the ledge. */
export const holdTheDoor: Level = {
  id: 3, name: 'Hold the Door', time: 'afternoon', minBodies: 4, target: 3,
  lands: [
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -9, z1: 8, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -32, z1: -9, side: LILAC, cap: PINK },
    { x0: 1.5, x1: 5.5, y0: DEEP, y1: 2.9, z0: -20, z1: -15.5, side: LILAC, cap: PINK },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -45, z1: -32, side: SAND, cap: MINT },
  ],
  walls: [...wall(-9, -8, 5, 0.2, 2.8), ...wall(-27.5, -26.5, 7, -2.8, -0.2), ...wall(-32, -31, 7, 0.2, 2.8)],
  spikes: [],
  buttons: [{ id: 'a', x: -3.2, y: 0, z: -3 }, { id: 'b', x: -3.6, y: 0, z: -19 }, { id: 'c', x: 3.9, y: 2.9, z: -17.8 }],
  gates: [
    { button: 'a', x0: 0.2, x1: 2.8, y0: 0, y1: 5, z0: -8.8, z1: -8.2 },
    { button: 'b', x0: -2.8, x1: -0.2, y0: 0, y1: 7, z0: -27.3, z1: -26.7 },
    { button: 'c', x0: 0.2, x1: 2.8, y0: 0, y1: 7, z0: -31.8, z1: -31.2 },
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -11.5 }],
  beacon: { x: 0, y: 0, z: -40 },
  tips: [
    { spot: 0, before: 'The gold gate is only open while someone is on the red button. Press X to stay there.', after: 'Thanks for holding that. Through the gate!' },
    { spot: 1, before: 'Two gates, two buttons. One button is up on the ledge.', after: 'Follow the dots to see which gate is open.' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 1, 0.9], [4.7, 0, -12, 0.8], [-4.8, 0, -13, 0.9], [4.7, 0, -24, 0.9], [-4.6, 0, -36, 1.1], [4.6, 0, -42, 1.2], [-4.4, 0, -43, 0.9]],
};
