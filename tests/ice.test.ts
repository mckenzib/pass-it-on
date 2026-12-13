import { describe, expect, test } from 'vitest';
import { createGame, step } from '../src/sim/game';
import { windSoon } from '../src/sim/ice';
import type { GameEvent, Input, Level, State } from '../src/sim/types';
import { box, flatLevel } from './levels';

const still: Input = { x: 0, z: 0, jump: false, step: false };
const right: Input = { ...still, x: 1 };
function run(s: State, n: number, input = still): GameEvent[] { const out: GameEvent[] = []; for (let i = 0; i < n; i++) out.push(...step(s, input)); return out; }
const at = (s: State, x: number, z: number, y = 0) => Object.assign(s.player!, { x, y, z });
/** A long rink from x -20 to 20, with snow where people appear. */
const rink = (o: Partial<Level> = {}) => flatLevel({
  lands: [{ ...box(-20, 20, -5, 0, -3, 3), side: '#000', cap: '#fff', ice: true }, { ...box(-20, 20, -5, 0, 3, 10), side: '#000', cap: '#fff' }],
  spots: [{ x: 0, y: 0, z: 8 }], beacon: { x: 18, y: 0, z: 9 }, ...o,
});

describe('slippery ice', () => {
  test('you keep sliding after letting go, and take time to get going', () => {
    const ice = createGame(rink()), snow = createGame(rink());
    at(ice, -15, 0); at(snow, -15, 6);
    run(ice, 12, right); run(snow, 12, right);
    expect(ice.player!.vx).toBeLessThan(snow.player!.vx * 0.6);
    run(ice, 80, right); run(snow, 80, right);
    const a = ice.player!.x, b = snow.player!.x;
    run(ice, 60); run(snow, 60);
    expect(ice.player!.x - a).toBeGreaterThan(1.5);
    expect(snow.player!.x - b).toBeLessThan(0.6);
  });

  test('a body left while sliding glides on, slows, and stops', () => {
    const s = createGame(rink());
    at(s, -15, 0);
    run(s, 90, right);
    const x = s.player!.x;
    step(s, { ...right, step: true });
    run(s, 500);
    expect(s.bodies[0].x - x).toBeGreaterThan(5);
    expect(s.bodies[0].x - x).toBeLessThan(12);
    expect(s.bodies[0].glide).toBeNull();
  });

  test('a body left standing still, or in mid-air, or on snow, stays put', () => {
    for (const [z, jump] of [[0, false], [0, true], [6, false]] as const) {
      const s = createGame(rink());
      at(s, -15, z);
      if (jump || z) run(s, 60, right);
      if (jump) run(s, 10, { ...right, jump });
      step(s, { ...still, jump, step: true });
      const { x } = s.bodies[0];
      run(s, 120);
      expect(s.bodies[0].x).toBe(x);
    }
  });

  test('a gliding body stops against a wall, and on a button', () => {
    const wall = createGame(rink({ walls: [{ ...box(-5, -4, 0, 3, -3, 3), color: '#000' }] }));
    at(wall, -15, 0);
    run(wall, 80, right); step(wall, { ...right, step: true }); run(wall, 300);
    expect(wall.bodies[0].x).toBeLessThanOrEqual(-5.46);
    expect(wall.bodies[0].x).toBeGreaterThan(-5.7);
    const button = createGame(rink({ buttons: [{ id: 'a', x: -4, y: 0, z: 0 }], gates: [{ ...box(10, 11, 0, 3, -3, 3), button: 'a' }] }));
    at(button, -15, 0);
    run(button, 80, right); step(button, { ...right, step: true }); run(button, 300);
    expect(Math.abs(button.bodies[0].x + 4)).toBeLessThan(0.6);
    expect(button.gateOpen.a).toBe(1);
  });

  test('a body that glides off the edge drops into the sea and floats', () => {
    const s = createGame(rink({ lands: [{ ...box(-20, -8, -5, 0, -3, 3), side: '#000', cap: '#fff', ice: true }, { ...box(-20, 20, -5, 0, 3, 10), side: '#000', cap: '#fff' }] }));
    at(s, -18, 0);
    run(s, 70, right); step(s, { ...right, step: true }); run(s, 300);
    expect(s.bodies[0]).toMatchObject({ kind: 'float', y: -1.3, glide: null });
    expect(s.bodies[0].x).toBeGreaterThan(-8);
  });
});

