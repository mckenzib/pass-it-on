import type { Level } from '../sim/types';
import { DEEP, floe, FROZEN, snow } from './colors';

/** Hop the floes; a ledge out of thin air; one floe in a wide sea; a long run to the spikes; a climb; a leap. */
export const thinIce: Level = {
  id: 6, name: 'Thin Ice', world: 'ice', time: 'morning', needs: [1, 1, 2, 1, 2, 1],
  lands: [
    snow(0, 8, -4), snow(0, -24.5, -31), snow(2.9, -39.5, -46.5), snow(0, -69.5, -76.5), snow(0, -101, -104),
    { x0: -5.5, x1: 5.5, y0: DEEP, y1: -0.7, z0: -112.5, z1: -104, side: FROZEN, cap: FROZEN },
    snow(0, -112.5, -119), snow(5.2, -127.5, -136), snow(5.2, -146, -162),
  ],
  walls: [],
  spikes: [{ x0: -5.5, x1: 5.5, y0: -3, y1: 0, z0: -112.5, z1: -104 }],
  buttons: [], gates: [],
  floes: [
    floe(-1.5, -6.8), floe(1.5, -10.9), floe(-1.5, -15),
    floe(-1.2, -33.8), floe(1.2, -37.6),
    floe(0, -58.5, 0, 3.4),
    floe(-2, -79.4), floe(1.6, -83), floe(-1.6, -87), floe(2, -91), floe(-1, -94.8), floe(1.5, -98.4),
    floe(-1.4, -121.9), floe(1.2, -125.6),
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -27 }, { x: 0, y: 2.9, z: -42 }, { x: 0, y: 0, z: -72 }, { x: 0, y: 0, z: -115 }, { x: 0, y: 5.2, z: -130 }],
  beacon: { x: 0, y: 5.2, z: -155 },
  tips: [
    { spot: 0, before: 'Thin ice cracks as soon as you touch it. Don’t hang about!', after: 'Ice grows back, unless a sleeper is floating there. Use them as a step!' },
    { spot: 1, before: 'A body on thin ice falls through. Stop in mid-air instead.', after: 'Quick, before it breaks again!' },
    { spot: 2, before: 'One little floe in a lot of sea. Too far to jump on either side.', after: 'Float, floe, float.' },
    { spot: 3, before: 'Keep hopping! There are spikes at the far end.', after: 'That’s somewhere to land on the spikes.' },
    { spot: 4, before: 'A tall climb that starts on thin ice. Plan your jump first.', after: 'You can wait on your steps. They don’t crack.' },
    { spot: 5, before: 'Nearly there. One more in mid-air.', after: 'Over you go, and on to the beacon!' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 0, 0.9], [-4.6, 0, -29, 0.9], [4.6, 0, -26, 1], [-4.6, 2.9, -44, 1], [4.6, 0, -74, 0.9], [-4.6, 0, -71, 0.8], [4.6, 0, -117, 1], [-4.7, 5.2, -133, 0.9], [4.7, 5.2, -131, 1], [-4.6, 5.2, -150, 1.1], [4.6, 5.2, -152, 0.9], [-4.3, 5.2, -160, 1], [4.3, 5.2, -160.5, 1.2]],
};
