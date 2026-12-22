import type { Player } from '../src/sim/types';
import type { Pilot } from './pilot';

/** Take off here, going forward (z gets smaller). */
const from = (z: number) => (p: Player) => p.z <= z + 0.12 && p.z > z - 0.4;
/** Stop at the very top of a jump. */
const atTop = (p: Player) => !p.grounded && p.vy < 0.4;

/** Builds `steps` steps against a cliff at z `face` and gets on top of it, at height `top`. */
function climb(p: Pilot, x: number, face: number, steps: number, top: number): void {
  const first = p.s.bodies.length;
  for (let k = 0; k <= steps; k++) {
    p.go(x, face + 2);
    for (const b of p.s.bodies.slice(first)) p.go(x, b.z, { jumpAt: q => q.y < b.y + 0.9 });
    if (k < steps) p.go(x, face + 0.8, { jumpAt: () => true, stepAt: atTop });
    else p.go(x, face - 1.3, { jumpAt: q => q.y < top - 0.1 });
  }
}

/** Crosses a gap from z `edge` to `far` on `count` bodies: falling in each time, or stopping in mid-air `hang` on. */
function cross(p: Pilot, x: number, edge: number, far: number, count: number, hang = 0): void {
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
function hop(p: Pilot, ...floes: [number, number][]): void {
  for (const [x, z] of floes) p.go(x, z, { jumpAt: q => q.z - z < 3.1 && q.z - z > 1.5 });
}

/** Runs a flooding road from z `start` to `end`, waiting out the lava on the backs of those who went before. Each run starts with a leap as the lava begins to drain. */
function wade(p: Pilot, tide: number, start: number, end: number, count: number, x = 0): void {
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
function over(p: Pilot, b: { x: number; y: number; z: number }, to: number): void {
  p.go(b.x, b.z + 1.2).go(b.x, b.z, { jumpAt: q => q.y < b.y + 0.9 }).go(b.x, to, { jumpAt: q => q.z > b.z - 0.6 });
}
/** Walks into a wall of fire, then the next goes over the body. */
function plug(p: Pilot, x: number, z: number): void {
  p.go(x, z - 3);
  const b = p.s.bodies[p.s.bodies.length - 1];
  over(p, b, z - 2);
}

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
    const last = p.s.level.jets!.length - 1, next = p.s.bodies.length;
    for (let k = 0; k <= 2; k++) {
      p.go(0, -109).flameOut(last).go(0, -113);
      for (const o of p.s.bodies.slice(next)) p.go(0, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < 2) p.go(0, -114.2, { jumpAt: () => true, stepAt: atTop }); else p.go(0, -116.3, { jumpAt: q => q.y < 10.3 });
    }
    p.go(0, -126);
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
    climb(p, 0, -109, 2, 10.4);
    const vents = p.s.level.jets!.findIndex(j => j.z === -114.5), steps = p.s.bodies.slice(-2);
    p.go(0, -113).flameOut(vents).go(-1, -121);
    const e = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -107);
    for (const o of steps) p.go(o.x, o.z, { jumpAt: q => q.y < o.y + 0.9 });
    p.go(0, -110.3, { jumpAt: q => q.y < 10.3 }).go(e.x + 1.3, -113).flameOut(vents).go(e.x + 1.3, -121.5).go(0, -127);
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
    p.go(0, -169);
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
    const top = p.s.bodies.length, vents = p.s.level.jets!.findIndex(j => j.z === -132);
    climb(p, 0, -124.3, 3, 23.8);
    const stairs = p.s.bodies.slice(top);
    p.go(0, -130.3).flameOut(vents).go(0, -134.5).dash(0, -137).go(0, -144);
    const e = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, -122);
    for (const o of stairs) p.go(o.x, o.z, { jumpAt: q => q.y < o.y + 0.9 });
    p.go(0, -125.6, { jumpAt: q => q.y < 23.7 }).go(0, -130.3).flameOut(vents).go(0, -134.5).dash(0, -137).go(e.x + 1.3, -139.5).go(e.x + 1.3, -144.5).go(0, -150);
  },
};
