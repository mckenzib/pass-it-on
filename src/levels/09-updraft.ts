import type { Level } from '../sim/types';
import { draft, floe, isle } from './colors';

/** One sleeper over a wall; two, one on the other; a gap where sleepers rise out of the clouds; wisps and a wall; a gap and a wall together. */
export const updraft: Level = {
  id: 9, name: 'Updraft', world: 'sky', time: 'morning', needs: [1, 2, 2, 2, 3],
  lands: [
    isle(0, 8, -10), isle(5.2, -10, -30), isle(13.2, -30, -37), isle(17.7, -50, -58), isle(6, -58, -64), isle(6, -73.5, -83), isle(14, -83, -90),
    isle(17, -98.2, -109), isle(25, -109, -125),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.4, -66.9, 6), floe(1.2, -70.8, 6)],
  drafts: [
    draft(0, -8.2, 0, 3.2), draft(0, -28.2, 5.2, 4.3),
    draft(0, -41.2, -1.3, 15, 6, 4, 600), draft(0, -45.6, -1.3, 16.5, 6, 4, 600),
    draft(0, -81.2, 6, 4.3), draft(0, -94, -1.3, 15.8, 6, 4, 600), draft(0, -107.2, 17, 4.3),
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 5.2, z: -13 }, { x: 0, y: 13.2, z: -32.5 }, { x: 0, y: 17.7, z: -54 }, { x: 0, y: 14, z: -85.5 }],
  beacon: { x: 0, y: 25, z: -118 },
  tips: [
    { spot: 0, before: 'That air is too weak to lift you. But a sleeper is as light as a feather…', after: 'Wait until they settle, climb on, and ride up.' },
    { spot: 1, before: 'A higher wall. One sleeper won’t be enough.', after: 'Sleepers in the air always settle into a stack. No need to jump first.' },
    { spot: 2, before: 'The air rises out of the clouds here. Whoever falls in will be back.', after: 'Watch them come up, then hop from one to the next.' },
    { spot: 3, before: 'Mind the drop! Then wisps: they only hold you for a moment.', after: 'Over the wisps, and stack up in the air again.' },
    { spot: 4, before: 'Somebody for the gap, and two for the wall.', after: 'Ride up from the clouds, then up the last wall.' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 1, 0.9], [-4.6, 5.2, -15, 1], [4.6, 5.2, -21, 1.1], [4.6, 13.2, -34, 0.9], [-4.6, 17.7, -55, 1], [4.6, 6, -61, 0.9], [-4.6, 6, -76, 1], [4.6, 14, -87, 1], [-4.6, 17, -102, 0.9], [4.4, 25, -113, 1], [-4.4, 25, -121, 1.2], [4.4, 25, -122, 1]],
};
