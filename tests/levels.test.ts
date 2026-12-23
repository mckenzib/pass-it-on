import { describe, expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { targetFor } from '../src/sim/game';
import { Pilot } from './pilot';
import { SOLUTIONS } from './solutions';


describe('every level', () => {
  test('they are numbered in order, four to a world', () => {
    expect(LEVELS.map(l => l.id)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(LEVELS.map(l => l.world ?? 'water')).toEqual([...Array(4).fill('water'), ...Array(4).fill('ice'), ...Array(4).fill('sky'), ...Array(4).fill('lava')]);
  });

  test.each(LEVELS)('$name can be finished', l => {
    const p = new Pilot(l), tick = p.tick.bind(p), used = l.spots.map(() => 0);
    p.tick = input => { const { spot, gen } = p.s, out = tick(input); used[spot] += p.s.gen - gen; return out; };
    SOLUTIONS[l.id](p);
    expect(p.s.status).toBe('won');
    expect(used).toEqual(l.needs);
    expect(p.s.gen).toBe(targetFor(l));
  });

  // The first blizzard turned out to be a test of reactions. The sky and fire levels should be hard to work out, not hard to time.
  test.each(LEVELS.filter(l => l.world === 'lava' || l.world === 'sky'))('$name can be finished by someone who starts 0.4 s late every time', l => {
    const p = new Pilot(l);
    for (const cue of ['flameOut', 'ebb', 'draining', 'settled', 'struck', 'passed'] as const) { const wait = p[cue].bind(p); p[cue] = i => wait(i).wait(24); }
    SOLUTIONS[l.id](p);
    expect(p.s.status).toBe('won');
    expect(p.s.gen).toBe(targetFor(l));
  });

  test.each(LEVELS)('$name is well formed', l => {
    const onLand = (v: { x: number; y: number; z: number }) =>
      l.lands.some(b => v.x > b.x0 + 0.4 && v.x < b.x1 - 0.4 && v.z > b.z0 + 0.4 && v.z < b.z1 - 0.4 && Math.abs(b.y1 - v.y) < 1e-6);
    // Ben's play-test: each level is a journey, at least as long as the first test course.
    expect(l.spots[0].z - l.beacon.z).toBeGreaterThanOrEqual(85);
    expect(l.spots.length).toBeGreaterThanOrEqual(4);
    expect(l.spots.length).toBeLessThanOrEqual(l.id === 16 ? 8 : 7);       // the end of the game is a little longer
    for (const at of [...l.spots, ...l.buttons, l.beacon]) expect(onLand(at)).toBe(true);
    for (const g of l.gates) expect(l.buttons.map(b => b.id)).toContain(g.button);
    for (const b of l.buttons) expect(l.gates.some(g => g.button === b.id)).toBe(true);
    for (const t of l.tips) expect(t.spot).toBeLessThan(l.spots.length);
    expect(l.tips.length).toBe(l.spots.length);
    expect(l.needs.length).toBe(l.spots.length);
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
    s.family = 12;                                    // sloppy players may need more than one family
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
