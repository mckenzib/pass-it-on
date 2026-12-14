import { describe, expect, test } from 'vitest';
import { jetLength, jetNow, jetSoon, tideLevel } from '../src/sim/fire';
import { createGame, solidsOf, step } from '../src/sim/game';
import type { Body, GameEvent, Input, Jet, Level, State, Tide } from '../src/sim/types';
import { box, flatLevel } from './levels';

const still: Input = { x: 0, z: 0, jump: false, step: false };
function run(s: State, n: number, input = still): GameEvent[] { const out: GameEvent[] = []; for (let i = 0; i < n; i++) out.push(...step(s, input)); return out; }
const at = (s: State, x: number, z: number, y = 0) => Object.assign(s.player!, { x, y, z });
const body = (x: number, z: number, y = 0): Body => ({ x, y, z, gen: 0, kind: 'stay', age: 0, dropFrom: 0, on: null, glide: null, fall: null });
const hot = (o: Partial<Level>) => createGame(flatLevel({ lands: [{ ...box(-10, 10, -5, 0, -20, 10), side: '#000', cap: '#fff' }], beacon: { x: 8, y: 0, z: -18 }, ...o }));
const vent = (o: Partial<Jet> = {}): Jet => ({ x: 0, y: 0, z: 0, way: 'up', reach: 3, on: 60, off: 0, ...o });

describe('flame vents', () => {
  test('burn whoever walks in, and the body plugs the vent for the next', () => {
    const s = hot({ jets: [vent()] });
    at(s, 0, 2);
    const events = run(s, 40, { ...still, z: -1 });
    expect(s.gen).toBe(1);
    expect(events.map(e => e.type)).toContain('burn');
    expect(s.bodies[0]).toMatchObject({ kind: 'burnt', y: 0 });
    expect(jetLength(s.level.jets![0], solidsOf(s))).toBe(0);
    run(s, 60);
    at(s, 0, 1.7);
    run(s, 60, { ...still, z: -1, jump: true });
    expect(s.player!.z).toBeLessThan(-1);
    expect(s.gen).toBe(1);
  });

  test('are always plugged by whoever they burn, wherever they were caught', () => {
    // The very edge of a flame used to burn people whose bodies then fell just short of the vent.
    for (let i = 0; i < 40; i++) for (const way of [1, -1] as const) {
      const s = hot({ jets: [vent()] });
      at(s, 0, way * (2 + i * 0.003));
      run(s, 60, { ...still, z: -way as 1 | -1 });
      expect(s.gen).toBe(1);
      expect(jetLength(s.level.jets![0], solidsOf(s))).toBe(0);
    }
    for (let i = 0; i < 40; i++) {
      const s = hot({ jets: [vent()] });
      at(s, 2 + i * 0.003, 0);
      run(s, 60, { ...still, x: -1 });
      expect(jetLength(s.level.jets![0], solidsOf(s))).toBe(0);
    }
  });

  test('cannot be jumped, and cannot be squeezed between when set side by side', () => {
    for (const x of [0, 0.625, 1.25]) {
      const s = hot({ jets: [-1.25, 0, 1.25, 2.5].map(v => vent({ x: v })) });
      at(s, x, 3);
      run(s, 80, { ...still, z: -1, jump: true });
      expect(s.gen).toBe(1);
    }
  });

  test('come and go, with a warning', () => {
    const s = hot({ jets: [vent({ off: 60 })] }), j = s.level.jets![0];
    at(s, 5, 5);
    run(s, 70);
    expect([jetNow(s, j), jetSoon(s, j)]).toEqual([false, 0]);
    at(s, 0, 0);
    run(s, 25);
    expect(s.gen).toBe(0);
    at(s, 5, 5);
    run(s, 15);
    expect(jetSoon(s, j)).toBeGreaterThan(0);
    expect(run(s, 60).filter(e => e.type === 'flame')).toHaveLength(1);
  });
});

describe('flame throwers', () => {
  const across = [vent({ x: -5, y: 0.5, way: 1, reach: 10 }), vent({ x: -5, y: 1.6, way: 1, reach: 10 })];
  test('cannot be passed by walking or jumping', () => {
    for (const jump of [false, true]) for (let start = 2; start < 4; start += 0.25) {
      const s = hot({ jets: across });
      at(s, 0, start);
      run(s, 80, { ...still, z: -1, jump });
      expect(s.gen).toBe(1);
    }
  });

  test('whoever walks in becomes a shield for the next', () => {
    for (const z of [2, -2]) {
      const s = hot({ jets: across }), way = -Math.sign(z) as 1 | -1;
      at(s, 0, z);
      run(s, 40, { ...still, z: way });
      expect(s.bodies[0]).toMatchObject({ kind: 'burnt', z: 0 });
      run(s, 60);
      at(s, 1.4, z);
      run(s, 50, { ...still, z: way });
      expect(s.gen).toBe(1);
    }
  });

  test('a shield on a raft covers whoever stands behind it the whole way through', () => {
    for (const off of [-0.15, 0, 0.15]) {
      const s = hot({ jets: across.map(j => ({ ...j, y: j.y + 0.6 })), ferries: [{ id: 'raft', box: box(-2, 2, 0, 0.6, 2, 6), by: { x: 0, y: 0, z: -10 }, period: 480 }] });
      s.bodies.push({ ...body(-0.9, 4, 0.6), on: 'raft' });
      at(s, 0.35, 4 + off, 0.6);
      run(s, 240);
      expect(s.player!.z).toBeLessThan(-4);
      expect(s.gen).toBe(0);
    }
  });

  test('a body shields whoever is behind it, and not whoever is in front', () => {
    for (const [x, safe] of [[1.5, true], [-3, false]] as const) {
      const s = hot({ jets: across });
      s.bodies.push(body(0, 0));
      at(s, x, 2);
      run(s, 60, { ...still, z: -1 });
      expect(s.gen).toBe(safe ? 0 : 1);
    }
  });
});

describe('rising lava', () => {
  const tide: Tide = { box: box(-10, 10, -0.8, 0.75, -10, 2), period: 240 };
  test('stays low, comes up, and goes down again', () => {
    const s = hot({ tides: [tide] });
    at(s, 0, 5);
    const seen: number[] = [];
    for (let i = 0; i < 240; i++) { step(s, still); seen.push(tideLevel(s, tide)); }
    expect(seen.slice(0, 115).every(y => y === -0.8)).toBe(true);
    expect(Math.max(...seen)).toBeCloseTo(0.75);
    expect(seen.filter(y => y > 0.7).length).toBeGreaterThan(50);
    expect(seen[239]).toBeCloseTo(-0.8);
  });

  test('burns anyone standing low, even if they jump, but not on somebody’s back', () => {
    for (const jump of [false, true]) {
      const s = hot({ tides: [tide] });
      at(s, 0, -3);
      for (let i = 0; i < 235; i++) step(s, { ...still, jump: jump && i % 50 < 30 });
      expect(s.gen).toBe(1);
      expect(s.bodies[0].kind).toBe('burnt');
    }
    const s = hot({ tides: [tide] });
    s.bodies.push(body(0, -3));
    at(s, 0, -3, 1);
    run(s, 480);
    expect(s.gen).toBe(0);
  });
});
