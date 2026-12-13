import type { Level } from '../sim/types';
import { fireWall, flameGate, flood, floe, lowRock, rock, ventRow } from './colors';

const wall = fireWall(0, -15.5);

/** Cannons and a wall of fire; crumbling stones and a climb; a flooding road with a flame gate; a lift; a bridge in the sky; the top. */
export const theVolcano: Level = {
  id: 12, name: 'The Volcano', world: 'lava', time: 'night', needs: [1, 2, 2, 1, 2, 3],
  lands: [
    rock(0, 8, -11), rock(0, -11, -20, 2.5), rock(0, -20, -27), rock(5.2, -35.8, -43), lowRock(4.4, -43, -64), rock(5.2, -64, -71),
    ...wall.beams, rock(12.3, -75, -82), rock(12.3, -97, -106), rock(19.4, -106, -134),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.4, -29.9), floe(1.2, -33.8)],
  ferries: [{ id: 'lift', box: { x0: -2, x1: 2, y0: 4.6, y1: 5.2, z0: -74.8, z1: -71.2 }, by: { x: 0, y: 4.4, z: 0 }, period: 420 }],
  cannons: [
    { x: -12, y: 0.55, z: -2, dir: 1, every: 72, speed: 9, range: 24 },
    { x: 12, y: 0.55, z: -7, dir: -1, every: 72, after: 36, speed: 9, range: 24 },
    { x: 12, y: 19.95, z: -119, dir: -1, every: 66, speed: 10, range: 24 },
  ],
  jets: [...wall.jets, ...flameGate(1, 4.4, -53.5), ...ventRow(19.4, -114, 5.5, 60, 80)],
  tides: [flood(4.4, -43, -64, 280)],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -23 }, { x: 0, y: 5.2, z: -39 }, { x: 0, y: 5.2, z: -66.5 }, { x: 0, y: 12.3, z: -77.5 }, { x: 0, y: 12.3, z: -100 }],
  beacon: { x: 0, y: 19.4, z: -128 },
  tips: [
    { spot: 0, before: 'The volcano! Past the cannons, then somebody has to face the fire.', after: 'Through the gap they made.' },
    { spot: 1, before: 'Crumbling stones and a tall climb. Keep your steps in mid-air.', after: 'Climb on, and go again.' },
    { spot: 2, before: 'Rising lava and a flame gate. You’ll need a shield, and somebody to stand on.', after: 'Wait on your island until the lava drains, then slip by behind the shield.' },
    { spot: 3, before: 'You know this lift. It still stops too low.', after: 'Hop on their back for the ride up.' },
    { spot: 4, before: 'A bridge across the sky, with lava a long way down.', after: 'One more stretch of bridge.' },
    { spot: 5, before: 'The very top! Three steps up, then one last dash.', after: 'The last beacon is just up there. Pass it on!' },
  ],
  trees: [[-4.6, 0, 5, 1], [4.6, 0, 2, 0.9], [4.6, 0, -22, 0.9], [-4.6, 0, -25, 1], [-4.7, 5.2, -41, 0.9], [4.7, 5.2, -38, 1], [4.7, 5.2, -68, 0.9], [-4.7, 12.3, -80, 0.9], [4.7, 12.3, -77, 1], [-4.6, 12.3, -103, 1], [4.6, 12.3, -100, 0.8], [-4.6, 19.4, -110, 1], [4.6, 19.4, -123, 0.9], [-4.4, 19.4, -132, 1.2], [4.4, 19.4, -132, 1]],
};
