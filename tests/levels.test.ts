import { describe, expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { createGame, step } from '../src/sim/game';
import type { State } from '../src/sim/types';
import { Pilot } from './pilot';
import { SOLUTIONS } from './solutions';

const left = (s: State) => s.family - s.gen;

describe('every level', () => {
  test('there are four, numbered in order', () => {
    expect(LEVELS.map(l => l.id)).toEqual([1, 2, 3, 4]);
  });

  test.each(LEVELS)('$name can be finished', l => {
    const p = new Pilot(l);
    SOLUTIONS[l.id](p);
    expect(p.s.status).toBe('won');
    expect(left(p.s)).toBeGreaterThanOrEqual(l.target);
  });

  // Tries every mix of running and jumping from each starting place, with a short hold on each choice.
  // Without leaving a body, nobody may get to the next checkpoint or the beacon.
  test.each(LEVELS.flatMap(l => l.spots.map((_, spot) => ({ name: l.name, l, spot }))))('$name, start $spot: cannot be done alone', ({ l, spot }) => {
    const first = createGame(l);
    first.spot = spot;
    Object.assign(first.player!, l.spots[spot]);
    const seen = new Set<string>(), queue: State[] = [first];
    for (let i = 0; i < queue.length; i++) {
      for (const x of [-1, 0, 1] as const) for (const z of [-1, 0, 1] as const) for (const jump of [false, true]) {
        const from = queue[i], s: State = { ...from, player: { ...from.player! }, gateOpen: { ...from.gateOpen }, pressed: { ...from.pressed }, bodies: [] };
        for (let t = 0; t < 8 && s.player && s.status === 'play'; t++) step(s, { x, z, jump, step: false });
        if (s.status === 'won' || s.spot !== spot) throw new Error(`Got through alone, by ${JSON.stringify(from.player)}`);
        const p = s.player;
        if (!p) continue;                         // fell in: that is a body
        const key = [p.x, p.y, p.z * 1.5, p.vx / 6, p.vy / 6, p.vz / 6].map(Math.round).join() + p.grounded + s.jumpHeld + Object.values(s.gateOpen).map(g => g > 0.75);
        if (!seen.has(key)) { seen.add(key); queue.push(s); }
      }
    }
    expect(seen.size).toBeGreaterThan(500);
  }, 60_000);

  test.each(LEVELS)('$name is well formed', l => {
    const onLand = (v: { x: number; y: number; z: number }) =>
      l.lands.some(b => v.x > b.x0 + 0.4 && v.x < b.x1 - 0.4 && v.z > b.z0 + 0.4 && v.z < b.z1 - 0.4 && Math.abs(b.y1 - v.y) < 1e-6);
    expect(l.spots.length).toBeGreaterThanOrEqual(1);
    expect(l.spots.length).toBeLessThanOrEqual(2);
    for (const at of [...l.spots, ...l.buttons, l.beacon]) expect(onLand(at)).toBe(true);
    for (const g of l.gates) expect(l.buttons.map(b => b.id)).toContain(g.button);
    for (const b of l.buttons) expect(l.gates.some(g => g.button === b.id)).toBe(true);
    for (const t of l.tips) expect(t.spot).toBeLessThan(l.spots.length);
    expect(l.tips.length).toBe(l.spots.length);
    const family = l.minBodies + 3;
    expect(family).toBeGreaterThanOrEqual(5);
    expect(family).toBeLessThanOrEqual(8);
    expect(l.target).toBeGreaterThan(0);
    expect(l.target).toBeLessThanOrEqual(family - l.minBodies);
  });
});

/** Small seeded random numbers, so a failure can be repeated. */
function random(seed: number): () => number {
  let a = seed * 2654435761 >>> 0;
  return () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

describe('the big wall', () => {
  // Ben got stuck here in the first version. Badly placed and badly timed steps must still get you up.
  test.each(Array.from({ length: 50 }, (_, i) => i + 1))('sloppy climb %i gets up', seed => {
    const p = new Pilot(LEVELS[3]), { s } = p, rnd = random(seed), vary = (n: number) => (rnd() * 2 - 1) * n;
    const wall = 5.2, face = -8, reach = 2.2;
    const toward = (d: number) => (Math.abs(d) < 0.12 ? 0 : d > 0 ? 1 : -1);
    // Each person in turn: climb the highest step in reach; with none left, jump and stop somewhere near the last one.
    let stand = 0, air = 0, gen = -1, offset = 0, stopAt = 0, held = false;
    for (let t = 0; t < 60 * 120 && s.status === 'play' && s.spot === 0; t++) {
      const q = s.player;
      if (!q) { p.wait(1); continue; }
      if (s.gen !== gen) { gen = s.gen; offset = vary(1.5); stopAt = Math.round(22 + vary(10)); }
      if (q.grounded) { stand = q.y; air = 0; } else air++;
      const steps = s.bodies.filter(b => b.kind === 'stay').sort((a, b) => b.y - a.y);
      const next = steps.find(b => b.y + 1 > stand + 0.1 && b.y + 1 < stand + reach);
      const over = wall < stand + reach;
      const tx = over ? q.x : next ? next.x : (steps[0]?.x ?? 0) + offset;
      const tz = over ? face - 1.5 : next ? next.z : face + 0.9;
      const close = Math.hypot(tx - q.x, tz - q.z) < 2 || stand > 0.5;
      const jump: boolean = q.grounded ? close && !held : held;
      p.tick({ x: toward(tx - q.x), z: toward(tz - q.z), jump, step: !over && !next && !q.grounded && air >= stopAt });
      held = jump;
    }
    expect(s.spot).toBe(1);                         // reached the checkpoint at the top
    expect(s.family - s.gen).toBeGreaterThan(0);
  });
});
