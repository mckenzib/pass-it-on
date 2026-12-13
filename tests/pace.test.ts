import { expect, test } from 'vitest';
import { Pace } from '../src/render/pace';

/** Runs `n` frames on a device whose frame time depends on the sharpness. */
function run(p: Pace, n: number, ms: (sharpness: number) => number): void {
  let now = 0;
  for (let i = 0; i < n; i++) p.frame(now += ms(p.sharpness));
}

test('a fast device keeps full sharpness', () => {
  const p = new Pace();
  run(p, 2000, () => 16.7);
  expect(p.sharpness).toBe(1);
});

test('a slow one gives up sharpness until it keeps up, and no further', () => {
  const p = new Pace();
  run(p, 3000, s => Math.max(16.7, 34 * s * s));
  expect(p.sharpness).toBeLessThan(1);
  expect(34 * p.sharpness ** 2).toBeLessThan(24);
  expect(p.sharpness).toBeGreaterThan(0.6);
});

test('if it makes no difference, such as a phone saving power at 30 frames a second, it goes back to sharp', () => {
  const p = new Pace();
  run(p, 3000, () => 33.4);
  expect(p.sharpness).toBe(1);
});

test('one long pause is not slowness', () => {
  const p = new Pace();
  let now = 0;
  for (let i = 0; i < 1000; i++) p.frame(now += i % 100 === 50 ? 900 : 16.7);
  expect(p.sharpness).toBe(1);
});
