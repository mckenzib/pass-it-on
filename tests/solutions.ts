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
};
