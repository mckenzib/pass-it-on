import { describe, expect, test } from 'vitest';
import { isOpen, loadProgress, saveMuted, saveResult } from '../src/progress';

const KEY = 'pass-it-on-v1';
function memory(start: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(start));
  return { get length() { return m.size; }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); } };
}
const fresh = { best: {}, muted: false };

describe('scores', () => {
  test('the best score only goes up, and is still there next time', () => {
    const store = memory();
    let p = saveResult(loadProgress(store), 1, 2, store);
    p = saveResult(p, 1, 4, store);
    p = saveResult(p, 1, 3, store);
    expect(p.best[1]).toBe(4);
    expect(loadProgress(store).best).toEqual({ 1: 4 });
  });

  test('finishing a level opens the next one only', () => {
    const p = loadProgress(null);
    expect([1, 2, 3].map(n => isOpen(p, n))).toEqual([true, false, false]);
    expect([1, 2, 3].map(n => isOpen(saveResult(p, 1, 1, null), n))).toEqual([true, true, false]);
  });
});

test('the mute choice is remembered without touching scores', () => {
  const store = memory();
  saveMuted(saveResult(loadProgress(store), 1, 3, store), true, store);
  expect(loadProgress(store)).toEqual({ best: { 1: 3 }, muted: true });
});

describe('bad or blocked storage', () => {
  test.each(['', '{oops', 'null', '7', '"hi"', '[]', '{"best":5,"muted":"yes"}', '{"best":[3]}'])('%j starts fresh', text => {
    expect(loadProgress(memory({ [KEY]: text }))).toEqual(fresh);
  });

  test('nonsense scores are dropped and good ones kept', () => {
    const text = '{"best":{"1":3,"2":"4","3":-1,"4":2.5,"x":2,"5":null},"muted":true}';
    expect(loadProgress(memory({ [KEY]: text }))).toEqual({ best: { 1: 3 }, muted: true });
  });

  test('a store that refuses everything still lets you play on', () => {
    const no = () => { throw new Error('blocked'); };
    const store = { ...memory(), getItem: no, setItem: no } as Storage;
    const p = loadProgress(store);
    expect(p).toEqual(fresh);
    expect(saveResult(p, 1, 3, store).best[1]).toBe(3);
    expect(saveMuted(p, true, store).muted).toBe(true);
  });
});
