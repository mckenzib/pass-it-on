import { PLAYER_HALF, PLAYER_HEIGHT, type Solid } from './physics';
import type { GameEvent, State } from './types';

export const BALL_RADIUS = 0.3;
/** Muzzles glow this long before they fire. */
export const WARNING_TICKS = 24;

/** Fires and moves the balls. True if one hits the person. `safe` says whether the person cannot be hit now. */
export function moveBalls(s: State, solids: Solid[], safe: boolean, events: GameEvent[]): boolean {
  const r = BALL_RADIUS, p = s.player;
  let hit = false;
  s.balls = s.balls.filter(b => {
    b.x += b.vx / 60;
    b.left -= Math.abs(b.vx) / 60;
    if (b.left <= 0) return false;
    if (solids.some(o => b.x + r > o.x0 && b.x - r < o.x1 && b.y + r > o.y0 && b.y - r < o.y1 && b.z + r > o.z0 && b.z - r < o.z1)) return false;
    if (!p || safe || hit) return true;
    const w = PLAYER_HALF + r - 0.05;                   // a hair of mercy
    if (Math.abs(b.x - p.x) < w && Math.abs(b.z - p.z) < w && b.y + r > p.y + 0.05 && b.y - r < p.y + PLAYER_HEIGHT) { hit = true; return false; }
    return true;
  });
  for (const c of s.level.cannons ?? []) {
    if (s.tick === 0 || (s.tick - (c.after ?? 0)) % c.every !== 0) continue;
    s.balls.push({ x: c.x, y: c.y, z: c.z, vx: c.dir * c.speed, left: c.range });
    events.push({ type: 'fire', x: c.x, y: c.y, z: c.z });
  }
  return hit;
}
