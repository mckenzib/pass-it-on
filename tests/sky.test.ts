import { describe, expect, test } from 'vitest';
import { carryOn, placeOf, step } from '../src/sim/game';
import { airLevel, STRIKE_WARNING, stormSoon } from '../src/sim/sky';
import type { GameEvent, Level, State } from '../src/sim/types';
import { box, flatLevel } from './levels';
import { Pilot } from './pilot';

const top = (s: State, d = 0) => s.level.drafts![d].box.y1;

describe('updrafts', () => {
  const draft = { box: box(-1.5, 1.5, 0, 4, -4, -1), period: 360 }, level = flatLevel({ drafts: [draft] });
  const high = (p: Pilot) => p.until(s => airLevel(s, draft) > 3.99), low = (p: Pilot) => p.until(s => airLevel(s, draft) < 0.01);

  test('the air is too weak to lift someone awake', () => {
    const p = new Pilot(level).go(0, -2.5);
    for (let i = 0; i < 400; i++) { p.wait(1); expect(p.s.player!.y).toBeLessThan(0.01); }
  });
  test('a sleeper goes up with it, and comes back down to the ground', () => {
    const p = new Pilot(level).stay(0, -2.5), b = p.s.bodies[0];
    high(p); p.wait(20); expect(b.y).toBeCloseTo(4, 1);
    low(p); p.wait(20); expect(b.y).toBeCloseTo(0, 2);
  });
  test('and carries whoever stands on them', () => {
    const p = new Pilot(level).stay(0, -2.5);
    low(p); p.go(0, 0.2); p.go(0, -2.5, { jumpAt: q => q.y < 0.9 });
    let most = 0;
    for (let i = 0; i < 360; i++) { p.wait(1); most = Math.max(most, p.s.player!.y); expect(p.s.player!.y - p.s.bodies[0].y).toBeCloseTo(1, 1); }
    expect(most).toBeCloseTo(5, 1);
  });
  test('a sleeper on the way up catches someone coming down on them', () => {
    // At every moment of the rise, drop someone on them from high up. Nobody may fall through.
    for (let wait = 6; wait < 70; wait++) {
      const p = new Pilot(level).stay(0, -2.5).go(2.5, 3), b = p.s.bodies[0];
      p.until(s => airLevel(s, draft) < 0.01).until(s => airLevel(s, draft) > 0.05).wait(wait);
      Object.assign(p.s.player!, { x: 0, y: b.y + 2.3, z: -2.5, vx: 0, vy: -12, vz: 0, grounded: false });
      p.wait(25);
      expect(p.s.player!.y - b.y).toBeCloseTo(1, 1);
    }
  });
  test('two sleepers go up one on top of the other', () => {
    const p = new Pilot(level); p.s.family = 9; p.stay(0, -2.5);
    low(p); p.go(0, 0.2); p.go(0, -2.5, { jumpAt: q => q.y < 0.9 }).stay(0, -2.5);
    high(p); p.wait(20);
    expect(p.s.bodies.map(b => b.y)).toEqual([expect.closeTo(4, 1), expect.closeTo(5, 1)]);
  });
  test('stopping high above it, or beside it, does not change how high it goes', () => {
    const p = new Pilot(level);
    p.go(0, -2.5, { jumpAt: () => true, stepAt: q => !q.grounded && q.vy < 0.4 && q.z < -1.5 });
    high(p); p.wait(20); expect(p.s.bodies[0].y).toBeCloseTo(4, 1);
    const q = new Pilot(level).stay(3, -2.5);
    high(q); q.wait(20); expect(q.s.bodies[0].y).toBe(0);
  });
  test('a sleeper pressed right up against a wall still goes up', () => {
    const wall = { ...box(-5, 5, -5, 9, -9, -4), side: '', cap: '' }, p = new Pilot(flatLevel({ lands: [...level.lands, wall], drafts: [draft] }));
    p.go(0, -1); for (let i = 0; i < 60; i++) p.tick({ x: 0, z: -1, jump: false, step: false });
    expect(p.s.player!.z).toBeCloseTo(-3.6, 1);
    p.stop(); high(p); p.wait(20);
    expect(p.s.bodies[0].y).toBeCloseTo(4, 1);
  });
  test('it gathers sleepers to its middle as they rise, with whoever stands on them', () => {
    const p = new Pilot(level).stay(1.2, -1.4), b = p.s.bodies[0];
    expect(b.x).toBeGreaterThan(1);
    high(p); p.wait(20); expect(b.x).toBeCloseTo(0, 1); expect(b.z).toBeCloseTo(-2.5, 1);
    const q = new Pilot(level).stay(1.2, -1.4), c = q.s.bodies[0]; high(q); low(q); Object.assign(c, { x: 1.2, z: -1.4 }); Object.assign(q.s.player!, { x: 1.2, y: 1.1, z: -1.4, vy: 0, grounded: false }); q.wait(10);
    q.until(s => airLevel(s, draft) > 3.99).wait(20); expect(q.s.player!.y).toBeCloseTo(5, 1); expect(q.s.player!.x).toBeCloseTo(q.s.bodies[0].x, 0);
  });
  test('whoever falls in is caught, and comes to rest in the middle, however they jumped', () => {
    const l = flatLevel({ lands: [{ ...box(-5, 5, -5, 9, 0, 10), side: '', cap: '' }, { ...box(-5, 5, -5, 9, -20, -12), side: '', cap: '' }], drafts: [{ box: box(-5, 5, -1.3, 10, -6, -2), period: 600 }], spots: [{ x: 0, y: 9, z: 7 }], beacon: { x: 0, y: 9, z: -18 } });
    for (const x of [-3, 0, 2]) for (const jump of [true, false]) {
      const p = new Pilot(l); p.go(x, 1);
      for (let t = 0; t < 200 && p.s.player; t++) p.tick({ x: 0, z: -1, jump: jump && p.s.player.z < 0.3, step: false });
      expect(p.s.bodies[0].z).toBeCloseTo(-4, 0); expect(Math.abs(p.s.bodies[0].x)).toBeLessThan(0.6);
    }
  });
  test('someone who falls in a gap is lifted out of it', () => {
    const gap = flatLevel({ lands: [{ ...box(-5, 5, -5, 0, 0, 10), side: '', cap: '' }, { ...box(-5, 5, -5, 0, -10, -4), side: '', cap: '' }], drafts: [{ box: box(-5, 5, -1.3, 3, -4, 0), period: 360 }] });
    const p = new Pilot(gap).go(0, -2);
    expect(p.s.bodies[0].kind).toBe('float');
    p.until(s => airLevel(s, s.level.drafts![0]) > 2.99).wait(60);
    expect(p.s.bodies[0].y).toBeCloseTo(top(p.s), 1);
  });
});

