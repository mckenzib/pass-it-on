import type { Level } from '../sim/types';
import { fireWall, flood, lowRock, rock, ventRow } from './colors';

const first = fireWall(0, -30), second = fireWall(0, -36.5);

/** Float over a wide stretch of lava; two walls of fire; a wave of flames, then a tall ledge; a long road that floods; a climb behind a row of flames. */
export const hotFeet: Level = {
  id: 13, name: 'Hot Feet', world: 'lava', time: 'afternoon', needs: [2, 2, 2, 2, 2],
  lands: [
    rock(0, 8, -4), rock(0, -18.5, -25), rock(0, -25, -41, 2.5), rock(0, -41, -48), rock(0, -48, -64, 4),
    ...first.beams, ...second.beams, rock(5.2, -64, -69.5), lowRock(4.4, -69.5, -103.5), rock(5.2, -103.5, -115), rock(10.4, -115, -133),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  // The three rows go out one after another, at about a running pace.
  jets: [...first.jets, ...second.jets, ...ventRow(0, -51, 4, 60, 60), ...ventRow(0, -55, 4, 60, 60, 40), ...ventRow(0, -59, 4, 60, 60, 80), ...ventRow(5.2, -110.5, 5.5, 60, 70)],
  tides: [flood(4.4, -69.5, -103.5)],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -21 }, { x: 0, y: 0, z: -44 }, { x: 0, y: 5.2, z: -67 }, { x: 0, y: 5.2, z: -106 }],
  beacon: { x: 0, y: 10.4, z: -126 },
  tips: [
    { spot: 0, before: 'That’s lava! Luckily, your family turns to stone in it, and stone floats.', after: 'Mind your feet. It’s a wide one, so you may need another.' },
    { spot: 1, before: 'Two walls of fire, and they never go out. Each one needs somebody to block it.', after: 'Bodies don’t burn. Over you go!' },
    { spot: 2, before: 'These flames go out one row after another. Run with the wave!', after: 'That ledge is tall. Build it up in mid-air.' },
    { spot: 3, before: 'Lava floods this road, then drains away. It’s far too long for one run.', after: 'Wait on their back until the lava goes down again.' },
    { spot: 4, before: 'Wait for the gap in the flames, then climb.', after: 'Up you go to the beacon.' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 0, 0.9], [4.6, 0, -20, 0.8], [-4.7, 0, -23, 1], [-4.7, 0, -43, 1], [4.7, 0, -46, 0.9], [4.7, 5.2, -68.4, 1], [-4.7, 5.2, -66, 0.8], [-4.7, 5.2, -107, 1], [4.7, 5.2, -105, 0.9], [-4.6, 10.4, -119, 1], [4.6, 10.4, -122, 0.9], [-4.4, 10.4, -131, 1.2], [4.4, 10.4, -130.5, 1]],
};
