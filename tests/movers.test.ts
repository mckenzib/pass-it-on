import { describe, expect, test } from 'vitest';
import { BODY_HALF, BODY_HEIGHT, hits, type Solid } from '../src/sim/physics';
import { createGame, solidsOf, step } from '../src/sim/game';
import { ferryBox } from '../src/sim/movers';
import type { Input, Level, State } from '../src/sim/types';
import { box, flatLevel } from './levels';

const still: Input = { x: 0, z: 0, jump: false, step: false };
const run = (s: State, n: number, input = still) => { for (let i = 0; i < n; i++) step(s, input); };
/** A raft beside the first person, sliding 8 to the right and back every 200 ticks. */
const raft = (extra: Partial<Level> = {}, by = { x: 8, y: 0, z: 0 }) => flatLevel({
  lands: [{ ...box(-5, 5, -5, 0, 3, 10), side: '#000', cap: '#fff' }], beacon: { x: 0, y: 0, z: 9 },
  spots: [{ x: -4, y: 0, z: 8 }], ferries: [{ id: 'f', box: box(-2, 2, -0.5, 0, -2, 2), by, period: 200 }], ...extra,
});
const aboard = (level: Level, x = 0, z = 0) => { const s = createGame(level); Object.assign(s.player!, { x, y: 0, z }); run(s, 1); return s; };

describe('ferries', () => {
  test('go out and come back once per period', () => {
    const s = aboard(raft());
    expect(ferryBox(s, s.level.ferries![0]).x0).toBeCloseTo(-2, 1);
    run(s, 99);
    expect(ferryBox(s, s.level.ferries![0]).x0).toBeCloseTo(6, 5);
    run(s, 100);
    expect(ferryBox(s, s.level.ferries![0]).x0).toBeCloseTo(-2, 5);
  });

  test('a standing person rides without slipping, sideways and up', () => {
    const s = aboard(raft()), start = s.player!.x;
    run(s, 99);
    expect(s.player!.x - start).toBeCloseTo(8, 1);
    const up = aboard(raft({}, { x: 0, y: 4, z: 0 }));
    run(up, 99);
    expect(up.player!.y).toBeCloseTo(4, 2);
    expect(up.player!.grounded).toBe(true);
    run(up, 60);
    expect(up.player!.grounded).toBe(true);
  });

  test('jumping straight up lands you back where you stood on it', () => {
    const s = aboard(raft());
    run(s, 40);
    const f = s.level.ferries![0], before = s.player!.x - ferryBox(s, f).x0;
    run(s, 20, { ...still, jump: true });
    run(s, 40);
    expect(s.player!.grounded).toBe(true);
    expect(s.player!.x - ferryBox(s, f).x0).toBeCloseTo(before, 2);
  });

  test('a body left standing or in mid-air rides along at that height', () => {
    for (const air of [0, 14]) {
      const s = aboard(raft());
      if (air) run(s, air, { ...still, jump: true });
      step(s, { ...still, step: true });
      const b = s.bodies[0], f = s.level.ferries![0], gap = b.x - ferryBox(s, f).x0, y = b.y;
      if (air) expect(y).toBeGreaterThan(0.5); else expect(y).toBeCloseTo(0, 5);
      run(s, 50);
      expect(b.x - ferryBox(s, f).x0).toBeCloseTo(gap, 5);
      expect(b.y).toBeCloseTo(y, 5);
    }
  });

  test('a second step, stopped in mid-air from the top of the first, rides along too', () => {
    for (let air = 10; air < 30; air += 4) {
      const s = aboard(raft({}, { x: 0, y: 4, z: 0 })), f = s.level.ferries![0];
      s.bodies.push({ x: 0, y: 0.9, z: 0, gen: 0, kind: 'stay', age: 0, dropFrom: 0, on: 'f', glide: null, fall: null });
      Object.assign(s.player!, { y: 1.9, from: 1.9 }); run(s, 2);
      run(s, air, { ...still, jump: true });
      step(s, { ...still, step: true });
      const b = s.bodies[1], gap = b.y - ferryBox(s, f).y1;
      expect(b.on).toBe('f');
      run(s, 40);
      expect(b.y - ferryBox(s, f).y1).toBeCloseTo(gap, 5);
    }
  });

  test('a body carried into a wall stops there while the ferry goes on', () => {
    const s = aboard(raft({ walls: [{ ...box(4, 5, 0.2, 4, -3, 3), color: '#000' }] }));
    step(s, { ...still, step: true });
    run(s, 99);
    expect(s.bodies[0].x + BODY_HALF).toBeLessThanOrEqual(4.001);
    expect(s.bodies[0].x).toBeGreaterThan(3);
    const solid: Solid[] = [...s.level.lands, ...s.level.walls];
    for (const o of solid) expect(s.bodies[0].x + BODY_HALF > o.x0 + 0.001 && s.bodies[0].x - BODY_HALF < o.x1 && s.bodies[0].y + BODY_HEIGHT > o.y0 && s.bodies[0].y < o.y1 && s.bodies[0].z < o.z1 && s.bodies[0].z > o.z0).toBe(false);
  });

  test('nobody is ever pushed inside anything, however they stand or move', () => {
    const level = raft({ walls: [{ ...box(4, 5, 0.2, 4, -3, 3), color: '#000' }, { ...box(-6, -3, -3, 3, -3, 3), color: '#000' }], lands: [{ ...box(-5, 12, -5, 0, 2.2, 10), side: '#000', cap: '#fff' }, { ...box(-5, 12, -5, -1, -3, 2.2), side: '#000', cap: '#fff' }] });
    for (const at of [{ x: 0, y: 0 }, { x: 1.9, y: 0 }, { x: 3, y: -1 }, { x: -2.6, y: -1 }, { x: 6, y: -1 }]) for (const x of [-1, 0, 1] as const) {
      const s = createGame(level);
      Object.assign(s.player!, at, { z: 0 });
      for (let t = 0; t < 600; t++) {
        step(s, { x: t % 90 < 45 ? x : 0, z: 0, jump: t % 70 < 10, step: false });
        if (s.player) for (const o of solidsOf(s)) if (!o.body) {
          const shy = { ...o, x0: o.x0 + 0.01, x1: o.x1 - 0.01, y1: o.y1 - 0.01, z0: o.z0 + 0.01, z1: o.z1 - 0.01 };
          expect(hits(s.player, shy), `tick ${t}`).toBe(false);
        }
      }
    }
  });
});
