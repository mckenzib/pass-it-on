import type { Level } from '../sim/types';

const SAND = '#f7e3b8', MINT = '#6fdba0', LILAC = '#9a8cf2', PINK = '#ff9fb0', ROCK = '#6a62b8', SKY = '#69c3f0';

/** The test level, kept only until the real ones exist. */
const prototype: Level = {
  id: 0, name: 'Test', time: 'morning', minBodies: 7, target: 3,
  lands: [
    { x0: -5, x1: 5, y0: -5, y1: 0, z0: -6, z1: 8, side: SAND, cap: MINT },
    { x0: -5, x1: 5, y0: -5, y1: 0, z0: -24, z1: -14.5, side: SAND, cap: MINT },
    { x0: -5.5, x1: 5.5, y0: -5, y1: 2.9, z0: -30, z1: -24, side: LILAC, cap: PINK },
    { x0: -5.5, x1: 5.5, y0: -5, y1: 2.2, z0: -38.5, z1: -30, side: ROCK, cap: ROCK },
    { x0: -5.5, x1: 5.5, y0: -5, y1: 2.9, z0: -56, z1: -38.5, side: LILAC, cap: PINK },
    { x0: -6, x1: 6, y0: -5, y1: 8.1, z0: -63.5, z1: -56, side: SAND, cap: MINT },
    { x0: -6, x1: 6, y0: -5, y1: 8.1, z0: -86, z1: -73.5, side: SAND, cap: MINT },
  ],
  walls: [
    { x0: -5.5, x1: 0.2, y0: 2.9, y1: 7.9, z0: -48.8, z1: -47.8, color: SKY },
    { x0: 2.8, x1: 5.5, y0: 2.9, y1: 7.9, z0: -48.8, z1: -47.8, color: SKY },
  ],
  spikes: [{ x0: -5.5, x1: 5.5, y0: 0, y1: 2.9, z0: -38.5, z1: -30 }],
  buttons: [{ id: 'a', x: -3.2, y: 2.9, z: -44 }],
  gates: [{ button: 'a', x0: 0.2, x1: 2.8, y0: 2.9, y1: 7.3, z0: -48.6, z1: -48 }],
  spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -16.4 }, { x: 0, y: 2.9, z: -25.6 }, { x: 0, y: 2.9, z: -40.4 }, { x: 1.5, y: 2.9, z: -50.6 }, { x: 0, y: 8.1, z: -57.6 }, { x: 0, y: 8.1, z: -75 }],
  beacon: { x: 0, y: 8.1, z: -80 },
  tips: [{ spot: 0, before: 'Arrow keys to move, space to jump. The far side looks a bit far. Go on, jump!', after: 'Your body floats where you fell. Use it to get across!' }],
  trees: [[-4.2, 0, 5, 1], [4.1, 0, 2, 0.8], [-4, 0, -20, 0.9], [4.2, 0, -16, 1.1], [4.6, 2.9, -27, 0.8], [-5, 8.1, -60, 1.1]],
};

export const LEVELS: Level[] = [prototype];
