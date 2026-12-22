export const SAND = '#f7e3b8', MINT = '#6fdba0', LILAC = '#9a8cf2', PINK = '#ff9fb0', ROCK = '#6a62b8', SKY = '#69c3f0';
/** How far down land and tall walls go: well under the sea. */
export const DEEP = -5;
// The ice world
export const SNOW = '#f6faff', FROST = '#9db9ea', ICE = '#63c4f2', DEEP_ICE = '#3f93d6', FROZEN = '#8794dc';

/** A full-width stretch of snow or ice at height y, from z0 back to z1. */
export const snow = (y: number, z1: number, z0: number, half = 5.5) => ({ x0: -half, x1: half, y0: DEEP, y1: y, z0, z1, side: FROST, cap: SNOW });
export const ice = (y: number, z1: number, z0: number, x0 = -5.5, x1 = 5.5) => ({ x0, x1, y0: DEEP, y1: y, z0, z1, side: DEEP_ICE, cap: ICE, ice: true });
/** Thin ice: a square `size` across, centred on (x, z) with its top at y. */
export const floe = (x: number, z: number, y = 0, size = 2.8) => ({ x0: x - size / 2, x1: x + size / 2, y0: y - 0.35, y1: y, z0: z - size / 2, z1: z + size / 2 });
/** Gusts too strong to stand up to, with lulls just long enough for a dash. */
export const blizzard = (way: 1 | -1, y: number, z1: number, z0: number) => ({ box: { x0: -9, x1: 9, y0: y, y1: y + 7, z0, z1 }, push: 14 * way, on: 115, off: 54 });
// The fire world
export const ASH = '#6f6280', BASALT = '#4a3a52', EMBER = '#6b2f3c';
/** A stretch of dark rock at height y, from z0 back to z1. */
export const rock = (y: number, z1: number, z0: number, half = 5.5) => ({ x0: -half, x1: half, y0: DEEP, y1: y, z0, z1, side: BASALT, cap: ASH });
/** Low ground that the lava floods. */
export const lowRock = (y: number, z1: number, z0: number, half = 4) => ({ ...rock(y, z1, z0, half), side: EMBER, cap: '#54404f' });
/** The lava over low ground at height y: high enough to burn anyone on the ground, not anyone on somebody's back. */
export const flood = (y: number, z1: number, z0: number, period = 240, after = 0) => ({ box: { x0: -9, x1: 9, y0: y - 0.7, y1: y + 0.75, z0, z1 }, period, after });
/** A row of vents right across a path, too close together to slip between. */
export const ventRow = (y: number, z: number, half: number, on = 60, off = 0, after = 0) => {
  const n = Math.ceil((half * 2 - 1) / 1.25);
  return Array.from({ length: n + 1 }, (_, i) => ({ x: -half + 0.5 + (i * (half * 2 - 1)) / n, y, z, way: 'up' as const, reach: 3, on, off, after }));
};
/** A wall of fire across a narrow path. It runs out over the lava on beams too thin to stand on in front of the flames, and too far to leap around. */
export const fireWall = (y: number, z: number, half = 2.5) => ({
  beams: [-1, 1].map(s => ({ ...rock(y, z + 0.2, z - 0.2), x0: s < 0 ? -5.3 : half, x1: s < 0 ? -half : 5.3 })),
  jets: ventRow(y, z, 5.6),
});
/** Flame throwers, one over the other: too tall to jump. They blow along x from just beside the path. */
export const flameGate = (way: 1 | -1, y: number, z: number, ups = [0.5, 1.65], side = 7) => ups.map(up => ({ x: -way * side, y: y + up, z, way, reach: side * 2, on: 60, off: 0 }));

// The sky world
export const MEADOW = '#93e3b4', CHALK = '#d8caf6';
/** A stretch of island at height y, from z0 back to z1. */
export const isle = (y: number, z1: number, z0: number, half = 5.5) => ({ x0: -half, x1: half, y0: DEEP, y1: y, z0, z1, side: CHALK, cap: MEADOW });
/** Air that lifts sleepers from height y by `lift`, over a patch `wide` across and `deep` along, centred on (x, z). */
export const draft = (x: number, z: number, y: number, lift: number, wide = 3, deep = 3, period = 400, after = 0) =>
  ({ box: { x0: x - wide / 2, x1: x + wide / 2, y0: y, y1: y + lift, z0: z - deep / 2, z1: z + deep / 2 }, period, after });
/** A storm over a stretch of ground at height y, striking often enough that nobody gets across between two strikes. */
export const storm = (y: number, z1: number, z0: number, every = 130, after = 0) => ({ box: { x0: -9, x1: 9, y0: y, y1: y + 14, z0, z1 }, every, after });
/** Two platforms side by side with their tops at height y, their middles at z, hung from one wheel. */
export const scales = (id: string, z: number, y: number, step: number, most: number, wide = 3.4, deep = 3.4) => {
  const side = (x0: number) => ({ x0, x1: x0 + wide, y0: y - 0.6, y1: y, z0: z - deep / 2, z1: z + deep / 2 });
  return { id, a: side(-0.6 - wide), b: side(0.6), step, most };
};
