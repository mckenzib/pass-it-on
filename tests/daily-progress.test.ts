import { describe, expect, test } from 'vitest';
import { loadProgress, saveDaily, saveDailyResume, saveResult, saveResume, type Progress } from '../src/progress';

const shelf = (text?: string) => { let v: string | null = text ?? null; return { getItem: () => v, setItem: (_: string, s: string) => { v = s; } } as unknown as Storage; };
const place = { spot: 1, gen: 3, tick: 900, kept: [] };
const blank = (): Progress => ({ best: {}, sounds: true, music: true, resume: null });

describe('saving the daily island', () => {
  test('the best of the day is kept, with who stayed where, and counts once', () => {
    const s = shelf();
    let p = saveDaily(blank(), 5, [2, 2, 3], s);
    p = saveDaily(p, 5, [2, 1, 3], s);
    p = saveDaily(p, 5, [3, 3, 3], s);
    expect(loadProgress(s).daily).toEqual({ day: 5, split: [2, 1, 3], done: 1, resume: null });
  });
  test('a new day starts afresh, and the count goes up even after days away', () => {
    const p = saveDaily(saveDaily(blank(), 5, [1, 1, 2], null), 9, [4, 4, 4], null);
    expect(p.daily).toEqual({ day: 9, split: [4, 4, 4], done: 2, resume: null });
  });
  test('finishing an older island never replaces a newer one', () => {
    const p = saveDaily(saveDaily(blank(), 9, [1, 1, 2], null), 8, [1, 1, 1], null);
    expect(p.daily).toMatchObject({ day: 9, split: [1, 1, 2], done: 1 });
  });
  test('its saved place is its own', () => {
    const s = shelf(), levels = { ...place, level: 7 };
    let p = saveResume(blank(), levels, s);
    p = saveDailyResume(p, { ...place, level: 5, split: [2] }, s);
    p = saveResult(p, 7, 9, s);
    const back = loadProgress(s);
    expect(back.resume).toEqual(levels);
    expect(back.daily).toEqual({ day: 0, split: [], done: 0, resume: { ...place, level: 5, split: [2] } });
    expect(saveDailyResume(back, null, s).daily!.resume).toBeNull();
    expect(loadProgress(s).resume).toEqual(levels);
  });
  test('a damaged save is ignored without losing the levels', () => {
    for (const daily of ['x', 3, null, { day: -1 }, { day: 2, split: 'no', done: 1 }, { day: 2, split: [1, -4], done: 1 }]) {
      const p = loadProgress(shelf(JSON.stringify({ best: { 1: 6 }, layout: 3, daily })));
      expect(p.best).toEqual({ 1: 6 }); expect(p.daily).toBeUndefined();
    }
    expect(loadProgress(shelf(JSON.stringify({ best: {}, layout: 3, daily: { day: 2, split: [1, 1, 2], done: 1, resume: { level: 'x' } } }))).daily).toEqual({ day: 2, split: [1, 1, 2], done: 1, resume: null });
  });
});
