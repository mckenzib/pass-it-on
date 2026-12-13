import { expect, test } from 'vitest';
import { chosenBy, type Spot } from '../src/ui/choose';

const isles: (Spot | null)[] = [{ x: 100, y: 600, r: 80 }, { x: 260, y: 430, r: 70 }, { x: 80, y: 310, r: 55 }, null];
const at = (x: number, y: number) => ({ x, y });

test('a tap on an island chooses it, even if the finger wobbles', () => {
  expect(chosenBy(at(260, 430), at(260, 430), isles, 0)).toBe(1);
  expect(chosenBy(at(90, 300), at(96, 307), isles, 0)).toBe(2);
});
test('where islands overlap, the nearest middle wins', () => {
  expect(chosenBy(at(190, 500), at(190, 500), [{ x: 100, y: 600, r: 200 }, { x: 200, y: 490, r: 70 }], 0)).toBe(1);
});
test('a tap on open water changes nothing', () => {
  expect(chosenBy(at(330, 100), at(330, 100), isles, 1)).toBe(1);
});
test('the map follows the finger: pulling it down or left brings the next island', () => {
  expect(chosenBy(at(200, 300), at(205, 380), isles, 1)).toBe(2);
  expect(chosenBy(at(200, 380), at(205, 300), isles, 1)).toBe(0);
  expect(chosenBy(at(250, 300), at(150, 310), isles, 1)).toBe(2);
  expect(chosenBy(at(150, 300), at(250, 310), isles, 1)).toBe(0);
});
