import type { Level } from '../sim/types';
import { fireWall, flameGate, flood, lowRock, rock } from './colors';

const wall = fireWall(0.8, -45);

/** A long flooding road; a wall of fire and two floats; a tall climb out of a flooding yard; a longer flooding road with a flame gate; two steps in mid-air. */
export const highTide: Level = {
  id: 15, name: 'High Tide', world: 'lava', time: 'sunset', needs: [2, 3, 3, 3, 2],
  lands: [
    rock(0.8, 8, 0), lowRock(0, 0, -34), rock(0.8, -34, -41), rock(0.8, -41, -50, 2.5), rock(0, -64.5, -71),
    ...wall.beams, lowRock(-0.6, -71, -81, 5.5), rock(6.5, -81, -88), lowRock(5.7, -88, -136), rock(6.5, -136, -143), rock(6.5, -158, -176),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  jets: [...wall.jets, ...flameGate(1, 5.7, -107, [0.5, 1.65, 2.8])],
  tides: [flood(0, 0, -34), flood(-0.6, -71, -81), flood(5.7, -88, -136, 320)],
  spots: [{ x: 0, y: 0.8, z: 5 }, { x: 0, y: 0.8, z: -37 }, { x: 0, y: 0, z: -67.5 }, { x: 0, y: 6.5, z: -84 }, { x: 0, y: 6.5, z: -139 }],
  beacon: { x: 0, y: 6.5, z: -169 },
  tips: [
    { spot: 0, before: 'The lava’s rising! Run while it’s low, and leave somebody to stand on.', after: 'Up on their back until it drains. You’ll need another island further on.' },
    { spot: 1, before: 'A wall of fire, then a lot of lava to cross.', after: 'One to block the flames, and the rest to float.' },
    { spot: 2, before: 'Climb out of this yard before it floods. You’re safe on a step.', after: 'Wait up there if you need to.' },
    { spot: 3, before: 'The longest road yet, with flames halfway. You’ll need islands and a shield.', after: 'Leave an island on each side of the flames.' },
    { spot: 4, before: 'Two good jumps, and each one stops in mid-air.', after: 'Over you go, and on to the beacon!' },
  ],
  trees: [[-4.6, 0.8, 4, 1], [4.6, 0.8, 1.2, 0.9], [4.6, 0.8, -39, 0.9], [-4.6, 0.8, -36, 1], [-4.7, 0, -68, 0.9], [4.7, 0, -66, 1], [4.7, 6.5, -86, 0.9], [-4.7, 6.5, -84, 1], [-4.7, 6.5, -141, 0.9], [4.7, 6.5, -138, 1], [-4.6, 6.5, -163, 1], [4.6, 6.5, -165, 0.9], [-4.4, 6.5, -174, 1.2], [4.4, 6.5, -173, 1]],
};
