// The cold world's rules: bodies that glide and fall, ice that breaks, and wind.
import { BODY_HALF, BODY_HEIGHT, PLAYER_HALF, PLAYER_HEIGHT, type Solid } from './physics';
import { length } from './sums';
import type { Body, Box, GameEvent, State, Vec3, Wind } from './types';

/** Thin ice holds this long once touched... */
export const CRACK_TICKS = 48;
/** ...and grows back this long after breaking. */
const REGROW_TICKS = 170;
const GLIDE_KEEPS = 0.988;        // how much speed a gliding body keeps each tick on ice
const DRAG_KEEPS = 0.9;           // and on anything else
const SHELTER_REACH = 4;
const FLOAT_Y = -1.3;
const EDGE = 1e-3;

export const holds = (s: State, floe: number): boolean => s.floes[floe] <= CRACK_TICKS;
const BRUSH = 0.1;                  // how far a carried body may overlap what it brushes past
const over = (p: Vec3, b: Box, by = 0) => p.x > b.x0 - by && p.x < b.x1 + by && p.z > b.z0 - by && p.z < b.z1 + by;

export function inside(b: Vec3, s: Box): boolean {
  return b.x - BODY_HALF < s.x1 - EDGE && b.x + BODY_HALF > s.x0 + EDGE && b.z - BODY_HALF < s.z1 - EDGE && b.z + BODY_HALF > s.z0 + EDGE && b.y < s.y1 - EDGE && b.y + BODY_HEIGHT > s.y0 + EDGE;
}

/** Stops a body that is being carried along. A sleeper is a little wider than someone awake, so one left right up against a wall just touches it: that does not count. */
export const catches = (b: Vec3, s: Box): boolean => inside(b, { ...s, x0: s.x0 + BRUSH, x1: s.x1 - BRUSH, z0: s.z0 + BRUSH, z1: s.z1 - BRUSH });

/** Two bodies side by side closer than their own width, whatever their heights. */
export const hitsBody = (a: Vec3, b: Vec3): boolean => Math.abs(a.x - b.x) < 0.94 && Math.abs(a.z - b.z) < 0.94;

/** Cracks whatever is stood on, breaks it when its time is up, and lets it grow back once clear. */
export function moveFloes(s: State, events: GameEvent[]): void {
  (s.level.floes ?? []).forEach((f, i) => {
    const middle = { x: (f.x0 + f.x1) / 2, y: f.y1, z: (f.z0 + f.z1) / 2 };
    if (s.floes[i] === 0) {
      const stood = s.standingOn === i || s.bodies.some(b => !b.glide && Math.abs(b.y - f.y1) < 0.05 && over(b, f));
      if (stood) { s.floes[i] = 1; events.push({ type: 'crack', ...middle }); }
      return;
    }
    s.floes[i]++;
    if (s.floes[i] === CRACK_TICKS + 1) {
      events.push({ type: 'break', ...middle });
      for (const b of s.bodies) if (Math.abs(b.y - f.y1) < 0.05 && over(b, f)) b.fall = 0;
    } else if (s.floes[i] > CRACK_TICKS + REGROW_TICKS) {
      const blocked = (s.player && over(s.player, f, PLAYER_HALF) && s.player.y < f.y1) || s.bodies.some(b => over(b, f, BODY_HALF) && b.y < f.y1 && b.y + BODY_HEIGHT > f.y0);
      if (!blocked) s.floes[i] = 0;
    }
  });
}

/** Glides and drops the bodies that are on the move. `solids` leaves bodies out. */
export function moveBodies(s: State, solids: Solid[]): void {
  for (const b of s.bodies) {
    if (b.glide) {
      const from = { x: b.x, z: b.z };
      b.x += b.glide.vx / 60;
      b.z += b.glide.vz / 60;
      if (solids.some(o => inside(b, o)) || s.bodies.some(o => o !== b && hitsBody(o, b) && Math.abs(o.y - b.y) < 0.9)) {
        Object.assign(b, from);
        b.glide = null;
      }
    }
    if (b.glide && b.fall === null) {
      const ground = under(b, solids);
      if (!ground) b.fall = 0;
      else {
        const keeps = ground.ice ? GLIDE_KEEPS : DRAG_KEEPS;
        b.glide.vx *= keeps;
        b.glide.vz *= keeps;
        const button = s.level.buttons.find(k => length(k.x - b.x, k.z - b.z) < 0.55 && Math.abs(k.y - b.y) < 0.3);
        if (button) { b.on = button.id; b.glide = null; } else if (length(b.glide.vx, b.glide.vz) < 0.3) b.glide = null;
      }
    }
    if (b.fall !== null) drop(b, solids);
  }
}
function under(b: Body, solids: Solid[]): Solid | undefined {
  return solids.find(o => over(b, o) && Math.abs(o.y1 - b.y) < 0.05);
}
function drop(b: Body, solids: Solid[]): void {
  b.fall! -= 28 / 60;
  const y = b.y + b.fall! / 60, land = solids.filter(o => over(b, o) && o.y1 <= b.y + EDGE && o.y1 >= y).sort((a, c) => c.y1 - a.y1)[0];
  if (land) { b.y = land.y1; b.fall = null; return; }
  b.y = Math.max(y, FLOAT_Y);
  if (b.y === FLOAT_Y) { b.kind = 'float'; b.fall = null; b.glide = null; }
}

const turnOf = (s: State, w: Wind): number => (((s.tick - (w.after ?? 0)) % (w.on + w.off)) + w.on + w.off) % (w.on + w.off);
/** 1 while this wind blows, 0 in a lull. */
export const windNow = (s: State, w: Wind): number => (w.off === 0 || turnOf(s, w) < w.on ? 1 : 0);

/** The last moments of a lull, from 0 up to 1, so a gust can be seen coming. */
export const GUST_WARNING = 24;
export function windSoon(s: State, w: Wind): number {
  const due = w.on + w.off - turnOf(s, w);
  return windNow(s, w) || due > GUST_WARNING ? 0 : 1 - (due - 1) / GUST_WARNING;
}
/** Says when each gust starts. */
export function moveWinds(s: State, events: GameEvent[]): void {
  for (const w of s.level.winds ?? []) if (w.off > 0 && turnOf(s, w) === 0) events.push({ type: 'gust', x: 0, y: w.box.y0, z: Math.max(w.box.z0, Math.min(w.box.z1, s.player?.z ?? Infinity)) });
}

/** The wind's push on someone at p: nothing if a body or wall stands close by on the side it blows from. */
export function windAt(s: State, p: Vec3, solids: Solid[]): number {
  for (const w of s.level.winds ?? []) {
    if (!over(p, w.box) || p.y < w.box.y0 - 0.5 || p.y > w.box.y1 || !windNow(s, w)) continue;
    const way = Math.sign(w.push), face = p.x - way * PLAYER_HALF;
    const sheltered = solids.some(o => {
      const near = way > 0 ? face - o.x1 : o.x0 - face;
      return near > -0.6 && near < SHELTER_REACH && p.z > o.z0 - 0.3 && p.z < o.z1 + 0.3 && o.y1 > p.y + 0.4 && o.y0 < p.y + PLAYER_HEIGHT - 0.2;
    });
    if (!sheltered) return w.push;
  }
  return 0;
}
