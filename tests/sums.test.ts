/// <reference types="vite/client" />
import { expect, test } from 'vitest';
import { length, wave } from '../src/sim/sums';

test('a length is a length', () => { expect(length(3, 4)).toBe(5); expect(length(2, 3, 6)).toBe(7); });
test('a wave goes from 0 up to 1 and back, once a turn', () => {
  for (let i = -300; i < 900; i++) expect(wave(i / 300)).toBeCloseTo((1 - Math.cos(2 * Math.PI * i / 300)) / 2, 9);
});
// Chrome and Safari give different last digits for these, so a run recorded in one would drift in the other.
test('the rules only use sums that come out the same in every browser', () => {
  const files = Object.values(import.meta.glob('../src/sim/*.ts', { query: '?raw', import: 'default', eager: true })) as string[];
  expect(files.length).toBeGreaterThan(5);
  for (const text of files) expect(text.replace(/\/\*[^]*?\*\/|\/\/.*/g, '')).not.toMatch(/Math\.(hypot|sin|cos|tan|atan2?|exp|pow|log)|\*\*/);
});
