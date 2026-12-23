import { expect, test } from 'vitest';
import { assemble, pickFor } from '../src/daily/island';
import { targetFor } from '../src/sim/game';
import { Pilot } from './pilot';
import { solveDaily } from './daily-solutions';

/** The same player, starting 0.4 s late every time. */
export const late = (p: Pilot): Pilot => { for (const cue of ['flameOut', 'ebb', 'draining', 'settled', 'struck', 'passed', 'lull'] as const) { const wait = p[cue].bind(p); p[cue] = i => wait(i).wait(24); } return p; };

/** Plays every island in one year, in three files so that they run side by side. */
export function year(n: number): void {
  test(`every island in year ${n} can be finished on target, on time and late`, () => {
    for (let day = (n - 1) * 365 + 1; day <= n * 365; day++) {
      const { parts } = pickFor(day), level = assemble(parts, false), what = `Day ${day}, ${parts.map(o => `${o.section.key} ${o.need}`)}`;
      for (const p of [new Pilot(level), late(new Pilot(level))]) {
        try { solveDaily(p, parts); } catch (e) { throw new Error(`${what}: ${(e as Error).message}`); }
        expect([what, p.s.status, p.s.gen]).toEqual([what, 'won', targetFor(level)]);
      }
    }
  }, 120_000);
}
