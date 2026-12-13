import type { Level } from '../sim/types';
import { fireWall, flood, lowRock, rock, ventRow } from './colors';

const wall = fireWall(0, -25);

/** Float over lava; plug a wall of fire; time three rows of vents and step up; a road that floods; a climb. */
export const hotFeet: Level = {
  id: 9, name: 'Hot Feet', world: 'lava', time: 'afternoon', needs: [1, 1, 1, 1, 2],
  lands: [
    rock(0, 8, -4), rock(0, -12.5, -19), rock(0, -19, -31, 2.5), rock(0, -31, -38), rock(0, -38, -54, 4),
    ...wall.beams, rock(2.9, -54, -59.5), lowRock(2.1, -59.5, -83.5), rock(2.9, -83.5, -90), rock(8.1, -90, -108),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  jets: [...wall.jets, ...ventRow(0, -41, 4, 60, 70), ...ventRow(0, -45, 4, 60, 70, 45), ...ventRow(0, -49, 4, 60, 70, 90)],
  tides: [flood(2.1, -59.5, -83.5, 200)],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -15 }, { x: 0, y: 0, z: -34 }, { x: 0, y: 2.9, z: -57 }, { x: 0, y: 2.9, z: -86 }],
  beacon: { x: 0, y: 8.1, z: -101 },
  tips: [
    { spot: 0, before: 'That’s lava! Luckily, your family turns to stone in it, and stone floats.', after: 'Mind your feet. Hop across on them.' },
    { spot: 1, before: 'A wall of fire, and it never goes out. Somebody has to block it.', after: 'Bodies don’t burn. Over you go!' },
    { spot: 2, before: 'These flames come and go. Watch for the smoke, and run through in between.', after: 'Up onto the ledge.' },
    { spot: 3, before: 'Lava floods this road, then drains away. It’s too long for one run, so leave somebody to stand on.', after: 'Wait on their back until the lava goes down again.' },
    { spot: 4, before: 'A climb, with nothing trying to cook you.', after: 'Up you go to the beacon.' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 0, 0.9], [4.6, 0, -14, 0.8], [-4.7, 0, -33, 1], [4.7, 0, -36, 0.9], [4.7, 2.9, -58.4, 1], [-4.7, 2.9, -56, 0.8], [-4.7, 2.9, -87, 1], [4.7, 2.9, -85, 0.9], [-4.6, 8.1, -94, 1], [4.6, 8.1, -97, 0.9], [-4.4, 8.1, -106, 1.2], [4.4, 8.1, -105.5, 1]],
};