describe('lightning', () => {
  const storm = { box: box(-5, 5, 0, 9, -7, 1), every: 120 };
  const level = flatLevel({ storms: [storm], walls: [{ ...box(3, 5, 0, 1.6, -4, -2), color: '' }] });
  const heard = (p: Pilot, ticks: number) => { const out: GameEvent[] = []; for (let i = 0; i < ticks; i++) out.push(...step(p.s, { x: 0, z: 0, jump: false, step: false })); return out.filter(e => e.type === 'strike'); };

  test('strikes someone under it, who then stays behind right there', () => {
    const p = new Pilot(level).go(0, -3), gen = p.s.gen;
    expect(gen).toBe(0);
    expect(heard(p, 120)).toHaveLength(1);
    expect(p.s.gen).toBe(1);
    expect(p.s.bodies[0]).toMatchObject({ kind: 'burnt', y: 0 });
  });
  test('leaves alone anyone outside it', () => { const p = new Pilot(level).go(0, 3); heard(p, 300); expect(p.s.gen).toBe(0); });
  test('a sleeper as high as you takes it instead, over and over', () => {
    const p = new Pilot(level).stay(-2, -3).go(1, -3);
    const hits = heard(p, 600);
    expect(p.s.gen).toBe(1);
    expect(hits.length).toBe(5);
    for (const h of hits) expect(h.x).toBeCloseTo(-2, 0);
  });
  test('but not if you climb above them', () => {
    const p = new Pilot(level).stay(-2, -3).go(4, -0.5).go(4, -3, { jumpAt: q => q.y < 1.5 });
    heard(p, 120);
    expect(p.s.gen).toBe(2);
    expect(p.s.bodies[1].y).toBeCloseTo(1.6);
  });
  test('gives plenty of warning', () => {
    const p = new Pilot(level);
    p.wait(120 - STRIKE_WARNING - 1); expect(stormSoon(p.s, storm)).toBe(0);
    p.wait(2); expect(stormSoon(p.s, storm)).toBeGreaterThan(0);
    p.wait(STRIKE_WARNING - 2); expect(stormSoon(p.s, storm)).toBeGreaterThan(0.95);
    expect(STRIKE_WARNING).toBeGreaterThanOrEqual(45);
  });
  test('never strikes where the next person appears', () => {
    const p = new Pilot(flatLevel({ storms: [{ ...storm, box: box(-5, 5, 0, 9, -9, 9) }] }));
    heard(p, 400); expect(p.s.gen).toBe(0);
  });
  test('a storm can move, and strikes only where it has got to', () => {
    const moving = { box: box(-5, 5, 0, 9, 2, 6), every: 200, by: { x: 0, y: 0, z: -10 }, period: 400 };
    const p = new Pilot(flatLevel({ storms: [moving], spots: [{ x: 0, y: 0, z: 8.5 }] })).go(0, 4);
    p.until(s => s.tick === 201); expect(p.s.gen).toBe(0);
    p.wait(200); expect(p.s.gen).toBe(1);
  });
});

