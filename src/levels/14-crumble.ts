import type { Level } from '../sim/types';
import { flameGate, floe, rock, scales, ventRow } from './colors';

/** Crumbling stones and two floats; flames from both sides; crumbling stones to a tall ledge; a raft with flames on either side; a climb to a gate of fire; scales that dip into the lava, and a last flame. */
export const crumble: Level = {
  id: 14, name: 'Crumble', world: 'lava', time: 'afternoon', needs: [2, 2, 2, 1, 4, 4],
  lands: [
    rock(0, 8, -4), rock(0, -30.6, -37), rock(0, -37, -57, 4), rock(0, -57, -62.3), rock(5.2, -70.8, -78),
    rock(5.2, -102, -109), rock(12.3, -109, -133), rock(5.2, -133, -147), rock(13.6, -151.6, -176),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.5, -6.8), floe(1.5, -10.9), floe(-1.5, -15), floe(-1.2, -65.1), floe(1.2, -68.9)],
  jets: [
    ...flameGate(1, 0, -42), ...flameGate(-1, 0, -48), ...ventRow(0, -53, 4, 60, 75),
    ...flameGate(1, 5.2, -86, [0.5, 1.65, 2.8]), ...flameGate(-1, 5.2, -95, [0.5, 1.65, 2.8]),
    ...ventRow(12.3, -114.5, 5.5, 60, 75), ...flameGate(1, 12.3, -119.5), ...flameGate(-1, 13.6, -160),
  ],
  ferries: [{ id: 'raft', box: { x0: -2, x1: 2, y0: 4.6, y1: 5.2, z0: -82.2, z1: -78.2 }, by: { x: 0, y: 0, z: -19.6 }, period: 600 }],
  scales: [scales('dip', -149.2, 5.2, 3.5, 7)],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -33 }, { x: 0, y: 0, z: -59.5 }, { x: 0, y: 5.2, z: -74 }, { x: 0, y: 5.2, z: -104.5 }, { x: 0, y: 12.3, z: -127 }],
  beacon: { x: 0, y: 13.6, z: -169 },
  tips: [
    { spot: 0, before: 'This rock crumbles as soon as you touch it. Keep moving!', after: 'Stones grow back, unless a sleeper is floating there. Use them as a step!' },
    { spot: 1, before: 'Flames from the left, then flames from the right. Each needs a shield.', after: 'Walk past close behind them, on the side away from the flame.' },
    { spot: 2, before: 'More crumbling stones, then a tall ledge. Stop in mid-air.', after: 'Quick, before it crumbles again!' },
    { spot: 3, before: 'This raft goes through fire from one side, then the other. It needs a shield in the middle.', after: 'Stand behind them, then swap sides before the second flame.' },
    { spot: 4, before: 'Climb up, run through the flames, and save somebody for the last gate.', after: 'Close behind the shield, and past the flames.' },
    { spot: 5, before: 'These scales hang right over the lava. Don’t stay on the heavy side!', after: 'Load one side, ride up the other, and keep somebody for the flames.' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 1, 0.9], [4.6, 0, -32, 0.9], [-4.6, 0, -35, 1], [-4.7, 0, -59, 0.9], [4.7, 5.2, -73, 1], [-4.7, 5.2, -76, 0.9], [4.7, 5.2, -107, 1], [-4.7, 5.2, -104, 0.8], [-4.6, 12.3, -123, 1], [4.6, 12.3, -124, 0.9], [4.6, 5.2, -136, 1], [-4.6, 13.6, -154, 0.9], [-4.4, 13.6, -174, 1.2], [4.4, 13.6, -173.5, 1]],
};
