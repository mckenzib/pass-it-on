import type { Level } from '../sim/types';
import { flameGate, floe, rock, ventRow } from './colors';

/** Crumbling stones and a float; a flame gate; crumbling stones to a ledge; a raft through the flames; a climb. */
export const crumble: Level = {
  id: 10, name: 'Crumble', world: 'lava', time: 'afternoon', needs: [1, 1, 1, 1, 2],
  lands: [
    rock(0, 8, -4), rock(0, -24.5, -31), rock(0, -31, -45, 4), rock(0, -45, -50.3), rock(2.9, -58.8, -66),
    rock(2.9, -85, -92), rock(8.1, -92, -112),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.5, -6.8), floe(1.5, -10.9), floe(-1.5, -15), floe(-1.2, -53.1), floe(1.2, -56.9)],
  jets: [...flameGate(1, 0, -36), ...ventRow(0, -41, 4, 60, 75), ...flameGate(1, 2.9, -76, [0.5, 1.65, 2.8]), ...ventRow(8.1, -98, 5.5, 60, 75)],
  ferries: [{ id: 'raft', box: { x0: -2, x1: 2, y0: 2.3, y1: 2.9, z0: -70.2, z1: -66.2 }, by: { x: 0, y: 0, z: -14.6 }, period: 480 }],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -27 }, { x: 0, y: 0, z: -47.5 }, { x: 0, y: 2.9, z: -62 }, { x: 0, y: 2.9, z: -87.5 }],
  beacon: { x: 0, y: 8.1, z: -105 },
  tips: [
    { spot: 0, before: 'This rock crumbles as soon as you touch it. Keep moving!', after: 'The stones grow back if you wait a moment.' },
    { spot: 1, before: 'Flames right across the path. Somebody has to be the shield.', after: 'Walk past close behind them, on the side away from the flame.' },
    { spot: 2, before: 'More crumbling stones, then a ledge. Stop in mid-air.', after: 'Quick, before it crumbles again!' },
    { spot: 3, before: 'This raft goes right through the fire. It needs a shield too. Which side is the flame on?', after: 'Stand close behind them and stay there.' },
    { spot: 4, before: 'Up, and then one last row of flames.', after: 'Wait for the gap, then run for the beacon!' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 1, 0.9], [4.6, 0, -26, 0.9], [-4.6, 0, -29, 1], [-4.7, 0, -47, 0.9], [4.7, 2.9, -61, 1], [-4.7, 2.9, -64, 0.9], [4.7, 2.9, -90, 1], [-4.7, 2.9, -87, 0.8], [-4.6, 8.1, -101, 1], [4.6, 8.1, -102, 0.9], [-4.4, 8.1, -110, 1.2], [4.4, 8.1, -109.5, 1]],
};