describe('scales', () => {
  // Two platforms beside each other, in a gap from z 0 to -4.2.
  const scale = { id: 'w', a: box(-4, -1, 5.4, 6, -3.6, -0.6), b: box(1, 4, 5.4, 6, -3.6, -0.6), step: 2, most: 4 };
  const level: Level = flatLevel({
    lands: [{ ...box(-5, 5, -5, 6, 0, 10), side: '', cap: '' }, { ...box(-5, 5, -5, 6, -12, -4.2), side: '', cap: '' }],
    scales: [scale], spots: [{ x: 0, y: 6, z: 7 }], beacon: { x: 0, y: 6, z: -11 },
  });
  const tilt = (p: Pilot) => p.s.tilt.w;
  const A = (p: Pilot, x = -3.4) => p.go(x, 0.8).go(x, -2, { jumpAt: q => q.z < 0.6 && q.z > 0 }), B = (p: Pilot) => p.go(2.5, 0.8).go(2.5, -2, { jumpAt: q => q.z < 0.6 && q.z > 0 });
  const stop = (p: Pilot) => p.stay(() => p.s.player!.x, () => p.s.player!.z);

  test('your own weight takes you down, and the other side up', () => {
    const p = B(new Pilot(level)).wait(90);
    expect(tilt(p)).toBeCloseTo(-2); expect(p.s.player!.y).toBeCloseTo(4, 1);
    const q = A(new Pilot(level)).wait(90);
    expect(tilt(q)).toBeCloseTo(2); expect(q.s.player!.y).toBeCloseTo(4, 1);
  });
  test('one each is a balance; two against you lifts you, and three no further than it goes', () => {
    const p = new Pilot(level); p.s.family = 9;
    stop(A(p)); B(p).wait(120); expect(p.s.player!.y).toBeCloseTo(6, 1);
    p.go(2.5, 1.5, { jumpAt: q => q.z > -1.4 && q.z < -0.6 }); stop(A(p, -1.6)); B(p).wait(120); expect(p.s.player!.y).toBeCloseTo(8, 1);
    expect(p.s.bodies.every(b => Math.abs(b.y - 4) < 0.1)).toBe(true);
  });
  test('it levels out once nobody awake is on it, so it can always be boarded', () => {
    const p = new Pilot(level); stop(A(p)); p.wait(120);
    expect(tilt(p)).toBe(0); expect(p.s.bodies[0].y).toBeCloseTo(6);
    B(p).stay(() => p.s.player!.x, () => p.s.player!.z).wait(120); expect(tilt(p)).toBe(0);
  });
  test('someone left on the very lip of it still counts, and goes down with it', () => {
    const near = { ...level, lands: [{ ...level.lands[0], z0: -0.1 }, level.lands[1]] }, p = new Pilot(near); p.s.family = 9;
    p.go(-2.5, 0.6); Object.assign(p.s.player!, { z: -0.55, y: 6 }); p.wait(1);
    p.stop(); expect(p.s.bodies[0].on).toBe('w.a'); stop(A(p, -1.6)); B(p).wait(120);
    expect(p.s.bodies[0].y).toBeCloseTo(4, 1); expect(p.s.player!.y).toBeCloseTo(8, 1);
  });
  test('a jump does not count as getting off', () => {
    const p = new Pilot(level); p.s.family = 9;
    for (const x of [-3.4, -1.6]) stop(A(p, x));
    B(p).wait(90);
    const before = tilt(p);
    for (let i = 0; i < 25; i++) p.tick({ x: 0, z: 0, jump: true, step: false });
    expect(p.s.player!.grounded).toBe(false); expect(tilt(p)).toBeCloseTo(before);
  });
  test('a checkpoint reached while it is tilted is kept as if it were level', () => {
    const l = { ...level, needs: [2, 0], spots: [level.spots[0], { x: 0, y: 6, z: -8 }], tips: [...level.tips, { spot: 1, before: '', after: '' }] };
    const p = new Pilot(l); p.s.family = 9;
    for (const x of [-3.4, -1.6]) stop(A(p, x));
    B(p).wait(90).go(2.5, -7.5, { jumpAt: q => q.z < -2.6 && q.z > -3.4 });
    expect(p.s.spot).toBe(1);
    const s = carryOn({ ...placeOf(p.s), level: l });
    expect(s.tilt.w).toBe(0);
    for (const b of s.bodies) expect(b.y).toBeCloseTo(6, 1);
    for (let i = 0; i < 200; i++) step(s, { x: 0, z: 0, jump: false, step: false });
    expect(s.bodies.every(b => b.on === 'w.a' && Math.abs(b.y - 6) < 0.1)).toBe(true);
  });
});
