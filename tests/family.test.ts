import { expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { createGame } from '../src/sim/game';
import { familyNote } from '../src/ui/family';

const at = (level: number, o = {}) => Object.assign(createGame(LEVELS[level]), o);

test('the first level explains the family count, and follows it down', () => {
  const s = at(0);
  expect(familyNote(s)).toBe('These are your lives. When one falls or stops, the next takes over.');
  s.gen = 1;
  expect(familyNote(s)).toBe(`One stayed behind, so ${s.family - 1} are left.`);
  s.gen = s.family - 1;
  expect(familyNote(s)).toBe('Only one left! If they go too, a new family starts here.');
  s.gen = s.family;
  expect(familyNote(s)).toBe('');
});

test('it stays out of the way after the first checkpoint, once won, and in other levels', () => {
  expect(familyNote(at(0, { spot: 1 }))).toBe('');
  expect(familyNote(at(0, { status: 'won' }))).toBe('');
  expect(familyNote(at(1))).toBe('');
});
