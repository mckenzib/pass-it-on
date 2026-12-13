import type { Level } from '../sim/types';
import { DEEP, LILAC, MINT, PINK, SAND, SKY } from './colors';

/** A wall with one opening. It reaches past the land on both sides, so nobody can hop round the end. */
const wall = (z0: number, y1: number, gap: number) => [
  { x0: -9, x1: gap - 1.3, y0: DEEP, y1, z0, z1: z0 + 1, color: SKY },
  { x0: gap + 1.3, x1: 9, y0: DEEP, y1, z0, z1: z0 + 1, color: SKY },
];
const gate = (button: string, z0: number, y1: number, gap: number) => ({ button, x0: gap - 1.3, x1: gap + 1.3, y0: 0, y1, z0: z0 + 0.2, z1: z0 + 0.8 });

/** One gate; two gates with one button on a ledge; a raft to a button on an island; a button up a pillar;
 *  then a raft with somebody on it for a step. Bodies: 1 + 3 + 1 + 3 + 1. */
export const holdTheDoor: Level = {
  id: 3, name: 'Hold the Door', time: 'afternoon', minBodies: 9, target: 3,
  lands: [
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -9, z1: 8, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -32, z1: -9, side: LILAC, cap: PINK },
    { x0: 1.5, x1: 5.5, y0: DEEP, y1: 2.9, z0: -20, z1: -15.5, side: LILAC, cap: PINK },
    { x0: -5.5, x1: 3, y0: DEEP, y1: 0, z0: -53, z1: -32, side: SAND, cap: MINT },
    { x0: 14.6, x1: 18.6, y0: DEEP, y1: 0, z0: -42, z1: -38, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -77, z1: -53, side: LILAC, cap: PINK },
    { x0: 1.5, x1: 5.5, y0: DEEP, y1: 5.2, z0: -68, z1: -64, side: LILAC, cap: PINK },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0: -91, z1: -77, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: 2.9, z0: -125, z1: -105, side: LILAC, cap: PINK },
  ],
  walls: [...wall(-9, 5, 1.5), ...wall(-27.5, 7, -1.5), ...wall(-32, 7, 1.5), ...wall(-53, 7, -1.5), ...wall(-77, 7, 0)],
  spikes: [],
  buttons: [
    { id: 'a', x: -3.2, y: 0, z: -3 }, { id: 'b', x: -3.6, y: 0, z: -19 }, { id: 'c', x: 3.9, y: 2.9, z: -17.8 },
    { id: 'd', x: 16.8, y: 0, z: -40 }, { id: 'e', x: 3.5, y: 5.2, z: -66 },
  ],
  gates: [gate('a', -9, 5, 1.5), gate('b', -27.5, 7, -1.5), gate('c', -32, 7, 1.5), gate('d', -53, 7, -1.5), gate('e', -77, 7, 0)],
  ferries: [
    { id: 'side', box: { x0: 3.2, x1: 6.4, y0: -0.5, y1: 0, z0: -41.6, z1: -38.4 }, by: { x: 8, y: 0, z: 0 }, period: 480 },
    { id: 'last', box: { x0: -1.6, x1: 1.6, y0: -0.5, y1: 0, z0: -94.4, z1: -91.2 }, by: { x: 0, y: 0, z: -10.4 }, period: 560 },
  ],
  cannons: [
    { x: -12, y: 0.55, z: -60, dir: 1, every: 80, speed: 8, range: 24 },
    { x: -12, y: 3.45, z: -110.5, dir: 1, every: 80, speed: 9, range: 24 },
    { x: 12, y: 3.45, z: -113.5, dir: -1, every: 80, after: 40, speed: 9, range: 24 },
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -11.5 }, { x: 0, y: 0, z: -34.5 }, { x: 0, y: 0, z: -55.5 }, { x: 0, y: 0, z: -80 }],
  beacon: { x: 0, y: 2.9, z: -119 },
  tips: [
    { spot: 0, before: 'The gold gate is only open while someone is on the red button. Press X to stay there.', after: 'Thanks for holding that. Through the gate!' },
    { spot: 1, before: 'Two gates, two buttons. One button is up on the ledge.', after: 'Follow the dots to see which gate is open.' },
    { spot: 2, before: 'This button is on its own little island. Catch the raft on the right.', after: 'Somebody has to ride over there and stay.' },
    { spot: 3, before: 'Mind the cannon! The last button is at the top of the tall block.', after: 'A body stops cannonballs too. Two steps up, and one to stay.' },
    { spot: 4, before: 'The raft goes to a ledge that’s too high. What if somebody stayed on the raft?', after: 'Catch the raft again and climb on their back.' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 1, 0.9], [4.7, 0, -12, 0.8], [-4.8, 0, -13, 0.9], [4.7, 0, -24, 0.9], [-4.6, 0, -37, 1.1], [-4.6, 0, -47, 0.9], [-4.7, 0, -58, 1], [-4.7, 0, -71, 0.8], [4.7, 0, -73, 0.9], [-4.6, 0, -81, 1.1], [4.6, 0, -88, 1], [-4.6, 2.9, -108, 0.9], [4.6, 2.9, -116, 1.1], [-4.5, 2.9, -122, 1.2]],
};
