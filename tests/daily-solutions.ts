import type { Pick } from '../src/daily/island';
import { PLAZA, STAIR, TREAD } from '../src/daily/sections';
import type { Pilot } from './pilot';
import { atTop, climb, climbUnder, cross, float, from, hop, hopTo, over, perch, plug, rise, soar, wade, weigh } from './solutions';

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

/** Gets across a gap from z `edge` on the sleepers in it. `count` stay behind on the way, and `to` brings each new person to the edge. */
function ferryOver(p: Pilot, edge: number, far: number, count: number, to: () => void, x = 0, hang = 0): void {
  const first = p.s.bodies.length;
  for (let k = 0; k <= count; k++) {
    if (k) to();
    let last = edge;
    for (const b of p.s.bodies.slice(first)) { p.go(x, b.z, { jumpAt: from(last) }); last = b.z; }
    p.go(x, far - 1.2, { jumpAt: from(last), stepAt: hang && k < count ? q => !q.grounded && q.z < last - hang : undefined });
  }
}
/** Sleepers riding a raft or a lift, one on another. Ends with one more on their backs. */
function stowaways(p: Pilot, id: string, wait: number, count: number): void {
  const first = p.s.bodies.length;
  for (let k = 0; k <= count; k++) {
    p.go(0, wait).board(id);
    for (const b of p.s.bodies.slice(first)) p.go(() => b.x, () => b.z, { jumpAt: q => q.y < b.y + 0.9 });
    if (k < count) p.stop();
  }
}
const ferry = (p: Pilot, z: number): string => p.s.level.ferries!.find(f => f.box.z1 < z)!.id;
Object.assign(WAYS, {
  raft: (p, z, need) => { const e = z - PLAZA, id = ferry(p, z); stowaways(p, id, e + 1, need); p.until(() => p.out(id) > 0.97).go(0, e - 15, { jumpAt: q => q.y < 2.8 + need - 1 }); },
  lift: (p, z, need) => { const e = z - PLAZA, id = ferry(p, z); stowaways(p, id, e + 1.5, need); p.until(() => p.out(id) > 0.97).go(0, e - 5.4, { jumpAt: q => q.y < 6 + need }); },
  'high road': (p, z, need) => {
    const e = z - PLAZA, first = p.s.bodies.length, edge = e - 9, far = edge - (need === 2 ? 10 : 15);
    climb(p, 0, e, 1, 2.9);
    const step = p.s.bodies[first];
    ferryOver(p, edge, far, need - 1, () => p.go(0, e + 2).go(0, step.z, { jumpAt: q => q.y < step.y + 0.9 }).go(0, e - 1.3, { jumpAt: q => q.y < 2.8 }), 0, 4.8);
    p.dash(0, far - 6);
  },
  beams: (p, z, need) => {
    const e = z - PLAZA, along = () => p.go(-2.5, e + 1).go(-2.4, e - 7.3).go(2.4, e - 7.6, { jumpAt: q => q.x < -1 }).go(2.5, e - 15.5);
    along(); ferryOver(p, e - 17, e - 17 - [0, 8.5, 15][need], need, along, 2.5);
  },
  gusts: (p, z, need) => { const e = z - PLAZA, wind = own(p.s.level.winds, z), ready = () => { p.go(0, e + 1.5).lull(wind); }; ready(); ferryOver(p, e, e - [0, 8.5, 15][need], need, ready); },
  drift: (p, z, need) => {
    const e = z - PLAZA, mid = e - 10.2, first = p.s.bodies.length;
    p.go(0, e + 1.5).go(0, mid + 2.5, { jumpAt: from(e) });
    const a = p.s.bodies[first], out = () => { p.wait(200).go(0, e + 1.5).go(0, a.z, { jumpAt: from(e) }).go(0, mid, { jumpAt: from(a.z) }); };
    out(); ferryOver(p, mid - 1.7, mid - 1.7 - [0, 0, 8.5, 15][need], need - 1, out);
  },
  updrift: (p, z, need) => {
    const e = z - PLAZA, d = own(p.s.level.drafts, z), off = (q: { z: number }) => q.z < e - 4.4 && q.z > e - 5.1;
    p.go(0, e + 1).go(0, e - 4, { jumpAt: from(e) });
    if (need === 1) { p.go(0, e + 1); hopTo(p, d, e); p.go(0, e - 9.8, { jumpAt: off }); return; }
    p.go(0, e + 1); hopTo(p, d, e); p.go(0, e - 8.6, { jumpAt: off });
    const b = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, e + 1); hopTo(p, d, e); p.go(() => b.x, () => b.z, { jumpAt: off }).go(0, e - 14.5, { jumpAt: q => q.z < e - 9 && q.z > e - 9.7 });
  },
  'passing storm': (p, z, need) => { const e = z - PLAZA, storm = own(p.s.level.storms, z), ready = () => { p.go(0, e + 1.5).passed(storm); }; ready(); ferryOver(p, e, e - (need === 1 ? 10 : 14), need, ready, 0, 4.8); },
  'stepping air': (p, z, need) => {
    const e = z - PLAZA, far = e - 9.5, face = far - 9.5, d = own(p.s.level.drafts, z), mid = face + 1.8;
    for (let k = 0; k <= need; k++) {
      p.go(-1.4, e + 1.5).wait(170); hop(p, [-1.4, e - 2.9], [1.2, e - 6.8]); p.go(0, far - 2, { jumpAt: q => q.z > e - 8 && q.z < e - 7 }).go(0, mid + 3.6);
      if (k) p.settled(d).go(0, mid + 1.7);
      for (let up = 1; up <= k; up++) p.go(0, mid, { jumpAt: q => q.y < up - 0.1 && q.z < mid + 1.8 });
      if (k < need) p.stay(0, mid);
    }
    soar(p, d, face);
  },
  vents: (p, z, need) => {
    const face = z - PLAZA - 9, row = own(p.s.level.jets, z), top = [0, 2.9, 5.2, 7.1][need], first = p.s.bodies.length;
    for (let k = 0; k <= need; k++) {
      p.go(0, face + 6).flameOut(row).go(0, face + 2);
      for (const b of p.s.bodies.slice(first)) p.go(0, b.z, { jumpAt: q => q.y < b.y + 0.9 });
      if (k < need) p.go(0, face + 0.8, { jumpAt: () => true, stepAt: atTop }); else p.go(0, face - 1.3, { jumpAt: q => q.y < top - 0.1 });
    }
  },
  crossfire: (p, z, need) => {
    const g = z - PLAZA - 5, first = p.s.bodies.length;
    for (let k = 0; k <= need; k++) {
      // Past each sleeper on the side their body shelters, then across to meet the next flame.
      for (let i = 0; i < k; i++) { const b = p.s.bodies[first + i], x = b.x + (i % 2 ? -1.3 : 1.3), at = g - 6 * i; p.go(x, at + 2).go(x, at - 2.5); }
      if (k < need) { const x = k % 2 ? 1.5 : -1.5, at = g - 6 * k; p.go(x, at + 2.5).go(x, at - 2); }
    }
  },
  cinders: (p, z, need) => {
    const e = z - PLAZA, edge = e - 9;
    p.go(0, e - 2); plug(p, 0, e - 4);
    const w = p.s.bodies[p.s.bodies.length - 1];
    p.go(0, edge + 1.5); ferryOver(p, edge, edge - [0, 0, 8.5, 15][need], need - 1, () => { over(p, w, e - 6); p.go(0, edge + 1.5); });
  },
} satisfies typeof WAYS);

/** Plays an island that is not mirrored, from the first section to the beacon. */
export function solveDaily(p: Pilot, parts: Pick[]): void {
  parts.forEach(({ section, need }, i) => {
    const z = p.s.level.spots[i].z + 3, end = i + 1 < parts.length ? p.s.level.spots[i + 1].z : p.s.level.beacon.z;
    WAYS[section.key](p, z, need);
    p.go(0, end);
  });
}
