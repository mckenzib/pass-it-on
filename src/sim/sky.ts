// The sky world's rules: air that lifts sleepers, and lightning that strikes the highest person. Scales are with the other things that move, in movers.ts.
import { BODY_HEIGHT, type Solid } from './physics';
import { hitsBody, inside } from './ice';
import { offsetAt } from './movers';
import type { Body, Box, Draft, GameEvent, State, Storm, Vec3 } from './types';

const FLOAT = 7 / 60;               // the fastest a sleeper drifts up or down in the air
const HIGHER = 0.3;                 // being this much higher than every sleeper makes you the one that is struck
const STAND = 0.8;                  // someone this close to the middle of a sleeper may be stood on them
/** A storm rumbles and glows this long before it strikes. */
export const STRIKE_WARNING = 50;

const turnOf = (s: State, after: number | undefined, period: number): number => (((s.tick - (after ?? 0)) % period) + period) % period;
const over = (p: Vec3, b: Box, by = 0): boolean => p.x > b.x0 - by && p.x < b.x1 + by && p.z > b.z0 - by && p.z < b.z1 + by;
const ease = (v: number): number => v * v * (3 - 2 * v);

/** How high the air holds a sleeper up now: on the ground for a third of the time, at the top for a third, and moving in between. */
export function airLevel(s: State, d: Draft): number {
  const u = turnOf(s, d.after, d.period) / d.period;
  const up = u < 0.33 ? 0 : u < 0.52 ? ease((u - 0.33) / 0.19) : u < 0.85 ? 1 : 1 - ease((u - 0.85) / 0.15);
  return d.box.y0 + (d.box.y1 - d.box.y0) * up;
}

/** Floats the sleepers in each column of air, with whoever stands on them. `fixed` is everything solid that stays put. */
export function moveDrafts(s: State, fixed: Solid[]): void {
  const p = s.player;
  for (const d of s.level.drafts ?? []) {
    const level = airLevel(s, d), done: Body[] = [];
    for (const b of s.bodies.filter(o => over(o, d.box) && !o.glide).sort((a, c) => a.y - c.y || a.gen - c.gen)) {
      let to = level;
      for (const o of done) if (hitsBody(o, b)) to = Math.max(to, o.y + BODY_HEIGHT);
      done.push(b);
      const was = b.y, by = Math.max(-FLOAT, Math.min(FLOAT, to - was));
      b.fall = null;
      if (!by) continue;
      b.y = was + by;
      if (fixed.some(o => inside(b, o))) { b.y = was; continue; }
if (!p || Math.abs(p.x - b.x) >= STAND + 0.07 || Math.abs(p.z - b.z) >= STAND + 0.07) continue;
      if (s.onBody && p.grounded && Math.abs(p.y - was - BODY_HEIGHT) < 0.02) { p.y += by; p.from += by; }
    }
  }
}

/** Where a storm is now. */
export function stormBox(s: State, w: Storm): Box {
  if (!w.by) return w.box;
  const o = offsetAt({ by: w.by, period: w.period! }, s.tick), b = w.box;
  return { x0: b.x0 + o.x, x1: b.x1 + o.x, y0: b.y0 + o.y, y1: b.y1 + o.y, z0: b.z0 + o.z, z1: b.z1 + o.z };
}
/** The last moments before it strikes, from 0 up to 1. */
export function stormSoon(s: State, w: Storm): number {
  const due = w.every - turnOf(s, w.after, w.every);
  return due > STRIKE_WARNING ? 0 : 1 - (due - 1) / STRIKE_WARNING;
}
/** Whoever a storm would strike now: the highest sleeper, or the person if they are higher than every one of them. */
export function highest(s: State, w: Storm): Vec3 | null {
  const box = stormBox(s, w), under = (v: Vec3) => over(v, box) && v.y > box.y0 - 0.5 && v.y < box.y1;
  let top: Vec3 | null = null;
  for (const b of s.bodies) if (under(b) && (!top || b.y > top.y)) top = b;
  const p = s.player;
  return p && under(p) && (!top || p.y > top.y + HIGHER) ? p : top;
}
/** Strikes when it is time. True if the person was struck. `safe` says whether they cannot be now. */
export function strikes(s: State, safe: boolean, events: GameEvent[]): boolean {
  let struck = false;
  for (const w of s.level.storms ?? []) {
    const turn = turnOf(s, w.after, w.every), box = stormBox(s, w);
    if (turn === w.every - STRIKE_WARNING) events.push({ type: 'rumble', x: 0, y: box.y0, z: Math.max(box.z0, Math.min(box.z1, s.player?.z ?? Infinity)) });
    if (turn !== 0) continue;
    const at = highest(s, w), me = at !== null && at === s.player;
    events.push({ type: 'strike', ...(at && !(me && safe) ? { x: at.x, y: at.y + BODY_HEIGHT, z: at.z } : { x: box.x1 + 2, y: -1.2, z: (box.z0 + box.z1) / 2 }) });
    if (me && !safe) struck = true;
  }
  return struck;
}
