import { describe, expect, test } from 'vitest';
import { allDone, isOpen, loadProgress, nextUp, saveMusic, saveSounds, saveResult, saveResume, type Resume } from '../src/progress';
import type { Body } from '../src/sim/types';

const KEY = 'pass-it-on-v2';
function memory(start: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(start));
  return { get length() { return m.size; }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); } };
}
const fresh = { best: {}, sounds: true, music: true, resume: null };

describe('scores', () => {
  test('the best score only goes down, and is still there next time', () => {
    const store = memory();
    let p = saveResult(loadProgress(store), 1, 2, store);
    p = saveResult(p, 1, 4, store);
    p = saveResult(p, 1, 3, store);
    expect(p.best[1]).toBe(2);
    expect(loadProgress(store).best).toEqual({ 1: 2 });
  });

  test('scores from the first version carry over: 3 left was right on target', () => {
    const store = memory({ 'pass-it-on-v1': '{"best":{"1":3,"2":1},"muted":true}' });
    const p = loadProgress(store, { 1: 6, 2: 7 });
    expect(p).toEqual({ best: { 1: 6, 2: 9 }, sounds: false, music: false, resume: null });
    saveResult(p, 1, 5, store);
    expect(loadProgress(store, { 1: 6, 2: 7 }).best).toEqual({ 1: 5, 2: 9 });
  });

  test('finishing a level opens the next one only', () => {
    const p = loadProgress(null);
    expect([1, 2, 3].map(n => isOpen(p, n))).toEqual([true, false, false]);
    expect([1, 2, 3].map(n => isOpen(saveResult(p, 1, 1, null), n))).toEqual([true, true, false]);
  });
});

test('the mute choice is remembered without touching scores', () => {
  const store = memory();
  saveSounds(saveResult(loadProgress(store), 1, 3, store), false, store);
  expect(loadProgress(store)).toEqual({ best: { 1: 3 }, sounds: false, music: true, resume: null });
});

describe('bad or blocked storage', () => {
  test.each(['', '{oops', 'null', '7', '"hi"', '[]', '{"best":5,"muted":"yes"}', '{"best":[3]}'])('%j starts fresh', text => {
    expect(loadProgress(memory({ [KEY]: text }))).toEqual(fresh);
  });

  test('nonsense scores are dropped and good ones kept', () => {
    const text = '{"best":{"1":3,"2":"4","3":-1,"4":2.5,"x":2,"5":null},"muted":true}';
    expect(loadProgress(memory({ [KEY]: text }))).toEqual({ best: { 1: 3 }, sounds: false, music: false, resume: null });
  });

  test('a store that refuses everything still lets you play on', () => {
    const no = () => { throw new Error('blocked'); };
    const store = { ...memory(), getItem: no, setItem: no } as Storage;
    const p = loadProgress(store);
    expect(p).toEqual(fresh);
    expect(saveResult(p, 1, 3, store).best[1]).toBe(3);
    expect(saveSounds(p, false, store).sounds).toBe(false);
  });
});

describe('when the sky world came, and fire moved from 9 to 12 up to 13 to 16', () => {
  const body: Body = { x: 1, y: 2, z: -3, gen: 1, kind: 'stay', age: 50, dropFrom: 0.4, on: null, glide: null, fall: null };
  const targets = { 8: 10, 9: 10, 10: 11, 11: 12, 12: 13, 13: 14, 14: 15, 15: 17, 16: 20 };
  const old = (best: Record<number, number>, layout?: number, resume: Resume | null = null) => memory({ [KEY]: JSON.stringify({ best, sounds: true, music: true, resume, layout }) });
  const open = (p: ReturnType<typeof loadProgress>) => [8, 9, 10, 12, 13, 14, 15, 16].filter(n => isOpen(p, n));

  test('fire scores move with their levels and stay just as far from the target, once', () => {
    const store = old({ 8: 12, 9: 10, 10: 13, 12: 19 }, 2), p = loadProgress(store, targets);
    expect(p.best).toEqual({ 8: 12, 13: 14, 14: 18, 16: 22 });
    saveResult(p, 8, 11, store);
    expect(loadProgress(store, targets).best).toEqual({ 8: 11, 13: 14, 14: 18, 16: 22 });
  });
  test('so do scores from before fire was first made harder, and from the very first version', () => {
    expect(loadProgress(old({ 8: 12, 9: 6, 10: 9, 12: 13 }), targets).best).toEqual({ 8: 12, 13: 14, 14: 18, 16: 22 });
    expect(loadProgress(memory({ 'pass-it-on-v1': '{"best":{"8":3,"9":3,"10":0}}' }), targets).best).toEqual({ 8: 10, 13: 14, 14: 18 });
  });
  test('whatever was open stays open, and the sky opens for anyone who finished the ice', () => {
    const store = old({ 7: 8, 8: 12 }, 2), p = loadProgress(store, targets);
    expect(open(p)).toEqual([8, 9, 13]);
    saveResult(p, 9, 10, store);
    expect(open(loadProgress(store, targets))).toEqual([8, 9, 10, 13]);
    expect(open(loadProgress(old({ 7: 8, 8: 12, 9: 10, 10: 11 }, 2), targets))).toEqual([8, 9, 13, 14, 15]);
    expect(open(loadProgress(old({ 7: 8 }, 2), targets))).toEqual([8]);
  });
  test('the map starts at the first open level not finished yet, or the last one open', () => {
    const ids = Array.from({ length: 16 }, (_, i) => i + 1), all = Object.fromEntries(ids.map(n => [n, 9]));
    const next = (best: Record<number, number>, layout: number) => nextUp(loadProgress(old(best, layout), targets), ids);
    expect(next({}, 3)).toBe(1);
    expect(next({ 1: 6, 2: 7 }, 3)).toBe(3);
    expect(next(Object.fromEntries(ids.slice(0, 10).map(n => [n, 30])), 2)).toBe(9);
    expect(next(all, 3)).toBe(16);
  });
  test('someone new has to finish the sky first', () => { expect(open(loadProgress(old({ 7: 8, 8: 12 }, 3), targets))).toEqual([8, 9]); });
  test('anyone who had beaten the game still has the ending', () => {
    const ids = Array.from({ length: 16 }, (_, i) => i + 1), twelve = Object.fromEntries(ids.slice(0, 12).map(n => [n, 30]));
    const store = old(twelve, 2), p = loadProgress(store, targets);
    expect(allDone(p, ids)).toBe(true);
    saveResult(p, 9, 10, store);
    expect(allDone(loadProgress(store, targets), ids)).toBe(true);
    expect(allDone(loadProgress(old({ ...twelve, 4: undefined as never }, 2), targets), ids)).toBe(false);
  });
  test('a place in an old fire level is dropped, as its sections have moved, and others are kept', () => {
    const at = { spot: 2, gen: 4, tick: 900, kept: [body], run: ['E900'] };
    expect(loadProgress(old({}, 2, { level: 9, ...at }), targets).resume).toBeNull();
    expect(loadProgress(old({}, 2, { level: 8, ...at }), targets).resume).toEqual({ level: 8, ...at });
    expect(loadProgress(old({}, 3, { level: 9, ...at }), targets).resume).toEqual({ level: 9, ...at });
  });
});

