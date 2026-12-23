import { tideLevel } from '../src/sim/fire';
import { airLevel } from '../src/sim/sky';
import type { Player } from '../src/sim/types';
import type { Pilot } from './pilot';

/** Take off here, going forward (z gets smaller). */
export const from = (z: number) => (p: Player) => p.z <= z + 0.12 && p.z > z - 0.4;
/** Stop at the very top of a jump. */
export const atTop = (p: Player) => !p.grounded && p.vy < 0.4;

/** Builds `steps` steps against a cliff at z `face` and gets on top of it, at height `top`. */
export function climb(p: Pilot, x: number, face: number, steps: number, top: number): void {
  const first = p.s.bodies.length;
  for (let k = 0; k <= steps; k++) {
    p.go(x, face + 2);
    for (const b of p.s.bodies.slice(first)) p.go(x, b.z, { jumpAt: q => q.y < b.y + 0.9 });
    if (k < steps) p.go(x, face + 0.8, { jumpAt: () => true, stepAt: atTop });
    else p.go(x, face - 1.3, { jumpAt: q => q.y < top - 0.1 });
  }
}

/** Crosses a gap from z `edge` to `far` on `count` bodies: falling in each time, or stopping in mid-air `hang` on. */
export function cross(p: Pilot, x: number, edge: number, far: number, count: number, hang = 0): void {
  const first = p.s.bodies.length;
  for (let k = 0; k <= count; k++) {
    let last = edge;
    p.go(x, edge + 1.5);
    for (const b of p.s.bodies.slice(first)) { p.go(x, b.z, { jumpAt: from(last) }); last = b.z; }
    const out = last;
    if (k === count) p.go(x, far - 1, { jumpAt: from(out) });
    else p.go(x, far - 1, { jumpAt: from(out), stepAt: hang ? q => !q.grounded && q.z < out - hang : undefined });
  }
}

/** Crosses a blizzard from z `start` to `end`, each person sheltering behind the ones before. */
function shelter(p: Pilot, wind: number, start: number, end: number, count: number): void {
  const way = Math.sign(p.s.level.winds![wind].push), first = p.s.bodies.length, edge = -way * 4.2;
  for (let k = 0; k <= count; k++) {
    p.go(edge, start + 0.6).lull(wind);
    for (const b of p.s.bodies.slice(first)) p.go(b.x + way * 1.15, b.z).lull(wind);
    const last = p.s.bodies.length > first ? p.s.bodies[p.s.bodies.length - 1].z : start;
    if (k < count) p.go(edge, last - 8, { stepAt: q => q.z < last - 4.2 }); else p.go(edge, end - 1.2);
  }
}
/** Hops across thin ice without stopping. */
export function hop(p: Pilot, ...floes: [number, number][]): void {
  for (const [x, z] of floes) p.go(x, z, { jumpAt: q => q.z - z < 3.1 && q.z - z > 1.5 });
}

/** Runs a flooding road from z `start` to `end`, waiting out the lava on the backs of those who went before. Each run starts with a leap as the lava begins to drain. */
export function wade(p: Pilot, tide: number, start: number, end: number, count: number, x = 0): void {
  const first = p.s.bodies.length;
  for (let k = 0; k <= count; k++) {
    p.go(x, start + 0.2).draining(tide);
    let last = start;
    const leap = (extra: (q: Player) => boolean = () => false) => ({ jumpAt: (q: Player) => q.z > last - 0.5 || extra(q) });
    for (const b of p.s.bodies.slice(first)) { p.go(x, b.z, leap(q => q.y < b.y + 0.9 && q.z < b.z + 1.6)).draining(tide); last = b.z; }
    if (k < count) { p.go(x, last - 10.5, leap()); p.stay(x, last - 10.5); } else p.go(x, end - 1.2, leap(q => q.z < end + 1.6 && q.z > end + 0.2));
  }
}
/** Goes over a body that plugs a wall of fire, and on to z `to`. */
export function over(p: Pilot, b: { x: number; y: number; z: number }, to: number): void {
  p.go(b.x, b.z + 1.2).go(b.x, b.z, { jumpAt: q => q.y < b.y + 0.9 }).go(b.x, to, { jumpAt: q => q.z > b.z - 0.6 });
}
/** Walks into a wall of fire, then the next goes over the body. */
export function plug(p: Pilot, x: number, z: number): void {
  p.go(x, z - 3);
  const b = p.s.bodies[p.s.bodies.length - 1];
  over(p, b, z - 2);
}

