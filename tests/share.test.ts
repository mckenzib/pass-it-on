import { describe, expect, test } from 'vitest';
import { nextIsland, shareText, untilNext } from '../src/daily/share';

const LINK = 'https://example.test/';
describe('sharing a daily island', () => {
  test('a square for each person, a group for each section, and nothing that gives the puzzle away', () => {
    expect(shareText(12, [2, 1, 3], 6, LINK)).toBe('Pass It On, Island 12\n🟧🟧 🟧 🟧🟧🟧 · on target 🔥\nhttps://example.test/');
  });
  test('over and under the target', () => {
    expect(shareText(3, [2, 1, 4], 6, LINK)).toContain('· 1 over the target');
    expect(shareText(3, [1, 1, 3], 6, LINK)).toContain('· better than the target 👑');
  });
  test('a very long struggle stays short, and nobody at all still shows', () => {
    expect(shareText(3, [12, 0, 1], 6, LINK)).toContain('🟧×12 ✨ 🟧 ·');
  });
});
test('an island finished after midnight does not promise the next one tomorrow', () => {
  expect(nextIsland(new Date(2026, 11, 22, 16, 48), 2)).toBe('Next island in 7 h 12 min.');
  expect(nextIsland(new Date(2026, 11, 23, 0, 5), 2)).toBe('A new island is waiting on the map.');
});
test('how long until the next island', () => {
  expect(untilNext(new Date(2026, 11, 22, 16, 48))).toBe('7 h 12 min');
  expect(untilNext(new Date(2026, 11, 22, 23, 15))).toBe('45 min');
  expect(untilNext(new Date(2026, 11, 22, 23, 59, 40))).toBe('1 min');
});
