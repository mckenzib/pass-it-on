import type { Box, Vec3 } from './types';

export const GRAVITY = 28;
export const MAX_FALL = 22;
export const PLAYER_HALF = 0.4;     // 0.8 wide
export const PLAYER_HEIGHT = 0.95;
export const BODY_HALF = 0.47;      // 0.94 wide
export const BODY_HEIGHT = 1;
export const LEDGE_REACH = 0.25;

/** `ride` is the ferry it is, or is carried by. `floe` is which piece of thin ice it is. */
export interface Solid extends Box { body?: boolean; ride?: string; ice?: boolean; floe?: number }
/** Anything the size of a person that moves through solids. */
export interface Mover extends Vec3 { vx: number; vy: number; vz: number; grounded: boolean }

const E = 1e-4;

export function hits(p: Vec3, s: Solid): boolean {
  return p.x - PLAYER_HALF < s.x1 && p.x + PLAYER_HALF > s.x0 && p.z - PLAYER_HALF < s.z1 && p.z + PLAYER_HALF > s.z0 &&
    p.y < s.y1 && p.y + PLAYER_HEIGHT > s.y0;
}

/** Only just missed the top of something? Climb on. */
function ledge(p: Mover, s: Solid, wasGrounded: boolean, solids: Solid[]): boolean {
  if (wasGrounded || p.vy > 3 || s.y1 - p.y > LEDGE_REACH) return false;
  const y = p.y;
  p.y = s.y1 + 0.001;
  if (solids.some(o => !o.body && hits(p, o))) { p.y = y; return false; }
  p.vy = 0;
  return true;
}

/**
 * Moves p by its velocity for dt, one axis at a time. Walls stop sideways movement; bodies do not,
 * and are only landed on (you can jump up through one). Returns the solid stood on, if any.
 */
export function slide(p: Mover, solids: Solid[], dt: number): Solid | null {
  const was = p.grounded;
  let ground: Solid | null = null;
  p.x += p.vx * dt;
  for (const s of solids) if (!s.body && hits(p, s)) {
    if (ledge(p, s, was, solids)) continue;
    p.x = p.vx > 0 ? s.x0 - PLAYER_HALF - E : s.x1 + PLAYER_HALF + E;
    p.vx = 0;
  }
  p.z += p.vz * dt;
  for (const s of solids) if (!s.body && hits(p, s)) {
    if (ledge(p, s, was, solids)) continue;
    p.z = p.vz > 0 ? s.z0 - PLAYER_HALF - E : s.z1 + PLAYER_HALF + E;
    p.vz = 0;
  }
  const y0 = p.y;
  p.y += p.vy * dt;
  for (const s of solids) if (hits(p, s)) {
    if (s.body && (p.vy > 0 || y0 < s.y1 - 0.25)) continue;
    if (p.vy <= 0) { p.y = s.y1; ground = s; } else p.y = s.y0 - PLAYER_HEIGHT - E;
    p.vy = 0;
  }
  p.grounded = ground !== null;
  return ground;
}

/** The top of the highest thing at or just under the feet (-99 if nothing). */
export function below(p: Vec3, solids: Solid[]): number {
  let top = -99;
  for (const s of solids) {
    if (p.x > s.x0 - 0.1 && p.x < s.x1 + 0.1 && p.z > s.z0 - 0.1 && p.z < s.z1 + 0.1 && s.y1 <= p.y + 0.3) top = Math.max(top, s.y1);
  }
  return top;
}
