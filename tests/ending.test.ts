import { describe, expect, test } from 'vitest';
import { endingTotal, FAMILY_COUNT, FINALE, HERO, litAt, PARTY_AT, showing, total, whereIs } from '../src/ending';
import { islandAt } from '../src/ending';
import { LEVELS } from '../src/levels';
import { allDone } from '../src/progress';

test('there is an island for every level', () => { expect(FAMILY_COUNT).toBe(LEVELS.length * 3); });
const all = Array.from({ length: FAMILY_COUNT }, (_, i) => i);

describe('the ending', () => {
  test('beacons light one by one, from the Volcano back to First Steps', () => {
    const order = Array.from({ length: 16 }, (_, i) => litAt(15 - i));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(16);
    expect(order[0]).toBeGreaterThan(60);
  });

  test('everybody sleeps on their own island until its beacon lights, then wakes', () => {
    for (const id of all) {
      const i = Math.floor(id / 3), home = islandAt(i), before = whereIs(id, litAt(i) - 1), after = whereIs(id, litAt(i) + 30);
      expect(before.asleep).toBe(true);
      expect(Math.hypot(before.x - home.x, before.z - home.z)).toBeLessThan(2.4);
      expect(after.asleep).toBe(false);
    }
  });

  test('nobody ever jumps from one place to another', () => {
    for (const id of [...all, HERO]) for (let t = 1; t < FINALE + 100; t++) {
      const a = whereIs(id, t - 1), b = whereIs(id, t);
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.65);
    }
  });

  test('all of them are at the party by the finale, with room to stand', () => {
    const there = [...all, HERO].map(id => whereIs(id, FINALE));
    for (const [i, p] of there.entries()) {
      expect(p.flying).toBe(false);
      expect(Math.hypot(p.x - PARTY_AT.x, p.z - PARTY_AT.z)).toBeLessThan(7);
      for (const q of there.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(0.95);
    }
  });

  test('the closing words give the player’s own total', () => {
    expect(endingTotal({ 1: 6, 2: 7, 12: 11 })).toBe(24);
    expect(showing(FINALE - 1, 94)).toEqual([]);
    expect(showing(FINALE + 400, 94)).toEqual(['94 stayed behind.', 'Nobody was left behind.']);
    expect(showing(FINALE + 60, 94)).toEqual(['94 stayed behind.']);
    expect(total).toBeGreaterThan(FINALE);
  });
});

test('the ending opens only once every level is finished', () => {
  const ids = [1, 2, 3];
  expect(allDone({ best: { 1: 6, 2: 7 }, sounds: true, music: true, resume: null }, ids)).toBe(false);
  expect(allDone({ best: { 1: 6, 2: 7, 3: 9 }, sounds: true, music: true, resume: null }, ids)).toBe(true);
});
