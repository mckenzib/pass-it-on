import { describe, expect, test } from 'vitest';
import { below, slide, type Mover, type Solid } from '../src/sim/physics';
import { box } from './levels';

const mover = (o: Partial<Mover> = {}): Mover => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grounded: false, ...o });
const ground: Solid = box(-5, 5, -5, 0, -5, 5);

describe('slide', () => {
  test('lands on the ground and stops falling', () => {
    const m = mover({ y: 0.05, vy: -5 });
    const hit = slide(m, [ground], 1 / 60);
    expect(m.y).toBe(0);
    expect(m.vy).toBe(0);
    expect(m.grounded).toBe(true);
    expect(hit).toBe(ground);
  });

  test('a wall stops sideways movement', () => {
    const wall = box(2, 3, 0, 4, -5, 5);
    const m = mover({ vx: 6.5, grounded: true });
    for (let i = 0; i < 60; i++) slide(m, [ground, wall], 1 / 60);
    expect(m.x).toBeLessThan(2 - 0.4);
    expect(m.vx).toBe(0);
  });

  test('a body does not block sideways movement', () => {
    const body: Solid = { ...box(2, 3, 0, 1, -5, 5), body: true };
    const m = mover({ vx: 6.5, grounded: true });
    for (let i = 0; i < 60; i++) slide(m, [ground, body], 1 / 60);
    expect(m.x).toBeGreaterThan(3);
  });

  test('a body does not block upward movement but can be landed on', () => {
    const body: Solid = { ...box(-0.47, 0.47, 1.5, 2.5, -0.47, 0.47), body: true };
    const m = mover({ y: 1, vy: 8, grounded: true });
    slide(m, [body], 1 / 60);
    expect(m.vy).toBe(8);
    const falling = mover({ y: 2.55, vy: -5 });
    slide(falling, [body], 1 / 60);
    expect(falling.y).toBe(2.5);
    expect(falling.grounded).toBe(true);
  });

  test('a head bump stops a jump', () => {
    const ceiling = box(-5, 5, 2, 3, -5, 5);
    const m = mover({ y: 1.0, vy: 8 });
    slide(m, [ground, ceiling], 1 / 60);
    expect(m.vy).toBe(0);
    expect(m.y + 0.95).toBeLessThanOrEqual(2);
  });

  test('a ledge only just out of reach is climbed rather than hit', () => {
    const step = box(1, 5, 0, 0.2, -5, 5);
    const m = mover({ vx: 6.5, vy: 0, grounded: false, y: 0 });
    for (let i = 0; i < 30; i++) slide(m, [ground, step], 1 / 60);
    expect(m.x).toBeGreaterThan(1);
    expect(m.y).toBeCloseTo(0.2, 2);
  });
});

describe('below', () => {
  test('finds the highest top at or just under the feet, ignoring things above', () => {
    const upper = box(-5, 5, 4, 5, -5, 5);
    expect(below(mover({ y: 1 }), [ground, upper])).toBe(0);
    expect(below(mover({ y: 6 }), [ground, upper])).toBe(5);
    expect(below(mover({ x: 20, y: 1 }), [ground])).toBe(-99);
  });
});
