import type { Level } from '../sim/types';
import { blizzard, floe, ice, snow } from './colors';

/** Ice under fire; thin ice and a climb; a blizzard; a lift; a windy bridge in the sky; the peak. Bodies: 1 + 2 + 1 + 1 + 2 + 2. */
export const theFrozenPeak: Level = {
  id: 8, name: 'The Frozen Peak', world: 'ice', time: 'afternoon', minBodies: 9, target: 3,
  lands: [
    snow(0, 8, -3), ice(0, -3, -20), snow(0, -28.5, -35), snow(5.2, -43.8, -51), snow(5.2, -51, -64, 5), snow(5.2, -64, -70),
    snow(12.3, -74, -81), ice(12.3, -81, -87), snow(12.3, -87, -90), snow(12.3, -105, -114), snow(17.5, -114, -138),
  ],
  walls: [], spikes: [], buttons: [], gates: [],
  floes: [floe(-1.4, -37.9), floe(1.2, -41.8)],
  ferries: [{ id: 'lift', box: { x0: -2, x1: 2, y0: 4.6, y1: 5.2, z0: -73.8, z1: -70.2 }, by: { x: 0, y: 4.4, z: 0 }, period: 420 }],
  cannons: [
    { x: -12, y: 0.55, z: -8, dir: 1, every: 100, speed: 8, range: 24 },
    { x: 12, y: 0.55, z: -13, dir: -1, every: 100, after: 50, speed: 8, range: 24 },
    { x: 12, y: 18.05, z: -129, dir: -1, every: 60, speed: 10, range: 24 },
  ],
  winds: [
    blizzard(1, 5.2, -51.5, -64),
    { ...blizzard(-1, 12.3, -90.5, -104.5), push: -7, on: 60, off: 170 },
    { ...blizzard(1, 17.5, -118, -125), push: 12, on: 70, off: 70 },
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -31 }, { x: 0, y: 5.2, z: -46.5 }, { x: 0, y: 5.2, z: -66.2 }, { x: 0, y: 12.3, z: -76.5 }, { x: 0, y: 12.3, z: -108 }],
  beacon: { x: 0, y: 17.5, z: -133 },
  tips: [
    { spot: 0, before: 'Cannons on the ice. You can’t stop quickly, so pick your moment.', after: 'Straight down the middle, then off the end.' },
    { spot: 1, before: 'Thin ice, then a tall climb. Keep your steps in mid-air.', after: 'Climb on, and go again.' },
    { spot: 2, before: 'Here comes the wind. Who’s going to be the shelter?', after: 'Wait behind them for the quiet.' },
    { spot: 3, before: 'This lift stops too low as well. You know what to do.', after: 'Hop on their back for the ride up.' },
    { spot: 4, before: 'A bridge across the sky, with the wind blowing. Jump in the quiet.', after: 'One more stretch of bridge.' },
    { spot: 5, before: 'The peak! Two steps up, then mind the wind and the cannon.', after: 'You can see the beacon from here.' },
  ],
  trees: [[-4.6, 0, 5, 1], [4.6, 0, 1, 0.9], [4.6, 0, -33, 0.9], [-4.6, 0, -30, 1], [4.7, 5.2, -48, 0.9], [4.7, 5.2, -66, 1], [-4.7, 12.3, -79, 0.9], [4.7, 12.3, -76, 1], [-4.6, 12.3, -111, 1], [4.6, 12.3, -108, 0.8], [-4.6, 17.5, -117, 1], [4.6, 17.5, -116, 0.9], [-4.4, 17.5, -136, 1.2], [4.4, 17.5, -136.5, 1]],
};
