import type { Level } from '../sim/types';
import { draft, isle, storm } from './colors';

/** Lightning on flat ground; up a cliff; a bridge while the storm is away; ledges, each higher than the last; and a wall with an updraft. */
export const thunderhead: Level = {
  id: 10, name: 'Thunderhead', world: 'sky', time: 'storm', needs: [1, 2, 2, 3, 3],
  lands: [
    isle(0, 8, -33), isle(3.2, -33, -56), isle(3.2, -70, -85), isle(5.2, -85, -94), isle(8.4, -94, -126), isle(16.4, -126, -153),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  drafts: [draft(0, -124.2, 8.4, 4.3)],
  storms: [
    storm(0, 0, -17), storm(0, -27, -50),
    { box: { x0: -23, x1: -13, y0: 1.2, y1: 17, z0: -70, z1: -56 }, every: 40, by: { x: 36, y: 0, z: 0 }, period: 640 },
    storm(3.2, -77, -110), storm(8.4, -117, -142, 200, 60),
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -20 }, { x: 0, y: 3.2, z: -52.5 }, { x: 0, y: 3.2, z: -72.5 }, { x: 0, y: 8.4, z: -112.5 }],
  beacon: { x: 0, y: 16.4, z: -146.5 },
  tips: [
    { spot: 0, before: 'Lightning strikes whoever is highest. Nobody is quick enough to outrun it.', after: 'They’ll take every strike from now on, and sleep right through it.' },
    { spot: 1, before: 'The storm goes on, up over the cliff. Somebody has to be the highest.', after: 'Somebody lower down can’t help you up there.' },
    { spot: 2, before: 'This cloud comes and goes. Build your bridge while it’s away.', after: 'Wait for the cloud to pass, then go.' },
    { spot: 3, before: 'Higher, and higher again. You can’t get to the top in one go.', after: 'Every time you go higher, you’re the target again.' },
    { spot: 4, before: 'A wall, rising air and a storm. Get somebody to the top!', after: 'Once somebody sleeps up there, everyone below is safe.' },
  ],
  trees: [[-4.6, 0, 5, 1], [4.6, 0, 2, 0.9], [4.6, 0, -20.5, 1], [-4.6, 3.2, -53, 1], [4.6, 3.2, -73, 0.9], [-4.6, 3.2, -74, 1], [4.6, 8.4, -113, 1], [-4.6, 8.4, -114.5, 0.9], [4.4, 16.4, -150, 1.1], [-4.4, 16.4, -150, 1]],
};
