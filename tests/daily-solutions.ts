import type { Pick } from '../src/daily/island';
import { PLAZA, STAIR, TREAD } from '../src/daily/sections';
import type { Pilot } from './pilot';
import { atTop, climbUnder, cross, float, from, hop, over, perch, rise, wade, weigh } from './solutions';

/** Where in a list the section starting at z has its own flames, storms and so on. */
const own = (list: { z?: number; box?: { z1: number } }[] | undefined, z: number): number => list!.findIndex(o => (o.z ?? o.box!.z1) <= z);

/** A way through each section on target. z is where it starts and `need` is its version. */
const WAYS: Record<string, (p: Pilot, z: number, need: number) => void> = {
  posts: (p, z, need) => {
    const e = z - PLAZA, post = e - 8.5, edge = post - 4, first = p.s.bodies.length;
    cross(p, 0, e, post, 1);
    if (need === 1) return;
    const a = p.s.bodies[first], far = edge - (need === 3 ? 15 : 8.5);
    for (let k = 0; k < need; k++) {
      if (k) p.go(0, e + 1.5).go(0, a.z, { jumpAt: from(e) }).go(0, post - 1, { jumpAt: from(a.z) });
      p.go(0, edge + 1.5);
      let last = edge;
      for (const b of p.s.bodies.slice(first + 1)) { p.go(0, b.z, { jumpAt: from(last) }); last = b.z; }
      p.go(0, far - 1, { jumpAt: from(last) });
    }
  },
  doorkeeper: (p, z, need) => {
    const e = z - PLAZA, b = e - 9, top = [0, 2.9, 5.2][need - 1], first = p.s.bodies.length;
    for (let k = 0; k < need - 1; k++) {
      p.go(3.5, b + 5.6);
      for (const o of p.s.bodies.slice(first)) p.go(3.5, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      p.go(3.5, b + 2.8, { jumpAt: () => true, stepAt: atTop });
    }
    p.go(3.5, b + 5.6);
    for (const o of p.s.bodies.slice(first)) p.go(3.5, o.z, { jumpAt: q => q.y < o.y + 0.9 });
    p.go(3.5, b, { jumpAt: q => q.y < top - 0.1 }).stay(3.5, b);
    p.go(-1.5, e - 5).go(-1.5, e - 23);
  },
  prickles: (p, z, need) => {
    const e = z - PLAZA, face = e - 14.5;
    cross(p, 0, e, e - 8.5, 1);
    // Everyone after the first starts back at the checkpoint, so they cross the spikes again to get to the wall.
    const b = p.s.bodies[p.s.bodies.length - 1], first = p.s.bodies.length, top = [0, 0, 2.9, 5.2][need];
    for (let k = 0; k <= need - 1; k++) {
      if (k) p.go(0, e + 1.5).go(0, b.z, { jumpAt: from(e) }).go(0, e - 9.5, { jumpAt: from(b.z) });
      p.go(0, face + 2);
      for (const o of p.s.bodies.slice(first)) p.go(0, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < need - 1) p.go(0, face + 0.8, { jumpAt: () => true, stepAt: atTop }); else p.go(0, face - 1.3, { jumpAt: q => q.y < top - 0.1 });
    }
    p.dash(0, face - 6);
  },
  runway: (p, z, need) => { const edge = z - PLAZA - 12; cross(p, 0, edge, edge - [0, 8.5, 15, 20][need], need); },
  thaw: (p, z, need) => {
    const e = z - PLAZA, face = e - 8.8, top = [0, 2.9, 5.2, 7.1][need], first = p.s.bodies.length;
    for (let k = 0; k <= need; k++) {
      p.wait(200); hop(p, [-1.4, e - 2.9], [1.2, e - 6.8]);
      for (const o of p.s.bodies.slice(first)) p.go(1.2, o.z, { jumpAt: q => q.y < o.y + 0.9 });
      if (k < need) p.go(1.2, face + 0.8, { jumpAt: () => true, stepAt: atTop }); else p.go(1.2, face - 1.7, { jumpAt: q => q.y < top - 0.1 });
    }
  },
  'ice gate': (p, z, need) => {
    const e = z - PLAZA, w = e - 22, edge = w - 9;
    p.stay(-3.6, e - 11);
    const first = p.s.bodies.length;
    for (let k = 0; k < need; k++) {
      let last = edge;
      p.go(2, e - 18).go(2, w - 3).go(0, edge + 1.5);
      for (const b of p.s.bodies.slice(first)) { p.go(0, b.z, { jumpAt: from(last) }); last = b.z; }
      p.go(0, edge - [0, 8.5, 15][need - 1] - 1, { jumpAt: from(last) });
    }
  },
  air: (p, z, need) => { const face = z - PLAZA - 4; float(p, own(p.s.level.drafts, z), need, face); },
  balance: (p, z, need) => {
    const e = z - PLAZA, stairs = need + 1, edge = e - stairs * TREAD - 5, mid = edge - 2.2, id = p.s.level.scales!.find(s => s.a.z1 < z)!.id;
    const up = (x: number) => { p.go(x, e + 1); for (let i = 0; i < stairs; i++) p.go(x, e - i * TREAD - 1.2, { jumpAt: q => q.y < STAIR * (i + 1) - 0.1 }); };
    for (let k = 0; k < need; k++) { const x = need === 2 ? [-3.2, -1.6][k] : [-3.4, -2.3, -1.2][k]; up(x); p.go(x, edge + 1); weigh(p, x, mid); }
    up(2.3); p.go(2.3, edge + 1); rise(p, 2.3, mid, id, need === 2 ? 4.5 : 6);
    const top = p.s.level.lands.find(b => Math.abs(b.z1 - (edge - 4.6)) < 1e-6)!.y1;
    p.go(2.3, edge - 6.2, { jumpAt: q => q.y < top - 0.1 });
  },
  thunder: (p, z, need) => {
    const e = z - PLAZA, storm = own(p.s.level.storms, z), face = e - 7;
    if (need === 1) { p.go(0, e + 1).struck(storm); perch(p, e - 8); return; }
    climbUnder(p, storm, face, need === 2 ? 3.2 : 5.2, need - 1, () => {}, e + 1.2);
  },
  curtains: (p, z, need) => {
    const e = z - PLAZA, first = p.s.bodies.length;
    for (let k = 0; k <= need; k++) {
      p.go(0, e + 1);
      for (const b of p.s.bodies.slice(first)) over(p, b, b.z - 2.2);
      if (k < need) p.go(0, e - 9 - k * 8.5);
    }
  },
  'high water': (p, z, need) => { const e = z - PLAZA; wade(p, own(p.s.level.tides, z), e, e - 13 - 10.5 * need, need); },
  embers: (p, z, need) => {
    const e = z - PLAZA, face = e - 8.5, top = [0, 0, 2.9, 5.2][need], steps = need - 1, first = p.s.bodies.length;
    const arrive = () => { p.wait(200); hop(p, [-1.2, e - 2.8], [1.2, e - 6.6]); for (const o of p.s.bodies.slice(first, first + steps)) p.go(1.2, o.z, { jumpAt: q => q.y < o.y + 0.9 }); };
    for (let k = 0; k < steps; k++) { arrive(); p.go(1.2, face + 0.8, { jumpAt: () => true, stepAt: atTop }); }
    arrive(); p.go(1.2, face - 2, { jumpAt: q => q.y < top - 0.1 || (!top && q.z > face) }).go(-1, face - 11);
    const b = p.s.bodies[p.s.bodies.length - 1];
    arrive(); p.go(1.2, face - 2, { jumpAt: q => q.y < top - 0.1 || (!top && q.z > face) }).go(b.x + 1.3, face - 5).go(b.x + 1.3, face - 11.5);
  },
};

/** Plays an island that is not mirrored, from the first section to the beacon. */
export function solveDaily(p: Pilot, parts: Pick[]): void {
  parts.forEach(({ section, need }, i) => {
    const z = p.s.level.spots[i].z + 3, end = i + 1 < parts.length ? p.s.level.spots[i + 1].z : p.s.level.beacon.z;
    WAYS[section.key](p, z, need);
    p.go(0, end);
  });
}
