// The hot world's rules: flames that come and go, and lava that rises.
import { PLAYER_HALF, PLAYER_HEIGHT, type Solid } from './physics';
import type { GameEvent, Jet, State, Tide } from './types';

/** Half the width of a flame. */
export const JET_HALF = 0.38;
const PLUG = 0.75;                 // a body this close to the middle of a vent blocks it
const COVER = 0.45;                // a body blocks a thrower's flame this far to either side, so it covers anyone right behind it
const MERCY = 0.05;
/** Brings someone caught by the edge of a vent's flame in close enough to plug it. */
const onto = (at: number, vent: number): number => Math.max(vent - 0.6, Math.min(vent + 0.6, at));
/** A vent smokes this long before it lights. */
export const JET_WARNING = 26;

const turnOf = (s: State, t: { after?: number }, period: number): number => (((s.tick - (t.after ?? 0)) % period) + period) % period;
export const jetNow = (s: State, j: Jet): boolean => j.off === 0 || turnOf(s, j, j.on + j.off) < j.on;
/** The last moments before it lights, from 0 up to 1. */
export function jetSoon(s: State, j: Jet): number {
  const due = j.on + j.off - turnOf(s, j, j.on + j.off);
  return jetNow(s, j) || due > JET_WARNING ? 0 : 1 - (due - 1) / JET_WARNING;
}

/** How far a flame gets before something solid stops it. */
export function jetLength(j: Jet, solids: Solid[]): number {
  let far = j.reach;
  for (const o of solids) {
    if (j.way === 'up') {
      if (j.x > o.x0 - (PLUG - 0.5) && j.x < o.x1 + (PLUG - 0.5) && j.z > o.z0 - (PLUG - 0.5) && j.z < o.z1 + (PLUG - 0.5) && o.y1 > j.y + 0.05) far = Math.min(far, Math.max(0, o.y0 - j.y));
    } else if (j.y > o.y0 && j.y < o.y1 && j.z > o.z0 - COVER && j.z < o.z1 + COVER) {
      const near = j.way > 0 ? o.x0 - j.x : j.x - o.x1;
      if (near > -0.5) far = Math.min(far, Math.max(0, near));
    }
  }
  return far;
}

/** The height of the lava: low for half the time, up for a third, and moving in between. */
export function tideLevel(s: State, t: Tide): number {
  const u = turnOf(s, t, t.period) / t.period, ease = (v: number) => v * v * (3 - 2 * v);
  const up = u < 0.5 ? 0 : u < 0.62 ? ease((u - 0.5) / 0.12) : u < 0.88 ? 1 : 1 - ease((u - 0.88) / 0.12);
  return t.box.y0 + (t.box.y1 - t.box.y0) * up;
}

/** Announces flames and rising lava, and says whether either has caught the person, and where they end up: square in front of a flame thrower, or near enough to a vent, so they always block it. */
export function burns(s: State, solids: Solid[], safe: boolean, events: GameEvent[]): { x: number; z: number } | null {
  const p = s.player;
  let caught: { x: number; z: number } | null = null;
  for (const j of s.level.jets ?? []) {
    if (j.off > 0 && turnOf(s, j, j.on + j.off) === 0) events.push({ type: 'flame', x: j.x, y: j.y, z: j.z });
    if (!p || safe || caught || !jetNow(s, j) || Math.abs(p.z - j.z) > 2) continue;
    const r = JET_HALF + PLAYER_HALF - MERCY;
    if (Math.abs(p.z - j.z) >= r) continue;
    const far = jetLength(j, solids);
    if (far < 0.1) continue;
    if (j.way === 'up') { if (Math.abs(p.x - j.x) < r && p.y < j.y + far - 0.1 && p.y + PLAYER_HEIGHT > j.y) caught = { x: onto(p.x, j.x), z: onto(p.z, j.z) }; }
    else {
      const a = j.way > 0 ? j.x : j.x - far, b = a + far;
      if (p.x + PLAYER_HALF - MERCY > a && p.x - PLAYER_HALF + MERCY < b && p.y < j.y + JET_HALF - MERCY && p.y + PLAYER_HEIGHT > j.y - JET_HALF + MERCY) caught = { x: p.x, z: j.z };
    }
  }
  for (const t of s.level.tides ?? []) {
    if (turnOf(s, t, t.period) === Math.floor(t.period / 2)) events.push({ type: 'tide', x: 0, y: t.box.y0, z: Math.max(t.box.z0, Math.min(t.box.z1, p?.z ?? Infinity)) });
    if (p && !safe && p.x > t.box.x0 && p.x < t.box.x1 && p.z > t.box.z0 && p.z < t.box.z1 && p.y < tideLevel(s, t) - 0.12) caught ??= { x: p.x, z: p.z };
  }
  return caught;
}
