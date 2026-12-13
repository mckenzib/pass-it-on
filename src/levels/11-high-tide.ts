import type { Level } from '../sim/types';
import { fireWall, flood, lowRock, rock } from './colors';

const wall = fireWall(0.8, -36);

/** A flooding road; a wall of fire and a float; a climb out of a flooding yard; a very long flooding road; a leap. */
export const highTide: Level = {
  id: 11, name: 'High Tide', world: 'lava', time: 'sunset', needs: [1, 2, 2, 2, 1],
  lands: [
    rock(0.8, 8, 0), lowRock(0, 0, -25), rock(0.8, -25, -32), rock(0.8, -32, -41, 2.5), rock(0, -49.5, -56),
    ...wall.beams, lowRock(-0.6, -56, -66, 5.5), rock(4.6, -66, -73), lowRock(3.8, -73, -107), rock(4.6, -107, -114), rock(4.6, -124, -142),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  jets: wall.jets,
  tides: [flood(0, 0, -25, 200), flood(-0.6, -56, -66), flood(3.8, -73, -107)],
  spots: [{ x: 0, y: 0.8, z: 5 }, { x: 0, y: 0.8, z: -28 }, { x: 0, y: 0, z: -52.5 }, { x: 0, y: 4.6, z: -69 }, { x: 0, y: 4.6, z: -110 }],
  beacon: { x: 0, y: 4.6, z: -135 },
  tips: [
    { spot: 0, before: 'The lava’s rising! Run while it’s low, and leave somebody to stand on.', after: 'Up on their back until it drains.' },
    { spot: 1, before: 'A wall of fire, then lava to cross.', after: 'One to block the flames, and one to float.' },
    { spot: 2, before: 'Climb out of this yard before it floods. You’re safe on a step.', after: 'Wait up there if you need to.' },
    { spot: 3, before: 'The longest road yet. You’ll need more than one island.', after: 'From one back to the next, whenever the lava’s low.' },
    { spot: 4, before: 'One good jump, and stop in mid-air.', after: 'Over you go, and on to the beacon!' },
  ],
  trees: [[-4.6, 0.8, 4, 1], [4.6, 0.8, 1.2, 0.9], [4.6, 0.8, -30, 0.9], [-4.6, 0.8, -27, 1], [-4.7, 0, -53, 0.9], [4.7, 0, -51, 1], [4.7, 4.6, -71, 0.9], [-4.7, 4.6, -69, 1], [-4.7, 4.6, -112, 0.9], [4.7, 4.6, -109, 1], [-4.6, 4.6, -129, 1], [4.6, 4.6, -131, 0.9], [-4.4, 4.6, -140, 1.2], [4.4, 4.6, -139, 1]],
};
