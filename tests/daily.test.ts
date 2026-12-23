import { describe, expect, test } from 'vitest';
import { assemble, dayNumber, islandFor, pickFor, TARGETS } from '../src/daily/island';
import { BOX } from '../src/daily/sections';
import { createGame, step, targetFor } from '../src/sim/game';
import { Pilot } from './pilot';
import { solveDaily } from './daily-solutions';

const YEARS = Array.from({ length: 3 * 365 }, (_, i) => i + 1);

describe('the date', () => {
  test('the first island is a Monday, and the number goes up by one at midnight where you are', () => {
    expect(dayNumber(new Date(2026, 11, 21, 0, 0))).toBe(1);
    expect(dayNumber(new Date(2026, 11, 21, 23, 59))).toBe(1);
    expect(dayNumber(new Date(2026, 11, 22, 0, 0))).toBe(2);
    expect(dayNumber(new Date(2027, 11, 21, 12))).toBe(366);
  });
  test('clocks going forward or back never skip or repeat a day', () => {
    for (let d = 0; d < 800; d++) expect(dayNumber(new Date(2026, 11, 21 + d, 3))).toBe(d + 1);
  });
});

describe('the pick', () => {
  test('three different ideas from one world, adding up to the target for the day of the week', () => {
    for (const day of YEARS) {
      const { parts } = pickFor(day);
      expect(new Set(parts.map(p => p.section.key)).size).toBe(3);
      expect(new Set(parts.map(p => p.section.world)).size).toBe(1);
      expect(targetFor(islandFor(day))).toBe(TARGETS[(day - 1) % 7]);
      for (const p of parts) expect(p.section.needs).toContain(p.need);
    }
  });
  test('never the same world two days running, and every world has its turn', () => {
    const worlds = YEARS.map(d => pickFor(d).parts[0].section.world);
    worlds.forEach((w, i) => { if (i) expect(w).not.toBe(worlds[i - 1]); });
    for (const w of ['water', 'ice', 'sky', 'lava']) expect(worlds.filter(o => o === w).length).toBeGreaterThan(250);
  });
  test('the same day is always the same island', () => { expect(islandFor(40)).toEqual(islandFor(40)); });
  test('a section never turns up before its first day', () => {
    for (const day of YEARS) for (const p of pickFor(day).parts) expect(p.section.from ?? 1).toBeLessThanOrEqual(day);
  });
});

const EACH = BOX.flatMap(section => section.needs.map(need => ({ name: `${section.key}, ${need}`, section, need })));
const late = (p: Pilot) => { for (const cue of ['flameOut', 'ebb', 'draining', 'settled', 'struck', 'passed'] as const) { const wait = p[cue].bind(p); p[cue] = i => wait(i).wait(24); } return p; };

describe('each section', () => {
  test.each(EACH)('$name: finished on target, on time and late', ({ section, need }) => {
    const parts = [{ section, need }], level = assemble(parts, false);
    for (const p of [new Pilot(level), late(new Pilot(level))]) { solveDaily(p, parts); expect(p.s.status).toBe('won'); expect(p.s.gen).toBe(need); }
  });
  test.each(EACH)('$name: works the same with left and right swapped', ({ section, need }) => {
    const parts = [{ section, need }], p = new Pilot(assemble(parts, false)), s = createGame(assemble(parts, true));
    solveDaily(p, parts);
    for (const i of p.inputs) step(s, { ...i, x: -i.x as -1 | 0 | 1 });
    expect(s.status).toBe('won'); expect(s.gen).toBe(need);
  });
  test.each(EACH)('$name: has words, and its checkpoint and beacon stand on land', ({ section, need }) => {
    const l = assemble([{ section, need }], false);
    expect(l.tips[0].before.length).toBeGreaterThan(10); expect(l.tips[0].after.length).toBeGreaterThan(10);
    for (const at of [...l.spots, ...l.buttons, l.beacon]) expect(l.lands.some(b => at.x > b.x0 && at.x < b.x1 && at.z > b.z0 && at.z < b.z1 && Math.abs(b.y1 - at.y) < 1e-6)).toBe(true);
  });
});

test('every island for three years can be finished on target, on time and late', () => {
  for (const day of YEARS) {
    const { parts } = pickFor(day), level = assemble(parts, false);
    for (const p of [new Pilot(level), late(new Pilot(level))]) {
      try { solveDaily(p, parts); } catch (e) { throw new Error(`Day ${day}, ${parts.map(o => `${o.section.key} ${o.need}`)}: ${(e as Error).message}`); }
      if (p.s.status !== 'won' || p.s.gen !== targetFor(level)) throw new Error(`Day ${day}, ${parts.map(o => `${o.section.key} ${o.need}`)}: ${p.s.status} with ${p.s.gen}`);
    }
  }
}, 240_000);
