import type { Box, Level } from '../src/sim/types';

export const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => ({ x0, x1, y0, y1, z0, z1 });

/** A flat 10 x 20 island with its top at y 0. The first person appears at z 5; the beacon is at z -8. */
export function flatLevel(extra: Partial<Level> = {}): Level {
  return {
    id: 0, name: 'test', time: 'morning', minBodies: 0, target: 0,
    lands: [{ ...box(-5, 5, -5, 0, -10, 10), side: '#000', cap: '#fff' }],
    walls: [], spikes: [], buttons: [], gates: [],
    spots: [{ x: 0, y: 0, z: 5 }],
    beacon: { x: 0, y: 0, z: -8 },
    tips: [{ spot: 0, before: '', after: '' }],
    trees: [],
    ...extra,
  };
}
