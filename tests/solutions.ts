import type { Player } from '../src/sim/types';
import type { Pilot } from './pilot';

/** Take off here, going forward (z gets smaller). */
const from = (z: number) => (p: Player) => p.z <= z + 0.12 && p.z > z - 0.4;
/** Stop as a step on getting this far through the air. */
const hangAt = (z: number) => (p: Player) => !p.grounded && p.z <= z;
/** Stop at the very top of a jump. */
const atTop = (p: Player) => !p.grounded && p.vy < 0.4;

/** The fewest bodies I know of for each level. */
export const SOLUTIONS: Record<number, (p: Pilot) => void> = {
  1: p => {
    p.go(0, -13, { jumpAt: from(-6) });                              // falls in and floats
    const float = p.s.bodies[0];
    p.go(0, float.z, { jumpAt: from(-6) }).go(0, -15.5, { jumpAt: from(float.z) });
    p.stay(3, -22.5);
    p.go(3, -20.5).go(3, -22.5, { jumpAt: q => q.y < 0.5 && q.z < -20.8 }).go(3, -26, { jumpAt: q => q.y > 0.5 && q.y < 2 });
    p.go(0, -34);
  },
  2: p => {
    p.go(0, -13, { jumpAt: from(-5) });                              // onto the spikes
    const a = p.s.bodies[0];
    p.go(0, a.z, { jumpAt: from(-5) }).go(0, -14.5, { jumpAt: from(a.z) });
    p.go(0, -29.5, { jumpAt: from(-23) });
    const b = p.s.bodies[1];
    p.go(0, b.z, { jumpAt: from(-23) }).go(0, -31, { jumpAt: from(b.z) }).go(0, -38.5, { jumpAt: from(-32) });
    const c = p.s.bodies[2];
    p.go(0, b.z, { jumpAt: from(-23) }).go(0, -31, { jumpAt: from(b.z) });
    p.go(0, c.z, { jumpAt: from(-32) }).go(0, -40, { jumpAt: from(c.z) });
    p.go(0, -46);
  },
  3: p => {
    p.stay(-3.2, -3);
    p.go(1.5, -7).go(1.5, -11);
    p.stay(-3.6, -19);
    p.stay(0.9, -17.8);
    p.go(-0.8, -17.8).go(0.9, -17.8, { jumpAt: q => q.x > -0.6 && q.y < 0.5 }).go(3.9, -17.8, { jumpAt: q => q.x < 1.3 && q.y > 0.5 });
    p.stay(3.9, -17.8);
    p.go(-1.5, -14).go(-1.5, -29).go(1.5, -29).go(1.5, -34).go(0, -40);
  },
  4: p => {
    p.go(0, -7.2, { jumpAt: from(-6.5), stepAt: atTop });
    const a = p.s.bodies[0];
    p.go(0, a.z + 1.2).go(0, a.z, { jumpAt: q => q.y < a.y + 0.9 });
    p.go(0, -7.2, { jumpAt: () => true, stepAt: atTop });
    const b = p.s.bodies[1];
    p.go(0, a.z + 1.2).go(0, a.z, { jumpAt: q => q.y < a.y + 0.9 }).go(0, b.z, { jumpAt: q => q.y < b.y + 0.9 });
    p.go(0, -9.5, { jumpAt: q => q.y < 5 });
    p.go(0, -27, { jumpAt: from(-18), stepAt: hangAt(-22.8) });
    const c = p.s.bodies[2];
    p.go(0, c.z, { jumpAt: from(-18) }).go(0, -29, { jumpAt: from(c.z) }).go(0, -35);
  },
};