/** `count` sleepers in rising air, one on another, then a ride up and over a wall at z `face`, onto its top. */
export function float(p: Pilot, draft: number, count: number, face: number, start = 3.6, storm = -1): void {
  const { box } = p.s.level.drafts![draft], z = (box.z0 + box.z1) / 2;
  for (let k = 0; k <= count; k++) {
    p.go(0, z + start);
    if (k) { p.settled(draft); if (storm >= 0) p.struck(storm); p.go(0, z + 1.7); }
    for (let up = 1; up <= k; up++) p.go(0, z, { jumpAt: q => q.y < box.y0 + up - 0.1 && q.z < z + 1.8 });
    if (k < count) p.stay(0, z);
  }
  soar(p, draft, face);
}
/** From the back of a sleeper: waits for the top, then leaps to the far side of `face`. */
export function soar(p: Pilot, draft: number, face: number): void {
  const d = p.s.level.drafts![draft];
  p.until(s => airLevel(s, d) > d.box.y1 - 0.02).wait(3);
  const from = p.s.player!.y;
  p.go(0, face - 1.4, { jumpAt: q => q.y < from + 0.1 && q.y > from - 0.3 });
}
/** Leaps out to the sleeper rising out of the clouds in a gap, from z `edge`. */
export function hopTo(p: Pilot, draft: number, edge: number): void {
  const { box } = p.s.level.drafts![draft], it = p.s.bodies.find(b => b.z < box.z1 && b.z > box.z0)!;
  p.until(() => it.y < 0).until(() => it.y > box.y1 - 0.05).go(() => it.x, () => it.z, { jumpAt: from(edge) });
}
/** Boards the right-hand side of some scales, at x, and waits to be lifted by `up`. */
export function rise(p: Pilot, x: number, z: number, id: string, up: number): void { p.go(x, z + 3.2).go(x, () => z).until(s => s.tilt[id] > up - 0.01); }
/** Up on the scales, one stops in mid-air by the wall at z `face`; the next goes up and over. */
function ledge(p: Pilot, id: string, z: number, face: number, top: number): void {
  rise(p, 2.3, z, id, 4.5);
  p.go(2.3, face + 0.35, { jumpAt: () => true, stepAt: q => atTop(q) && q.z < face + 0.6 });
  const b = p.s.bodies[p.s.bodies.length - 1];
  rise(p, 2.3, z, id, 4.5);
  p.go(b.x, b.z, { jumpAt: q => q.y < b.y + 0.9 }).go(b.x, face - 1.4, { jumpAt: q => q.y < top - 0.1 });
}
/** Gets as far as z and stops there, or is struck on the way: either way, somebody sleeps up there. */
export function perch(p: Pilot, z: number): void { const { gen } = p.s; p.go(0, z); if (p.s.gen === gen) p.stop(); }
/** Up a cliff at z `face` in a storm, on `steps` steps. Then one stops on top to take the lightning, and the next comes up. `back` brings each new person to the cliff. */
export function climbUnder(p: Pilot, storm: number, face: number, top: number, steps: number, back: () => void = () => {}, start = 0): void {
  const first = p.s.bodies.length;
  for (let k = 0; k <= steps + 1; k++) {
    if (k) back();
    // Nobody takes the lightning for the first one, who has to dash in from outside, at z `start`.
    if (start && !k) p.go(0, start).struck(storm).go(0, face + 2); else p.go(0, face + 2).struck(storm);
    for (const b of p.s.bodies.slice(first, first + steps)) p.go(0, b.z, { jumpAt: q => q.y < b.y + 0.9 });
    if (k < steps) p.go(0, face + 0.8, { jumpAt: () => true, stepAt: atTop });
    else { p.go(0, face - 1.3, { jumpAt: q => q.y < top - 0.1 }); if (k === steps) perch(p, face - 6); }
  }
}
/** Stops on a side of some scales, at x. */
export const weigh = (p: Pilot, x: number, z: number): void => { p.go(x, z + 3.2).go(x, z).stop(); };

