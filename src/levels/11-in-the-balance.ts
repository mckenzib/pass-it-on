import type { Level } from '../sim/types';
import { isle, scales } from './colors';

/** One against one, over a gap; two against one, up a wall; three against one, up a high one; a balance in the middle of a wide gap; two against one and a step. */
export const inTheBalance: Level = {
  id: 11, name: 'In the Balance', world: 'sky', time: 'afternoon', needs: [1, 2, 3, 3, 3],
  lands: [
    isle(6, 8, -4), isle(8, -14.5, -27), isle(14.5, -31.6, -39), isle(8.6, -39, -50), isle(18.4, -54.6, -62), isle(20.4, -82.4, -92), isle(28.8, -96.6, -114),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  scales: [
    scales('one', -9.5, 6, 4, 4, 3.4, 5), scales('two', -29.2, 8, 4.5, 4.5), scales('three', -52.2, 8.6, 4, 8),
    scales('four', -72.2, 18.4, 4.5, 4.5, 3.4, 4.4), scales('five', -94.2, 20.4, 4.5, 4.5),
  ],
  spots: [{ x: 0, y: 6, z: 5 }, { x: 0, y: 8, z: -17 }, { x: 0, y: 14.5, z: -34.5 }, { x: 0, y: 18.4, z: -57.5 }, { x: 0, y: 20.4, z: -85.5 }],
  beacon: { x: 0, y: 28.8, z: -106.5 },
  tips: [
    { spot: 0, before: 'Step on one side and you sink. Unless somebody is on the other…', after: 'One each: perfectly balanced.' },
    { spot: 1, before: 'If one makes a balance, what would two do?', after: 'The heavier side goes down, and you go up.' },
    { spot: 2, before: 'That wall is far too high for steps. How heavy can you make the other side?', after: 'The more of them, the higher you go.' },
    { spot: 3, before: 'The scales are a long way out. Make a way there first.', after: 'Balance the scales, then make a way off the other side.' },
    { spot: 4, before: 'Up on the scales, and still not high enough.', after: 'Somebody has to stop in mid-air, right by the wall.' },
  ],
  trees: [[-4.6, 6, 5, 1], [4.6, 6, 1, 0.9], [4.6, 8, -18, 1], [-4.6, 8, -21, 1.1], [-4.6, 14.5, -35, 1], [4.6, 8.6, -43, 1], [-4.6, 18.4, -58, 0.9], [4.6, 20.4, -86, 1], [-4.6, 20.4, -84.5, 1], [4.4, 28.8, -101, 1], [-4.4, 28.8, -111, 1.2], [4.4, 28.8, -111, 1]],
};