describe('thin ice', () => {
  const thin = () => flatLevel({ lands: [{ ...box(-5, 5, -5, 0, 2, 10), side: '#000', cap: '#fff' }], beacon: { x: 4, y: 0, z: 9 }, floes: [box(-2, 2, -0.4, 0, -2, 1.8)] });

  test('holds for a moment, breaks, and comes back', () => {
    const s = createGame(thin());
    run(s, 300);
    expect(s.floes[0]).toBe(0);                       // untouched, it lasts
    at(s, 0, 0);
    run(s, 35);
    expect(s.player!.grounded).toBe(true);
    const events = run(s, 60);
    expect(events.some(e => e.type === 'break')).toBe(true);
    expect(s.gen).toBe(1);
    Object.assign(s.bodies[0], { x: 30 });            // out of the way
    run(s, 400);
    expect(s.floes[0]).toBe(0);
  });

  test('a body left on it falls through and stays there as a step, and the hole stays open', () => {
    const s = createGame(thin());
    at(s, 0, 0);
    run(s, 2);
    step(s, { ...still, step: true });
    run(s, 600);
    expect(s.bodies[0]).toMatchObject({ x: 0, z: 0, y: -1.3, kind: 'float' });
    expect(s.floes[0]).toBeGreaterThan(48);
  });

  test('a body hanging above it does not break it', () => {
    const s = createGame(thin());
    at(s, 0, 0);
    s.player!.grounded = true;
    run(s, 14, { ...still, jump: true });
    step(s, { ...still, step: true });
    run(s, 600);
    expect(s.bodies[0].kind).toBe('stay');
    expect(s.bodies[0].y).toBeGreaterThan(0.5);
  });
});

describe('wind', () => {
  const windy = (on = 60, off = 0, o: Partial<Level> = {}) => flatLevel({ lands: [{ ...box(-20, 20, -5, 0, -10, 10), side: '#000', cap: '#fff' }], winds: [{ box: box(-20, 20, 0, 6, -3, 3), push: 9, on, off }], beacon: { x: 18, y: 0, z: 9 }, ...o });

  test('blows you along faster than you can walk against it, but only inside', () => {
    const s = createGame(windy());
    at(s, -10, 0);
    run(s, 60, { ...still, x: -1 });
    expect(s.player!.x).toBeGreaterThan(-9);
    const out = createGame(windy());
    at(out, -10, 5);
    run(out, 60);
    expect(out.player!.x).toBe(-10);
  });

  test('gusts come and go', () => {
    const s = createGame(windy(60, 60));
    at(s, -10, 0);
    run(s, 60);
    const x = s.player!.x;
    expect(x).toBeGreaterThan(-4);
    run(s, 12);
    const calm = s.player!.x;
    run(s, 45);
    expect(s.player!.x - calm).toBeLessThan(0.2);
  });

  test('each gust is announced once as it starts, and can be seen coming', () => {
    const s = createGame(windy(60, 60)), w = s.level.winds![0];
    run(s, 80);
    expect(windSoon(s, w)).toBe(0);
    run(s, 25);
    expect(windSoon(s, w)).toBeGreaterThan(0);
    expect(run(s, 120).filter(e => e.type === 'gust')).toHaveLength(1);
    expect(run(createGame(windy(60, 0)), 200).filter(e => e.type === 'gust')).toHaveLength(0);
  });

  test('a body upwind shelters you; one downwind or off to the side does not', () => {
    for (const [dx, dz, safe] of [[-1.5, 0, true], [1.5, 0, false], [-1.5, 2, false], [-6, 0, false]] as const) {
      const s = createGame(windy());
      s.bodies.push({ x: -10 + dx, y: 0, z: dz, gen: 0, kind: 'stay', age: 0, dropFrom: 0, on: null, glide: null, fall: null });
      at(s, -10, 0);
      run(s, 20);
      if (safe) expect(s.player!.x).toBe(-10); else expect(s.player!.x).toBeGreaterThan(-9);
    }
  });

  test('a wall shelters you too', () => {
    const s = createGame(windy(60, 0, { walls: [{ ...box(-12, -11.5, 0, 2, -1, 1), color: '#000' }] }));
    at(s, -10, 0);
    run(s, 20);
    expect(s.player!.x).toBe(-10);
  });
});
