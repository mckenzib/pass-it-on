import { BODY_HALF, BODY_HEIGHT, hits, PLAYER_HALF, type Solid } from './physics';
import type { Body, Box, Ferry, State, Vec3 } from './types';

const EDGE = 1e-3;
/** How far above a ferry someone can stop and still ride along. */
const RIDE_ABOVE = 3.5;

const offsetAt = (f: Ferry, tick: number): Vec3 => {
  const k = (1 - Math.cos(2 * Math.PI * tick / f.period)) / 2;
  return { x: f.by.x * k, y: f.by.y * k, z: f.by.z * k };
};
function boxAt(f: Ferry, tick: number): Box {
  const o = offsetAt(f, tick), b = f.box;
  return { x0: b.x0 + o.x, x1: b.x1 + o.x, y0: b.y0 + o.y, y1: b.y1 + o.y, z0: b.z0 + o.z, z1: b.z1 + o.z };
}
/** Where a ferry is now. */
export const ferryBox = (s: State, f: Ferry): Box => boxAt(f, s.tick);

/** The ferry that something left at p would ride on, if any. */
export function ferryUnder(s: State, p: Vec3): string | null {
  for (const f of s.level.ferries ?? []) {
    const b = ferryBox(s, f);
    if (p.x > b.x0 - 0.1 && p.x < b.x1 + 0.1 && p.z > b.z0 - 0.1 && p.z < b.z1 + 0.1 && p.y > b.y1 - 0.1 && p.y < b.y1 + RIDE_ABOVE) return f.id;
  }
  return null;
}

const inside = (b: Body, s: Solid): boolean =>
  b.x - BODY_HALF < s.x1 - EDGE && b.x + BODY_HALF > s.x0 + EDGE && b.z - BODY_HALF < s.z1 - EDGE && b.z + BODY_HALF > s.z0 + EDGE && b.y < s.y1 - EDGE && b.y + BODY_HEIGHT > s.y0 + EDGE;

/** Moves each ferry on to this tick, with everyone on it. `fixed` is everything solid that stays put. */
export function moveFerries(s: State, fixed: Solid[]): void {
  const p = s.player;
  for (const f of s.level.ferries ?? []) {
    const was = offsetAt(f, s.tick - 1), now = offsetAt(f, s.tick), by = { x: now.x - was.x, y: now.y - was.y, z: now.z - was.z };
    for (const b of s.bodies) if (b.on === f.id) {
      const from = { x: b.x, y: b.y, z: b.z };
      b.x += by.x; b.y += by.y; b.z += by.z;
      // Caught on something: it stays here from now on, and the ferry goes on without it.
      if (fixed.some(o => inside(b, o))) { Object.assign(b, from); b.on = null; }
    }
    if (!p) continue;
    if (s.riding === f.id) {
      for (const k of ['x', 'y', 'z'] as const) {
        p[k] += by[k];
        if (fixed.some(o => hits(p, shy(o)))) p[k] -= by[k];
      }
      p.from += by.y;
    }
    const b = ferryBox(s, f);
    if (hits(p, b)) shove(p, b, fixed);
  }
}
/** A touch smaller, so resting against something does not count as being inside it. */
const shy = (o: Box): Solid => ({ x0: o.x0 + EDGE, x1: o.x1 - EDGE, y0: o.y0 + EDGE, y1: o.y1 - EDGE, z0: o.z0 + EDGE, z1: o.z1 - EDGE });

/** Someone in the way goes to the nearest clear side, or up on top. */
function shove(p: Vec3, b: Box, fixed: Solid[]): void {
  const out = PLAYER_HALF + EDGE, { x, y, z } = p;
  const ways: Vec3[] = [{ x: b.x0 - out, y, z }, { x: b.x1 + out, y, z }, { x, y, z: b.z0 - out }, { x, y, z: b.z1 + out }, { x, y: b.y1, z }];
  const far = (w: Vec3) => Math.hypot(w.x - x, w.y - y, w.z - z);
  const clear = ways.sort((a, c) => far(a) - far(c)).find(w => !fixed.some(o => hits(w, shy(o))));
  Object.assign(p, clear ?? { x, y: b.y1, z });
}
