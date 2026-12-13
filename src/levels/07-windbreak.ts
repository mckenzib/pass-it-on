import type { Level } from '../sim/types';
import { blizzard, DEEP, FROZEN, ice, snow } from './colors';

/** A breezy bridge; a blizzard; a leap between gusts; a windy rink and gate; a longer blizzard; a climb. Bodies: 1 + 1 + 1 + 1 + 2 + 2. */
export const windbreak: Level = {
  id: 7, name: 'Windbreak', world: 'ice', time: 'afternoon', minBodies: 8, target: 3,
  lands: [
    snow(0, 8, -4), snow(0, -4, -20, 3), snow(0, -20, -27), snow(2.9, -27, -34),
    snow(2.9, -34, -47, 5), snow(2.9, -47, -53), snow(2.9, -63, -70), ice(2.9, -70, -85), snow(2.9, -85, -98),
    snow(2.9, -98, -114.5, 5), snow(2.9, -114.5, -122), snow(8.1, -122, -142),
  ],
  walls: [
    { x0: -9, x1: -1.3, y0: DEEP, y1: 9.9, z0: -91, z1: -90, color: FROZEN },
    { x0: 1.3, x1: 9, y0: DEEP, y1: 9.9, z0: -91, z1: -90, color: FROZEN },
    // Something to shelter behind on the bridge
    { x0: -2.9, x1: -2, y0: 0, y1: 1.3, z0: -11.4, z1: -9.6, color: FROZEN },
  ],
  spikes: [],
  buttons: [{ id: 'a', x: 3.4, y: 2.9, z: -80 }],
  gates: [{ button: 'a', x0: -1.3, x1: 1.3, y0: 2.9, y1: 9.9, z0: -90.8, z1: -90.2 }],
  winds: [
    { ...blizzard(1, 0, -5, -18.5), off: 90 },
    blizzard(1, 2.9, -34.5, -47),
    { ...blizzard(-1, 2.9, -53.5, -62.5), push: -8, on: 60, off: 130 },
    { ...blizzard(1, 2.9, -71, -84), push: 8, on: 50, off: 150 },
    blizzard(-1, 2.9, -98.5, -114.5),
  ],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 2.9, z: -29.5 }, { x: 0, y: 2.9, z: -49.2 }, { x: 0, y: 2.9, z: -65.5 }, { x: 0, y: 2.9, z: -93.5 }, { x: 0, y: 2.9, z: -117 }],
  beacon: { x: 0, y: 8.1, z: -135 },
  tips: [
    { spot: 0, before: 'When the wind gets up, hide behind something! Dash in the quiet moments.', after: 'Bodies keep the wind off too.' },
    { spot: 1, before: 'Too far for one dash. Somebody has to stop and be the shelter.', after: 'Hide right behind them until the wind drops, then run.' },
    { spot: 2, before: 'Wait for the wind to drop before you jump.', after: 'Now there’s somewhere to land.' },
    { spot: 3, before: 'Ice and wind together! The wind can help you reach that button.', after: 'Through the gate!' },
    { spot: 4, before: 'The longest blizzard yet, and it blows the other way.', after: 'From one shelter to the next.' },
    { spot: 5, before: 'Out of the wind at last. Up you go.', after: 'One more and you’re there.' },
  ],
  trees: [[-4.6, 0, 4, 1], [4.6, 0, 1, 0.9], [4.6, 0, -23, 0.9], [4.7, 2.9, -32, 1], [4.7, 2.9, -50, 0.9], [-4.7, 2.9, -67, 0.9], [-4.7, 2.9, -96, 1], [4.7, 2.9, -92.2, 0.8], [4.6, 2.9, -119, 1], [-4.6, 8.1, -127, 1], [4.6, 8.1, -130, 0.9], [-4.4, 8.1, -140, 1.2], [4.4, 8.1, -139, 1]],
};
