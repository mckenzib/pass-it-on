import type { Level } from '../sim/types';
import { DEEP, FROZEN, ice, snow } from './colors';

/** Slide and float; curl onto a button; step up off the ice; leap off a runway; icy beams; a climb. Bodies: 1 + 1 + 1 + 1 + 1 + 2. */
export const slipAndSlide: Level = {
  id: 5, name: 'Slip and Slide', world: 'ice', time: 'morning', minBodies: 7, target: 3,
  lands: [
    snow(0, 8, -3), ice(0, -3, -15),
    snow(0, -23.5, -30), ice(0, -30, -46), snow(0, -46, -59), ice(0, -59, -67),
    snow(2.9, -67, -73), ice(2.9, -73, -85),
    snow(2.9, -95, -102), ice(2.9, -102, -111, -3.6, -1), ice(2.9, -107.5, -119, 1, 3.6),
    snow(0, -129, -136), ice(0, -136, -142), snow(5.2, -142, -162),
  ],
  walls: [
    { x0: -9, x1: 0.7, y0: DEEP, y1: 5, z0: -52, z1: -51, color: FROZEN },
    { x0: 3.3, x1: 9, y0: DEEP, y1: 5, z0: -52, z1: -51, color: FROZEN },
  ],
  spikes: [],
  buttons: [{ id: 'a', x: -3.6, y: 0, z: -41 }],
  gates: [{ button: 'a', x0: 0.7, x1: 3.3, y0: 0, y1: 5, z0: -51.8, z1: -51.2 }],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -26 }, { x: 0, y: 0, z: -55 }, { x: 0, y: 2.9, z: -69.5 }, { x: 0, y: 2.9, z: -97.5 }, { x: 0, y: 0, z: -131.5 }],
  beacon: { x: 0, y: 5.2, z: -155 },
  tips: [
    { spot: 0, before: 'Brr! Blue ice is slippery. Start stopping early.', after: 'Build up speed on the ice, then use them to get across.' },
    { spot: 1, before: 'Press X while you’re sliding and you’ll glide on like a curling stone. Aim for the button!', after: 'The gate stays open as long as somebody’s on the button.' },
    { spot: 2, before: 'Slide up to the ledge and stop there as a step.', after: 'Up you go.' },
    { spot: 3, before: 'A nice long runway. Use all of it, then stop in mid-air.', after: 'Again, with somewhere to land this time.' },
    { spot: 4, before: 'Narrow and slippery. Little taps!', after: 'Off the end of the beam and over the water.' },
    { spot: 5, before: 'One more climb, with ice at the bottom.', after: 'Up through them, and on to the beacon.' },
  ],
  trees: [[-4.6, 0, 5, 1], [4.6, 0, 1, 0.8], [-4.6, 0, -27, 0.9], [4.6, 0, -25, 1], [-4.7, 0, -57, 0.9], [4.7, 0, -56, 1.1], [4.7, 2.9, -70, 0.9], [-4.7, 2.9, -99, 1], [4.7, 2.9, -97, 0.8], [-4.7, 0, -133, 1], [-4.6, 5.2, -147, 1.1], [4.6, 5.2, -150, 1], [-4.3, 5.2, -160, 1.2], [4.4, 5.2, -159, 0.9]],
};