/** The fewest bodies I know of for each level. */
export const SOLUTIONS: Record<number, (p: Pilot) => void> = {
  1: p => {
    cross(p, 0, -6, -14.5, 1);
    climb(p, 3, -24, 1, 2.9);
    p.go(-2.5, -32).go(-2.5, -39, { jumpAt: from(-34) }).go(2.1, -45.5, { jumpAt: from(-40.5) }).go(0, -52, { jumpAt: from(-47) });
    cross(p, 0, -60, -75, 2);
    climb(p, 0, -84, 2, 5.2);
    p.go(0, -97);
  },
  2: p => {
    cross(p, 0, -5, -13.5, 1);
    p.go(0, -29.5, { jumpAt: from(-23) });
    const b = p.s.bodies[1], toIsle = () => p.go(0, b.z, { jumpAt: from(-23) }).go(0, -31, { jumpAt: from(b.z) });
    toIsle().go(0, -38.5, { jumpAt: from(-32) });
    const c = p.s.bodies[2];
    toIsle().go(0, c.z, { jumpAt: from(-32) }).go(0, -40, { jumpAt: from(c.z) });
    p.go(0, -44.5).go(0, -49.2, { jumpAt: from(-46), stepAt: q => !q.grounded && q.z < -48.5 });
    const step = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -44.5).go(0, step.z, { jumpAt: from(-46) }).go(0, -51, { jumpAt: q => q.y < 2.8 });
    p.go(-2.3, -56).go(-2.3, -63.9).go(2.3, -65.5, { jumpAt: q => q.x < -1.2 && q.x > -2.1 }).go(2.3, -72);
    cross(p, 0, -78.5, -93, 2);
    cross(p, 0, -101, -111, 1);
    p.go(0, -117).board('raft').until(() => p.out('raft') > 0.97);
    p.go(0, -141);
  },
  3: p => {
    p.stay(-3.2, -3);
    p.go(1.5, -7).go(1.5, -11);
    p.stay(-3.6, -19);
    p.stay(0.9, -17.8);
    p.go(-0.8, -17.8).go(0.9, -17.8, { jumpAt: q => q.x > -0.6 && q.y < 0.5 }).go(3.9, -17.8, { jumpAt: q => q.x < 1.3 && q.y > 0.5 });
    p.stay(3.9, -17.8);
    p.go(-1.5, -14).go(-1.5, -29).go(1.5, -29).go(1.5, -35);
    p.go(2.3, -40).board('side').until(() => p.out('side') > 0.97);
    p.stay(16.8, -40);
    p.go(-1.5, -45).go(-1.5, -54.5);
    const first = p.s.bodies.length;
    for (let k = 0; k < 3; k++) {
      p.dash(-1.5, -60).go(3.5, -62.4);
      for (const b of p.s.bodies.slice(first)) p.go(3.5, b.z, { jumpAt: q => q.y < b.y + 0.9 });
      if (k < 2) p.go(3.5, -63.2, { jumpAt: () => true, stepAt: atTop });
    }
    p.go(3.5, -66, { jumpAt: q => q.y < 5.1 }).stay(3.5, -66);
    p.dash(-1.5, -60).go(0, -70).go(0, -90);
    p.board('last').stay(() => p.s.player!.x, () => p.s.player!.z);
    const rider = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -90).board('last').go(() => rider.x, () => rider.z, { jumpAt: q => q.y < 0.9 }).until(() => p.out('last') > 0.97);
    p.go(0, -106, { jumpAt: q => q.y < 2.8 }).dash(0, -110.5).dash(0, -113.5).go(0, -119);
  },
  4: p => {
    const lanes = () => p.dash(0, -15).dash(0, -18.5).dash(0, -22);
    climb(p, 0, -8, 2, 5.2);
    lanes();
    p.go(0, -36, { jumpAt: from(-27), stepAt: q => !q.grounded && q.z < -31.8 });
    const hung = p.s.bodies[p.s.bodies.length - 1];
    lanes();
    p.go(0, hung.z, { jumpAt: from(-27) }).go(0, -38, { jumpAt: from(hung.z) });
    p.go(0, -46.5).board('lift').stay(() => p.s.player!.x, () => p.s.player!.z);
    const rider = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -46.5).board('lift').go(rider.x, rider.z, { jumpAt: q => q.y < rider.y + 0.9 }).until(() => p.out('lift') > 0.97);
    p.go(0, -53.5, { jumpAt: q => q.y < 12.2 });
    cross(p, 0, -64, -79, 2, 4.8);
    climb(p, 0, -91, 3, 19.4);
    p.dash(0, -98).go(0, -105);
  },
  5: p => {
    cross(p, 0, -15, -23.5, 1);
    p.stay(-3.6, -41);
    p.go(2, -47.5).go(2, -54);
    climb(p, -2, -67, 1, 2.9);
    cross(p, 0, -85, -95, 1, 4.8);
    const beams = () => p.go(-2.5, -101).go(-2.4, -109.3).go(2.4, -109.6, { jumpAt: q => q.x < -1 });
    beams().go(2.5, -117.5).go(2.5, -130, { jumpAt: from(-119) });
    const float = p.s.bodies[p.s.bodies.length - 1];
    beams().go(2.5, -117.5).go(2.5, float.z, { jumpAt: from(-119) }).go(2.5, -130.5, { jumpAt: from(float.z) });
    climb(p, 0, -142, 2, 5.2);
    p.go(0, -155);
  },
  6: p => {
    const out = () => hop(p, [-1.5, -6.8], [1.5, -10.9], [-1.5, -15]);
    out();
    p.go(-1.5, -25, { jumpAt: from(-16.2) });
    const a = p.s.bodies[0];
    p.wait(200);
    out();
    p.go(-1.5, a.z, { jumpAt: from(-16.2) }).go(-1.5, -26, { jumpAt: from(a.z) });

    const toLedge = () => hop(p, [-1.2, -33.8], [1.2, -37.6]);
    toLedge();
    p.go(1.2, -38.7, { jumpAt: () => true, stepAt: atTop });
    const b = p.s.bodies[1];
    p.wait(200);
    toLedge();
    p.go(1.2, b.z, { jumpAt: q => q.y < b.y + 0.9 }).go(1.2, -41, { jumpAt: q => q.y < 2.8 });

    p.go(0, -45.5).go(0, -57, { jumpAt: from(-46.5) });
    const c = p.s.bodies[2], toFloe = () => p.go(0, -45.5).go(0, c.z, { jumpAt: from(-46.5) }).go(0, -58.5, { jumpAt: from(c.z) });
    toFloe().go(0, -69, { jumpAt: from(-60.2) });
    const d = p.s.bodies[3];
    p.wait(200);
    toFloe().go(0, d.z, { jumpAt: from(-60.2) }).go(0, -70.5, { jumpAt: from(d.z) });

    const run = () => { hop(p, [-2, -79.4], [1.6, -83], [-1.6, -87], [2, -91], [-1, -94.8], [1.5, -98.4]); p.go(1, -102.4, { jumpAt: q => q.z > -99.9 }); };
    run();
    p.go(1, -112, { jumpAt: from(-104) });
    const e = p.s.bodies[4];
    p.wait(200);
    run();
    p.go(1, e.z, { jumpAt: from(-104) }).go(1, -113.6, { jumpAt: from(e.z) });

    const first = p.s.bodies.length;
    for (let k = 0; k <= 2; k++) {
      p.wait(200);
      hop(p, [-1.4, -121.9], [1.2, -125.6]);
      for (const o of p.s.bodies.slice(first)) p.go(1.2, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 2) p.go(1.2, -126.8, { jumpAt: () => true, stepAt: atTop }); else p.go(1.2, -129, { jumpAt: q => q.y < 5.1 });
    }
    cross(p, 0, -136, -146, 1, 4.8);
    p.go(0, -155);
  },
  7: p => {
    const bridge = () => p.go(-1.2, -4).lull(0).go(-1.2, -10.5).lull(0).go(-1, -21);
    bridge();
    p.go(0, -25).go(0, -26.2, { jumpAt: () => true, stepAt: atTop });
    bridge();
    const a = p.s.bodies[0];
    p.go(0, a.z + 1.2).go(0, a.z, { jumpAt: q => q.y < a.y + 0.9 }).go(0, -28.5, { jumpAt: q => q.y < 2.8 });
    shelter(p, 1, -32, -47, 2);
    p.go(0, -51.5).lull(2);
    p.go(0, -62, { jumpAt: from(-53), stepAt: q => !q.grounded && q.z < -57.8 });
    const b = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -51.5).lull(2).go(0, b.z, { jumpAt: from(-53) }).go(0, -64.5, { jumpAt: from(b.z) });
    p.go(1, -69.2).lull(3).stay(3.4, -80);
    p.go(0, -69.2).lull(3).go(0, -86).go(0, -93.5);
    shelter(p, 4, -96, -114.5, 3);
    climb(p, 0, -122, 2, 8.1);
    p.go(0, -135);
  },
  8: p => {
    const lanes = () => p.dash(0, -8, 3).dash(0, -13, 3);
    lanes();
    p.go(0, -28, { jumpAt: from(-20) });
    const a = p.s.bodies[0];
    lanes();
    p.go(0, a.z, { jumpAt: from(-20) }).go(0, -29.5, { jumpAt: from(a.z) });
    const first = p.s.bodies.length;
    for (let k = 0; k <= 2; k++) {
      p.wait(200);
      hop(p, [-1.4, -37.9], [1.2, -41.8]);
      for (const o of p.s.bodies.slice(first)) p.go(1.2, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 2) p.go(1.2, -43, { jumpAt: () => true, stepAt: atTop }); else p.go(1.2, -45.5, { jumpAt: q => q.y < 5.1 });
    }
    shelter(p, 0, -49, -64, 2);
    p.go(0, -68.5).board('lift').stay(() => p.s.player!.x, () => p.s.player!.z);
    const rider = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -68.5).board('lift').go(rider.x, rider.z, { jumpAt: q => q.y < rider.y + 0.9 }).until(() => p.out('lift') > 0.97);
    p.go(0, -75.5, { jumpAt: q => q.y < 12.2 });
    const sky: { x: number; z: number }[] = [];
    for (let k = 0; k <= 2; k++) {
      let last = -90;
      p.go(0, -88.5).lull(1);
      for (const o of sky) { p.go(o.x, o.z, { jumpAt: from(last) }); last = o.z; }
      if (k < 2) { p.go(0, -106, { jumpAt: from(last), stepAt: q => !q.grounded && q.z < last - 4.7 }); sky.push(p.s.bodies[p.s.bodies.length - 1]); } else p.go(0, -106, { jumpAt: from(last) });
    }
    climb(p, 0, -114, 2, 17.5);
    p.go(-3, -117).lull(2).go(-2, -126).dash(0, -129).go(0, -133);
  },
  9: p => {
    float(p, 0, 1, -10);
    float(p, 1, 2, -30);
    p.go(0, -36).go(0, -41.2, { jumpAt: from(-37) });
    p.go(0, -36); hopTo(p, 2, -37); p.go(0, -45.6, { jumpAt: q => q.z < -41.6 && q.z > -42.3 });
    p.go(0, -36); hopTo(p, 2, -37);
    const far = p.s.bodies[p.s.bodies.length - 1];
    p.go(() => far.x, () => far.z, { jumpAt: q => q.z < -41.6 && q.z > -42.3 }).go(0, -51.5, { jumpAt: q => q.z < -46 && q.z > -46.7 });
    for (let k = 0; k <= 2; k++) {
      p.go(0, -60).go(-1.4, -62.5);
      p.wait(170); hop(p, [-1.4, -66.9], [1.2, -70.8]); p.go(0, -75.5, { jumpAt: q => q.z > -72 && q.z < -71 });
      p.go(0, -77.6);
      if (k) p.settled(4).go(0, -79.5);
      for (let up = 1; up <= k; up++) p.go(0, -81.2, { jumpAt: q => q.y < 6 + up - 0.1 && q.z < -79.4 });
      if (k < 2) p.stay(0, -81.2);
    }
    soar(p, 4, -83);
    p.go(0, -89).go(0, -94, { jumpAt: from(-90) });
    for (let k = 0; k <= 2; k++) {
      p.go(0, -89); hopTo(p, 5, -90); p.go(0, -99.6, { jumpAt: q => q.z < -94.4 && q.z > -95.1 });
      p.go(0, -103.6);
      if (k) p.settled(6).go(0, -105.5);
      for (let up = 1; up <= k; up++) p.go(0, -107.2, { jumpAt: q => q.y < 17 + up - 0.1 && q.z < -105.4 });
      if (k < 2) p.stay(0, -107.2);
    }
    soar(p, 6, -109);
    p.go(0, -118);
  },
  10: p => {
    p.go(0, 1).struck(0); perch(p, -8);
    p.go(0, -20);
    climbUnder(p, 1, -33, 3.2, 1, () => {}, -25.8); p.go(0, -51.8);
    for (let k = 0; k <= 2; k++) {
      p.go(0, -54.5).passed(2);
      let last = -56;
      for (const b of p.s.bodies.filter(o => o.z < -56 && o.z > -70)) { p.go(0, b.z, { jumpAt: from(last) }); last = b.z; }
      const out = last;
      if (k < 2) p.go(0, -72, { jumpAt: from(out), stepAt: q => !q.grounded && q.z < out - 4.8 }); else p.go(0, -72, { jumpAt: from(out) });
    }
    p.go(0, -76.2).struck(3).go(0, -84.2).go(0, -86, { jumpAt: q => q.y < 5 }); if (p.s.player!.z < -84) p.stop();
    p.go(0, -75).struck(3).go(0, -92, { jumpAt: q => q.y < 5 && q.z < -83 }); climbUnder(p, 3, -94, 8.4, 1, () => p.go(0, -92, { jumpAt: q => q.y < 5 && q.z < -83 })); p.go(0, -112);
    float(p, 0, 2, -126, 3.6, 4);
    perch(p, -134);
    p.go(0, -120.6).settled(0).struck(4).go(0, -122.5);
    for (let up = 1; up <= 2; up++) p.go(0, -124.2, { jumpAt: q => q.y < 8.4 + up - 0.1 && q.z < -122.4 });
    soar(p, 0, -126); p.go(0, -146.5);
  },
  11: p => {
    p.go(-2.3, -3).go(-2.3, -9.5, { jumpAt: from(-4) }).stop();
    p.go(2.3, -3).go(2.3, -9, { jumpAt: from(-4) }).go(2.3, -16.5, { jumpAt: from(-11.8) });
    weigh(p, -3.2, -29.2); weigh(p, -1.6, -29.2);
    rise(p, 2.3, -29.2, 'two', 4.5); p.go(2.3, -33.5, { jumpAt: q => q.y < 14.3 });
    for (const x of [-3.4, -2.3, -1.2]) { p.go(x, -44); weigh(p, x, -52.2); }
    p.go(2.3, -44); rise(p, 2.3, -52.2, 'three', 8); p.go(2.3, -56.5, { jumpAt: q => q.y < 18.2 });
    p.go(0, -61).go(0, -70, { jumpAt: from(-62), stepAt: q => !q.grounded && q.z < -66.8 });
    const first = p.s.bodies[p.s.bodies.length - 1], out = (x: number) => { p.go(0, -61).go(first.x, first.z, { jumpAt: from(-62) }).go(x, -72.2, { jumpAt: q => q.z > -68.4 && q.z < first.z }); };
    out(-2.3); p.stop();
    out(2.3); p.go(2.3, -80, { jumpAt: from(-74.4), stepAt: q => !q.grounded && q.z < -78.8 });
    const next = p.s.bodies[p.s.bodies.length - 1];
    out(2.3); p.go(2.3, next.z, { jumpAt: from(-74.4) }).go(2.3, -84, { jumpAt: q => q.y < 20.3 });
    weigh(p, -3.2, -94.2); weigh(p, -1.6, -94.2);
    ledge(p, 'five', -94.2, -96.6, 28.8);
    p.go(0, -106.5);
  },
  12: p => {
    const out = () => { p.go(-1.4, -4.5).wait(170); hop(p, [-1.4, -8.9], [1.2, -12.8]); p.go(0, -16.4, { jumpAt: q => q.z > -14 && q.z < -13 }); };
    out(); climbUnder(p, 0, -26, 6.2, 1, out, -18.6); p.go(0, -44);
    p.go(0, -48).go(0, -53.1, { jumpAt: from(-49) });
    for (let k = 0; k <= 2; k++) {
      p.go(0, -48); hopTo(p, 0, -49); p.go(0, -58.6, { jumpAt: q => q.z < -53.5 && q.z > -54.2 });
      p.go(0, -62.6);
      if (k) p.settled(1).go(0, -64.5);
      for (let up = 1; up <= k; up++) p.go(0, -66.2, { jumpAt: q => q.y < 9.8 + up - 0.1 && q.z < -64.4 });
      if (k < 2) p.stay(0, -66.2);
    }
    soar(p, 1, -68);
    weigh(p, -3.2, -79.2); weigh(p, -1.6, -79.2);
    const up = () => { p.go(2.3, -74.8).struck(1); rise(p, 2.3, -79.2, 'low', 4.5); p.go(2.3, -83.4, { jumpAt: q => q.y < 24.3 }); };
    const { gen } = p.s;
    up(); if (p.s.gen === gen) perch(p, -88);
    up(); p.go(0, -98.5);
    for (let k = 0; k <= 2; k++) {
      p.go(0, -99.6).passed(2);
      let last = -101;
      for (const b of p.s.bodies.filter(o => o.z < -101 && o.z > -115)) { p.go(0, b.z, { jumpAt: from(last) }); last = b.z; }
      const edge = last;
      if (k < 2) p.go(0, -117, { jumpAt: from(edge), stepAt: q => !q.grounded && q.z < edge - 4.8 }); else p.go(0, -117, { jumpAt: from(edge) });
    }
    float(p, 2, 1, -128);
    const again = () => { p.go(0, -122.6).settled(2).go(0, -124.5).go(0, -126.2, { jumpAt: q => q.y < 25.4 && q.z < -124.4 }); soar(p, 2, -128); };
    weigh(p, -3.2, -137.2); again(); weigh(p, -1.6, -137.2); again();
    rise(p, 2.3, -137.2, 'high', 4.5); p.go(2.3, -141.5, { jumpAt: q => q.y < 36 }).go(0, -149.5);
  },
  13: p => {
    cross(p, 0, -4, -18.5, 2);
    p.go(0, -28);
    plug(p, 0, -30);
    const a = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -36.5);
    const b = p.s.bodies[p.s.bodies.length - 1];
    over(p, a, -32);
    over(p, b, -38.5);
    const first = p.s.bodies.length;
    for (let k = 0; k <= 2; k++) {
      p.go(0, -49.5).flameOut(p.s.level.jets!.findIndex(j => j.z === -51)).go(0, -61.5);
      for (const o of p.s.bodies.slice(first)) p.go(0, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 2) p.go(0, -63.2, { jumpAt: () => true, stepAt: atTop }); else p.go(0, -65.3, { jumpAt: q => q.y < 5.1 });
    }
    wade(p, 0, -69.5, -103.5, 2);
    const last = p.s.level.jets!.findIndex(j => j.z === -110.5), next = p.s.bodies.length;
    for (let k = 0; k <= 2; k++) {
      p.go(0, -109).flameOut(last).go(0, -113);
      for (const o of p.s.bodies.slice(next)) p.go(0, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 2) p.go(0, -114.2, { jumpAt: () => true, stepAt: atTop }); else p.go(0, -116.3, { jumpAt: q => q.y < 10.3 });
    }
    p.go(0, -132).go(0, -137, { jumpAt: from(-133) });
    const ride = () => { p.go(0, -132); hopTo(p, 0, -133); p.go(0, -142.6, { jumpAt: q => q.z < -137.4 && q.z > -138.1 }).go(0, -146.6); };
    for (let k = 0; k <= 3; k++) {
      ride();
      if (k) p.settled(1).go(0, -148.5);
      for (let up = 1; up <= Math.min(k, 2); up++) p.go(0, -150.2, { jumpAt: q => q.y < 13.4 + up - 0.1 && q.z < -148.4 });
      if (k < 2) { p.stay(0, -150.2); continue; }
      soar(p, 1, -152);
      if (k === 2) p.go(0, -167); else over(p, p.s.bodies[p.s.bodies.length - 1], -166);
    }
    p.go(0, -176);
  },
  14: p => {
    const out = () => { p.wait(200); hop(p, [-1.5, -6.8], [1.5, -10.9], [-1.5, -15]); };
    for (let k = 0; k <= 2; k++) {
      let last = -16.2;
      out();
      for (const o of p.s.bodies) { p.go(-1.5, o.z, { jumpAt: from(last) }); last = o.z; }
      p.go(-1.5, -31.8, { jumpAt: from(last) });
    }
    p.go(-1.5, -44);
    const b = p.s.bodies[p.s.bodies.length - 1], left = () => p.go(b.x + 1.3, -40).go(b.x + 1.3, -44.5);
    left().go(1.5, -45).go(1.5, -50);
    const c = p.s.bodies[p.s.bodies.length - 1];
    left().go(c.x - 1.3, -46).go(c.x - 1.3, -51).flameOut(4).go(0, -58);
    const first = p.s.bodies.length;
    for (let k = 0; k <= 2; k++) {
      p.wait(200);
      hop(p, [-1.2, -65.1], [1.2, -68.9]);
      for (const o of p.s.bodies.slice(first)) p.go(1.2, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 2) p.go(1.2, -70, { jumpAt: () => true, stepAt: atTop }); else p.go(1.2, -72.5, { jumpAt: q => q.y < 5.1 });
    }
    p.go(0, -77).board('raft').stay(() => p.s.player!.x, () => p.s.player!.z);
    const d = p.s.bodies[p.s.bodies.length - 1];
    p.go(1.2, -77).board('raft').go(() => d.x + 1.25, () => d.z, { maxTicks: 60 }).until(() => d.z < -87);
    p.go(() => d.x - 1.25, () => d.z).until(() => p.out('raft') > 0.97).go(0, -104.5);
    climb(p, 0, -109, 3, 12.3);
    const vents = p.s.level.jets!.findIndex(j => j.z === -114.5), steps = p.s.bodies.slice(-3);
    p.go(0, -113).flameOut(vents).go(-1, -121);
    const e = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -107);
    for (const o of steps) p.go(o.x, o.z, { jumpAt: q => q.y < o.y + 0.9 });
    p.go(0, -110.3, { jumpAt: q => q.y < 12.2 }).go(e.x + 1.3, -113).flameOut(vents).go(e.x + 1.3, -121.5).go(0, -127);
    for (const x of [-3.4, -2.3, -1.2]) { p.go(x, -140); weigh(p, x, -149.2); }
    const up = () => { p.go(2.3, -140); rise(p, 2.3, -149.2, 'dip', 7); p.go(2.3, -153.5, { jumpAt: q => q.y < 13.5 }); };
    up(); p.go(1, -162);
    const f = p.s.bodies[p.s.bodies.length - 1];
    up(); p.go(f.x - 1.3, -157).go(f.x - 1.3, -162).go(0, -169);
  },
  15: p => {
    wade(p, 0, 0, -34, 2);
    p.go(0, -43);
    plug(p, 0, -45);
    const w = p.s.bodies[p.s.bodies.length - 1], floats: { z: number }[] = [];
    for (let k = 0; k <= 2; k++) {
      let last = -50;
      if (k) over(p, w, -47);
      p.go(0, -48.5);
      for (const o of floats) { p.go(0, o.z, { jumpAt: from(last) }); last = o.z; }
      p.go(0, -65.5, { jumpAt: from(last) });
      if (k < 2) floats.push(p.s.bodies[p.s.bodies.length - 1]);
    }
    const first = p.s.bodies.length;
    for (let k = 0; k <= 3; k++) {
      p.go(0, -70.2).ebb(1);
      for (const b of p.s.bodies.slice(first)) p.go(0, b.z, { jumpAt: q => q.y < b.y + 0.9 && q.z < b.z + 1.3 });
      if (k < 3) p.go(0, -80.2, { jumpAt: q => q.z < -79.4, stepAt: q => q.z < -79 && atTop(q) }); else p.go(0, -82.5, { jumpAt: q => q.y < 6.4 });
    }
    const start = p.s.bodies.length;
    const isle = (x: number, z: number) => p.go(x, z, { jumpAt: q => q.y < 6.6 && q.z < z + 1.6 && q.z > z + 0.6 }).draining(2);
    p.go(1.3, -87.8).draining(2).stay(1.3, -101);
    p.go(0, -87.8).draining(2).go(0, -110);
    const shield = p.s.bodies[start + 1];
    p.go(1.3, -87.8).draining(2);
    isle(1.3, -101).stay(shield.x + 1.3, -119);
    const far = p.s.bodies[start + 2];
    p.go(1.3, -87.8).draining(2);
    isle(1.3, -101);
    isle(far.x, far.z).go(0, -137.2, { jumpAt: q => q.z < -134.4 && q.z > -135.8 });
    cross(p, 0, -143, -158, 2, 4.8);
    p.go(0, -168);
    // Two islands, then two sleepers in the air by the wall. The last stretch waits until the lava and the air are both on their way down.
    const { box } = p.s.level.drafts![0], tide = p.s.level.tides![3], islands: { x: number; y: number; z: number }[] = [];
    const both = () => p.until(s => airLevel(s, p.s.level.drafts![0]) > box.y1 - 0.01 && tideLevel(s, tide) > tide.box.y1 - 0.01).draining(3);
    for (let k = 0; k <= 4; k++) {
      let last = -176;
      const off = (q: Player) => q.z > last - 0.5;
      p.go(0, -175.8).draining(3);
      for (const b of islands) {
        p.go(0, b.z, { jumpAt: q => off(q) || (q.y < b.y + 0.9 && q.z < b.z + 1.6) }); last = b.z;
        if (last < -195) both(); else p.draining(3);
      }
      if (k < 2) { p.go(0, -188.7 - 12.5 * k, { jumpAt: off }).stop(); islands.push(p.s.bodies[p.s.bodies.length - 1]); continue; }
      p.go(0, -210.4, { jumpAt: off });
      for (let up = 1; up <= k - 2; up++) p.go(0, -212.2, { jumpAt: q => q.y < 5.7 + up - 0.1 && q.z < -210.2 });
      if (k < 4) p.stay(0, -212.2);
    }
    soar(p, 0, -214);
    p.go(0, -225);
  },
  16: p => {
    const lanes = () => p.dash(0, -2).dash(0, -7);
    lanes();
    p.go(0, -18);
    const a = p.s.bodies[0];
    lanes();
    over(p, a, -17.5);
    p.go(0, -29.5, { jumpAt: from(-20) });
    const f = p.s.bodies[1];
    lanes();
    over(p, a, -17.5);
    p.go(0, f.z, { jumpAt: from(-20) }).go(0, -30, { jumpAt: from(f.z) });
    const first = p.s.bodies.length;
    for (let k = 0; k <= 3; k++) {
      p.wait(200);
      hop(p, [-1.4, -38.4], [1.2, -42.3]);
      for (const o of p.s.bodies.slice(first)) p.go(1.2, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 3) p.go(1.2, -43.5, { jumpAt: () => true, stepAt: atTop }); else p.go(1.2, -46, { jumpAt: q => q.y < 7 });
    }
    const road = p.s.bodies.length;
    p.go(-1, -51.2).ebb(0).go(-1, -63);
    const b = p.s.bodies[road], in1 = () => p.go(b.x + 1.3, -51.2).ebb(0);
    in1().stay(b.x + 1.3, -64.5);
    const c = p.s.bodies[road + 1], isle = () => { in1().go(c.x, c.z, { jumpAt: q => q.y < c.y + 0.9 && q.z < c.z + 1.6 && q.z > c.z + 0.6 }).ebb(0); };
    isle();
    p.go(c.x + 1, -71);
    const d = p.s.bodies[road + 2];
    isle();
    p.go(d.x - 1.3, -67).go(d.x - 1.3, -71).go(0, -78.8, { jumpAt: q => q.z < -76.1 && q.z > -77.3 });
    const steps = p.s.bodies.length;
    for (let k = 0; k <= 2; k++) {
      p.go(0, -83).board('lift');
      for (const [i, o] of p.s.bodies.slice(steps).entries()) (i ? p.until(() => p.out('lift') > 0.93) : p).go(() => o.x, () => o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 2) p.go(() => p.s.player!.x, () => p.s.player!.z, { jumpAt: () => true, stepAt: atTop });
      else p.go(0, -90, { jumpAt: q => q.y < 16.6 });
    }
    cross(p, 0, -95.5, -115.3, 3, 4.8);
    p.go(-1, -125.5);
    const e = p.s.bodies[p.s.bodies.length - 1], by = () => p.go(e.x + 1.3, -121).go(e.x + 1.3, -126);
    by(); weigh(p, -3.2, -133.2); by(); weigh(p, -1.6, -133.2);
    by(); rise(p, 2.3, -133.2, 'last', 4.5); p.go(2.3, -137.5, { jumpAt: q => q.y < 23.1 }).go(0, -138.5);
    float(p, 0, 2, -147);
    perch(p, -151);
    const vents = p.s.level.jets!.findIndex(j => j.z === -154.7), again = () => {
      p.go(0, -141.6).settled(0).go(0, -143.5);
      for (let up = 1; up <= 2; up++) p.go(0, -145.2, { jumpAt: q => q.y < 23.2 + up - 0.1 && q.z < -143.4 });
      soar(p, 0, -147);
      p.go(1.3, -149).go(1.3, -153).flameOut(vents).go(1.3, -157.2).dash(1.3, -159.7);
    };
    again(); p.go(0, -166);
    const g = p.s.bodies[p.s.bodies.length - 1];
    again(); p.go(g.x + 1.3, -162.2).go(g.x + 1.3, -167).go(0, -169.7);
    // The summit
    p.struck(1); weigh(p, -3.2, -177.2); p.struck(1); weigh(p, -1.6, -177.2);
    const up = () => { p.go(2.3, -172.8).struck(1); rise(p, 2.3, -177.2, 'summit', 4.5); p.go(2.3, -181.4, { jumpAt: q => q.y < 37.5 }); }, last = () => p.s.bodies[p.s.bodies.length - 1];
    const { gen: before } = p.s;
    up(); if (p.s.gen === before) perch(p, -188);
    up(); p.go(-1, -194).go(-1, -200);
    const h = last(), left = () => { up(); p.go(h.x + 1.3, -194).go(h.x + 1.3, -201.5); };
    left(); p.go(1, -201.5).go(1, -207);
    const i = last(), right = () => { left(); p.go(i.x - 1.3, -202).go(i.x - 1.3, -207.5).go(0, -208.5); };
    right(); p.stay(0, -212.2);
    right(); p.settled(1).go(0, -210.5).struck(1).go(0, -212.2, { jumpAt: q => q.y < 38.6 && q.z < -210.4 }); soar(p, 1, -214);
    p.go(0, -223);
  },
};
