import type { Level } from '../sim/types';
import { draft, floe, isle, scales, storm } from './colors';

/** Wisps and lightning; a gap and a wall with updrafts; scales under a storm; a bridge while the storm is away; an updraft, then scales, to the top. */
export const aboveTheClouds: Level = {
  id: 12, name: 'Above the Clouds', world: 'sky', time: 'sunset', needs: [2, 3, 3, 2, 3],
  lands: [
    isle(3, 8, -6), isle(3, -15.5, -26), isle(6.2, -26, -49), isle(9.8, -57.2, -68), isle(18, -68, -77), isle(24.5, -81.6, -101), isle(24.5, -115, -128),
    isle(29.7, -128, -135), isle(36.2, -139.6, -157),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.4, -8.9, 3), floe(1.2, -12.8, 3)],
  drafts: [draft(0, -53.1, -1.3, 8.3, 6, 4, 600), draft(0, -66.2, 9.8, 4.4), draft(0, -126.2, 24.5, 3.2)],
  storms: [
    storm(3, -20, -43), storm(18, -75.5, -97, 150),
    { box: { x0: -23, x1: -13, y0: 22, y1: 38, z0: -115, z1: -101 }, every: 40, by: { x: 36, y: 0, z: 0 }, period: 640 },
  ],
  scales: [scales('low', -79.2, 18, 4.5, 4.5), scales('high', -137.2, 29.7, 4.5, 4.5)],
  spots: [{ x: 0, y: 3, z: 5 }, { x: 0, y: 6.2, z: -44.5 }, { x: 0, y: 18, z: -71 }, { x: 0, y: 24.5, z: -98.8 }, { x: 0, y: 24.5, z: -118 }],
  beacon: { x: 0, y: 36.2, z: -149.5 },
  tips: [
    { spot: 0, before: 'Over the wisps and into the storm. Who will be the highest?', after: 'Somebody at the top keeps everybody safe.' },
    { spot: 1, before: 'Up out of the clouds, and then up the wall.', after: 'One for the gap, two for the wall.' },
    { spot: 2, before: 'Scales in a storm. Whoever goes up first won’t be coming back.', after: 'Two on the other side, and one asleep at the top.' },
    { spot: 3, before: 'Another bridge. Keep an eye on that cloud.', after: 'Go as soon as it has passed.' },
    { spot: 4, before: 'The highest island in the sky! Float up, then tip the scales.', after: 'You can see fire from up here… but first, the beacon.' },
  ],
  trees: [[-4.6, 3, 5, 1], [4.6, 3, 1, 0.9], [4.6, 6.2, -45, 1], [-4.6, 9.8, -61, 1], [-4.6, 18, -71, 0.9], [4.6, 24.5, -99.5, 1], [-4.6, 24.5, -119, 1], [4.6, 24.5, -121, 0.9], [4.6, 29.7, -131, 1], [4.4, 36.2, -144, 1], [-4.4, 36.2, -154, 1.2], [4.4, 36.2, -154, 1]],
};
