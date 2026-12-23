import { expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { medalFor, targetFor } from '../src/sim/game';

test('gold for meeting the target, a crown for beating it, nothing for going over or not finishing', () => {
  for (const l of LEVELS) {
    const t = targetFor(l);
    expect([t + 1, t, t - 1, undefined].map(n => medalFor(l, n))).toEqual([null, 'gold', 'crown', null]);
  }
});
