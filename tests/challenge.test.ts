import { describe, expect, test } from 'vitest';
import { challengeText, Ghost, judge, linkCode, MOST_LETTERS, openCode, shapeOf, type Challenge } from '../src/challenge';
import { LEVELS } from '../src/levels';
import { carryOn, createGame, familySize, step } from '../src/sim/game';
import { lossThenSolved, solved } from './runs';

const first = LEVELS[0];
const opened = async (code: string, levels = LEVELS) => await openCode('#c=' + code, levels) as Challenge;

describe('the code in a link', () => {
  test.each(LEVELS.map(l => [l.name, l] as const))('%s goes there and back', async (_, l) => {
    const { run, s } = solved(l), code = (await linkCode(l, run))!;
    expect(code).toMatch(/^[\w.-]*\w$/);
    expect(code).toMatch(/[A-Za-z0-9]$/);
    expect(code.length).toBeLessThan(2000);
    expect(await opened(code)).toEqual({ level: l, run, gen: s.gen, tick: s.tick });
  });
  test('families that ran out are in it', async () => {
    const { run, s } = lossThenSolved(first, 2);
    expect(await opened((await linkCode(first, run))!)).toMatchObject({ gen: s.gen, tick: s.tick });
  });
  test('no challenge in the address is not a damaged one', async () => {
    for (const hash of ['', '#', '#map']) expect(await openCode(hash, LEVELS)).toBeNull();
  });
  test('cut short anywhere, or with a letter wrong, it is damaged', async () => {
    const code = (await linkCode(first, solved(first).run))!;
    for (let n = 0; n < code.length; n += 7) expect(await openCode('#c=' + code.slice(0, n), LEVELS)).toBe('damaged');
    for (let n = 0; n < code.length; n += 11) expect(await openCode('#c=' + code.slice(0, n) + (code[n] === 'q' ? 'r' : 'q') + code.slice(n + 1), LEVELS)).toBe('damaged');
    expect(await openCode('#c=' + 'A'.repeat(50_000), LEVELS)).toBe('damaged');
  });
  test('a level that has changed since says so, but new words or colors do not matter', async () => {
    const code = (await linkCode(first, solved(first).run))!;
    const moved = { ...first, beacon: { ...first.beacon, z: first.beacon.z - 1 } }, painted = { ...first, name: 'Baby Steps', tips: [], trees: [], lands: first.lands.map(l => ({ ...l, cap: '#123456' })) };
    expect(await openCode('#c=' + code, [moved])).toBe('changed');
    expect(await openCode('#c=' + code, [])).toBe('changed');
    expect((await opened(code, [painted])).level).toBe(painted);
  });
  test('a run that never gets there, carries on afterwards, or takes over an hour makes no link', async () => {
    const { run } = solved(first);
    expect(await linkCode(first, ['E60'])).toBeNull();
    expect(await linkCode(first, [run[0] + 'E9'])).toBeNull();
    expect(await linkCode(first, ['E216000' + run[0]])).toBeNull();
    expect(await linkCode(first, [...Array(5000).fill(''), ...run])).toBeNull();
    expect(await linkCode(first, null)).toBeNull();
  });
  test('a run too long for some apps makes no link', async () => {
    let part = '', n = 7;
    while (part.length < MOST_LETTERS * 3) { n = (n * 1103515245 + 12345) % 2147483648; part += 'DEF'[n % 3] + (n % 7 + 2); }
    expect(await linkCode(first, [part + solved(first).run[0]])).toBeNull();
  });
  test('a link sent before still works. If this fails, movement has changed: add one to RULES and replace the link', async () => {
    expect(await opened(KEPT)).toMatchObject({ gen: 6, tick: 2379 });
  });
});
const KEPT = '1.dY9bCsNACEW3lNHrPD5jEIYYhNlEoPvfQMmkDf3pl3h8HbU2K91Ek7jAwPoDUFVm4lyDBzpZ3bAow_JFE4KHxGngC5OYdIMnCR4lxEhNnGrQKMGW1wJNZOjGmpqjBM2dZaN0gBx71jY3r7TszXGIMylNpDnd8RGVMs89olNJ6G8JRXF_A9Fs3Mny1TkVbml5XdOoX5aDRw4xBPH5r8SLOqfPL1Xb8gY.11slin475ncm.zu007qifjtrk';

describe('the ghost', () => {
  test('keeps to the clock of whoever is racing it, through families that run out, and waits at the end', () => {
    const { run, s } = lossThenSolved(first, 1), g = new Ghost({ level: first, run, gen: s.gen, tick: s.tick });
    for (let t = 0; t <= s.tick + 50; t += 3) { g.keepUp(t); expect(g.state.tick).toBe(Math.min(t, s.tick)); }
    expect(g.state).toMatchObject({ status: 'won', gen: s.gen });
  });
  test('the fallen of a family that ran out are let go', () => {
    const { run, s } = lossThenSolved(first, 1), g = new Ghost({ level: first, run, gen: s.gen, tick: s.tick });
    while (g.state.family === familySize(first, 0)) g.keepUp(g.state.tick + 1);
    expect(g.gone).toHaveLength(familySize(first, 0));
  });
  test('does nothing to the game it runs beside', () => {
    const { run, s } = solved(first), mine = createGame(first), alone = createGame(first), g = new Ghost({ level: first, run, gen: s.gen, tick: s.tick });
    for (let t = 0; t < 600; t++) { for (const o of [mine, alone]) step(o, { x: 0, z: 0, jump: t % 90 === 0, step: false }); g.keepUp(mine.tick); }
    expect(mine).toEqual(alone);
    expect(carryOn(mine)).toEqual(carryOn(alone));
  });
});

test('fewest left behind wins, then the quicker time', () => {
  const them = { gen: 9, tick: 5000 };
  expect(judge({ gen: 8, tick: 9000 }, them)).toBe('won');
  expect(judge({ gen: 10, tick: 100 }, them)).toBe('lost');
  expect(judge({ gen: 9, tick: 4999 }, them)).toBe('won');
  expect(judge({ gen: 9, tick: 5001 }, them)).toBe('lost');
  expect(judge({ gen: 9, tick: 5000 }, them)).toBe('draw');
});
test('the message that goes with it', () => {
  expect(challengeText('Windbreak', 9, 'https://example.test/#c=1')).toBe('I left 9 behind on Windbreak. Can you leave fewer?\nhttps://example.test/#c=1');
  expect(challengeText('Windbreak', 0, 'x')).toContain('I left nobody behind on Windbreak. Can you match that?');
});
test('every level has a shape of its own', () => { expect(new Set(LEVELS.map(shapeOf)).size).toBe(LEVELS.length); });
