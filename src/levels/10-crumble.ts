import type { Level } from '../sim/types';
import { flameGate, floe, rock, ventRow } from './colors';

/** Crumbling stones and two floats; flames from both sides; crumbling stones to a tall ledge; a raft with flames on either side; a climb to a last gate of fire. */
export const crumble: Level = {
  id: 10, name: 'Crumble', world: 'lava', time: 'afternoon', needs: [2, 2, 2, 1, 3],
  lands: [
    rock(0, 8, -4), rock(0, -30.6, -37), rock(0, -37, -57, 4), rock(0, -57, -62.3), rock(5.2, -70.8, -78),
    rock(5.2, -102, -109), rock(10.4, -109, -133),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.5, -6.8), floe(1.5, -10.9), floe(-1.5, -15), floe(-1.2, -65.1), floe(1.2, -68.9)],
  jets: [
    ...flameGate(1, 0, -42), ...flameGate(-1, 0, -48), ...ventRow(0, -53, 4, 60, 75),
    ...flameGate(1, 5.2, -86, [0.5, 1.65, 2.8]), ...flameGate(-1, 5.2, -95, [0.5, 1.65, 2.8]),
    ...ventRow(10.4, -114.5, 5.5, 60, 75), ...flameGate(1, 10.4, -119.5),
  ],
  ferries: [{ id: 'raft', box: { x0: -2, x1: 2, y0: 4.6, y1: 5.2, z0: -82.2, z1: -78.2 }, by: { x: 0, y: 0, z: -19.6 }, period: 600 }],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -33 }, { x: 0, y: 0, z: -59.5 }, { x: 0, y: 5.2, z: -74 }, { x: 0, y: 5.2, z: -104.5 }],
  beacon: { x: 0, y: 10.4, z: -127 },
  tips: [
    { spot: 0, before: 'This rock crumbles as soon as you touch it. Keep moving!', after: 'The stones grow back if you wait a moment.' },
    { spot: 1, before: 'Flames from the left, then flames from the right. Each needs a shield.', after: 'Walk past close behind them, on the side away from the flame.' },
    { spot: 2, before: 'More crumbling stones, then a tall ledge. Stop in mid-air.', after: 'Quick, before it crumbles again!' },
    { spot: 3, before: 'This raft goes through fire from one side, then the other. It needs a shield in the middle.', after: 'Stand behind them, then swap sides before the second flame.' },
    { spot: 4, before: 'Climb up, run through the flames, and save somebody for the last gate.', after: 'Nearly there. Close behind the shield, then run for the beacon!' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 1, 0.9], [4.6, 0, -32, 0.9], [-4.6, 0, -35, 1], [-4.7, 0, -59, 0.9], [4.7, 5.2, -73, 1], [-4.7, 5.2, -76, 0.9], [4.7, 5.2, -107, 1], [-4.7, 5.2, -104, 0.8], [-4.6, 10.4, -123, 1], [4.6, 10.4, -124, 0.9], [-4.4, 10.4, -131, 1.2], [4.4, 10.4, -130.5, 1]],
};