describe('carrying on after a reload', () => {
  const body: Body = { x: 1, y: 2, z: -3, gen: 1, kind: 'stay', age: 50, dropFrom: 0.4, on: 'a', glide: null, fall: null };
  const at: Resume = { level: 3, spot: 2, gen: 4, tick: 900, kept: [body] };

  test('the place is kept, then forgotten, without touching scores', () => {
    const store = memory();
    let p = saveResume(saveResult(loadProgress(store), 1, 6, store), at, store);
    expect(loadProgress(store)).toEqual({ best: { 1: 6 }, sounds: true, music: true, resume: at });
    p = saveSounds(p, false, store);
    expect(loadProgress(store).resume).toEqual(at);
    saveResume(p, null, store);
    expect(loadProgress(store)).toEqual({ best: { 1: 6 }, sounds: false, music: true, resume: null });
  });

  const reloaded = (resume: unknown) => loadProgress(memory({ [KEY]: JSON.stringify({ best: {}, resume, layout: 2 }) })).resume;

  test('the recording of the run so far is kept with the place', () => {
    expect(reloaded({ ...at, run: ['E600', 'B3'] })).toEqual({ ...at, run: ['E600', 'B3'] });
    expect(reloaded(at)!.run).toBeUndefined();
  });

  test.each([[['!']], ['E6'], [[5]], [[]], [null]])('a damaged recording %j is dropped, but not the place', run => {
    expect(reloaded({ ...at, run })).toEqual(at);
  });

  test('a body that was still sliding or falling goes on doing so', () => {
    const moving = { ...body, glide: { vx: 3, vz: -1 }, fall: 2 };
    expect(reloaded({ ...at, kept: [moving] })!.kept).toEqual([moving]);
    expect(reloaded({ ...at, kept: [{ ...body, glide: { vx: 'x', vz: 1 }, fall: 'x' }] })!.kept).toEqual([body]);
  });

  test.each([
    5, [], {}, { ...at, level: 'x' }, { ...at, spot: -1 }, { ...at, spot: 1.5 }, { ...at, gen: null }, { ...at, tick: -4 }, { ...at, kept: 3 },
    { ...at, kept: [{ ...body, x: 'left' }] }, { ...at, kept: [{ ...body, kind: 'ghost' }] }, { ...at, kept: [null] },
  ])('a damaged place %# is dropped', resume => {
    expect(loadProgress(memory({ [KEY]: JSON.stringify({ best: { 1: 6 }, sounds: true, music: true, resume }) }))).toEqual({ best: { 1: 6 }, sounds: true, music: true, resume: null });
  });
});

test('music is on until it is turned off, and that is remembered apart from sound', () => {
  const store = memory({});
  expect(loadProgress(store).music).toBe(true);
  saveMusic(loadProgress(store), false, store);
  expect(loadProgress(store)).toMatchObject({ music: false, sounds: true });
  saveSounds(loadProgress(store), false, store);
  expect(loadProgress(store)).toMatchObject({ music: false, sounds: false });
});
