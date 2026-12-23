import { catches, inside } from './ice';
import { hits, PLAYER_HALF, type Solid } from './physics';
import { length, wave } from './sums';
import type { Body, Box, Ferry, Scale, State, Vec3 } from './types';

const EDGE = 1e-3;
/** How far above a ferry someone can stop and still ride along. */
const RIDE_ABOVE = 6;
const TURN = 5 / 60;                // how fast a scale moves

export const offsetAt = (f: Pick<Ferry, 'by' | 'period'>, tick: number): Vec3 => {
  const k = wave(tick / f.period);
  return { x: f.by.x * k, y: f.by.y * k, z: f.by.z * k };
};
const shifted = (b: Box, o: Vec3): Box => ({ x0: b.x0 + o.x, x1: b.x1 + o.x, y0: b.y0 + o.y, y1: b.y1 + o.y, z0: b.z0 + o.z, z1: b.z1 + o.z });
const up = (y: number): Vec3 => ({ x: 0, y, z: 0 });
/** Where a ferry is now. */
export const ferryBox = (s: State, f: Ferry): Box => shifted(f.box, offsetAt(f, s.tick));

/** Something that carries people: a ferry, or one side of a scale. */
export interface Carrier { id: string; box: Box }
const sidesOf = (w: Scale, tilt: number): Carrier[] => [{ id: `${w.id}.a`, box: shifted(w.a, up(-tilt)) }, { id: `${w.id}.b`, box: shifted(w.b, up(tilt)) }];
/** Everything that carries people, where it is now. */
export function carriers(s: State): Carrier[] {
  const out: Carrier[] = (s.level.ferries ?? []).map(f => ({ id: f.id, box: ferryBox(s, f) }));
  for (const w of s.level.scales ?? []) out.push(...sidesOf(w, s.tilt[w.id]));
  return out;
}

/** What something left at p would ride on, if anything. */
export function ferryUnder(s: State, p: Vec3): string | null {
  for (const { id, box: b } of carriers(s)) {
    if (p.x > b.x0 - 0.1 && p.x < b.x1 + 0.1 && p.z > b.z0 - 0.1 && p.z < b.z1 + 0.1 && p.y > b.y1 - 0.1 && p.y < b.y1 + RIDE_ABOVE) return id;
  }
  return null;
}

/** The wheel's brake only lets go while somebody awake is aboard. Then the heavier side sinks; otherwise it levels out. */
function turnScale(s: State, w: Scale): number {
  const on = (side: string) => s.bodies.filter(b => b.on === `${w.id}.${side}`).length + (s.player && s.riding === `${w.id}.${side}` ? 1 : 0);
  const awake = s.player !== null && s.riding !== null && s.riding.startsWith(`${w.id}.`);
  const to = awake ? Math.max(-w.most, Math.min(w.most, (on('a') - on('b')) * w.step)) : 0, was = s.tilt[w.id];
  return was + Math.max(-TURN, Math.min(TURN, to - was));
}
/** A body on a scale, put where it would be with the scale level. */
export function levelled(s: State, b: Body): Body {
  for (const w of s.level.scales ?? []) if (b.on === `${w.id}.a`) return { ...b, y: b.y + s.tilt[w.id] }; else if (b.on === `${w.id}.b`) return { ...b, y: b.y - s.tilt[w.id] };
  return b;
}

/** Moves each ferry and scale on to this tick, with everyone on it. `fixed` is everything solid that stays put. */
export function moveFerries(s: State, fixed: Solid[]): void {
  for (const f of s.level.ferries ?? []) {
    const was = offsetAt(f, s.tick - 1), now = offsetAt(f, s.tick);
    carry(s, { id: f.id, box: ferryBox(s, f) }, { x: now.x - was.x, y: now.y - was.y, z: now.z - was.z }, fixed);
  }
  for (const w of s.level.scales ?? []) {
    const was = s.tilt[w.id], now = turnScale(s, w), [a, b] = sidesOf(w, now);
    s.tilt[w.id] = now;
    carry(s, a, up(was - now), fixed);
    carry(s, b, up(now - was), fixed);
  }
}
/** Brings everyone on something along as it moves by `by`. */
function carry(s: State, { id, box }: Carrier, by: Vec3, fixed: Solid[]): void {
  const p = s.player;
  for (const b of s.bodies) if (b.on === id) {
    const from = { x: b.x, y: b.y, z: b.z };
    b.x += by.x; b.y += by.y; b.z += by.z;
    // Caught on something: it stays here from now on, and the ferry goes on without it.
    if (fixed.some(o => (by.x || by.z ? inside : catches)(b, o))) { Object.assign(b, from); b.on = null; }
  }
  if (!p) return;
  if (s.riding === id) {
    for (const k of ['x', 'y', 'z'] as const) {
      p[k] += by[k];
      if (fixed.some(o => hits(p, shy(o)))) p[k] -= by[k];
    }
    p.from += by.y;
  }
  if (hits(p, box)) shove(p, box, fixed);
}
/** A touch smaller, so resting against something does not count as being inside it. */
const shy = (o: Box): Solid => ({ x0: o.x0 + EDGE, x1: o.x1 - EDGE, y0: o.y0 + EDGE, y1: o.y1 - EDGE, z0: o.z0 + EDGE, z1: o.z1 - EDGE });

/** Someone in the way goes to the nearest clear side, or up on top. */
function shove(p: Vec3, b: Box, fixed: Solid[]): void {
  const out = PLAYER_HALF + EDGE, { x, y, z } = p;
  const ways: Vec3[] = [{ x: b.x0 - out, y, z }, { x: b.x1 + out, y, z }, { x, y, z: b.z0 - out }, { x, y, z: b.z1 + out }, { x, y: b.y1, z }];
  const far = (w: Vec3) => length(w.x - x, w.y - y, w.z - z);
  const clear = ways.sort((a, c) => far(a) - far(c)).find(w => !fixed.some(o => hits(w, shy(o))));
  Object.assign(p, clear ?? { x, y: b.y1, z });
}
