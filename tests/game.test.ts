import { describe, expect, test } from 'vitest';
import { createGame, step, stepHeight } from '../src/sim/game';
import type { GameEvent, Input, State } from '../src/sim/types';
import { box, flatLevel } from './levels';

const idle: Input = { x: 0, z: 0, jump: false, step: false };
const press = (o: Partial<Input>): Input => ({ ...idle, ...o });

/** Puts the person somewhere else, standing still, clear of the spot. */
function moveTo(s: State, x: number, y: number, z: number): void {
  Object.assign(s.player!, { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, from: y });
}
function run(s: State, n: number, input: Input): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < n; i++) all.push(...step(s, input));
  return all;
}

describe('a new game', () => {
  test('the first person stands on the first spot, with two more in the family than are needed', () => {
    const s = createGame(flatLevel({ needs: [2] }));
    expect(s.family).toBe(4);
    expect(s.status).toBe('play');
    expect(s.player).toMatchObject({ x: 0, y: 0, z: 5, grounded: true });
  });
});

describe('moving', () => {
  test('jump peaks near 2.07', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    let peak = 0;
    for (let i = 0; i < 80; i++) { step(s, press({ jump: true })); peak = Math.max(peak, s.player!.y); }
    expect(peak).toBeGreaterThan(2.0);
    expect(peak).toBeLessThan(2.1);
  });

  test('a jump pressed just before landing is remembered', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0.3, 0);
    s.player!.grounded = false;
    s.player!.vy = -3;
    step(s, press({ jump: true }));
    let peak = 0;
    for (let i = 0; i < 80; i++) { step(s, press({ jump: true })); peak = Math.max(peak, s.player!.y); }
    expect(peak).toBeGreaterThan(1.5);
  });

  test('a held jump does not repeat; releasing and pressing again does', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    const jumps = run(s, 120, press({ jump: true })).filter(e => e.type === 'jump');
    expect(jumps).toHaveLength(1);
    expect(run(s, 1, idle).filter(e => e.type === 'jump')).toHaveLength(0);
    expect(run(s, 1, press({ jump: true })).filter(e => e.type === 'jump')).toHaveLength(1);
  });

  test('you can jump up through a body and land on it', () => {
    const s = createGame(flatLevel());
    for (const y of [0, 1.45, 3]) s.bodies.push({ x: 0, y, z: 0, gen: 0, kind: 'stay', age: 0, dropFrom: 0, on: null, glide: null, fall: null });
    moveTo(s, 0, 1, 0);
    let peak = 0;
    for (let i = 0; i < 100; i++) { step(s, press({ jump: i < 40 })); peak = Math.max(peak, s.player!.y); }
    expect(peak).toBeGreaterThanOrEqual(2.9);
    expect(s.player!.y).toBeCloseTo(2.45, 5);
    expect(s.player!.grounded).toBe(true);
  });

  test('walking into a body does not stop you', () => {
    const s = createGame(flatLevel());
    s.bodies.push({ x: 0, y: 0, z: 0, gen: 0, kind: 'stay', age: 0, dropFrom: 0, on: null, glide: null, fall: null });
    moveTo(s, 3, 0, 0);
    run(s, 60, press({ x: -1 }));
    expect(s.player!.x).toBeLessThan(-1);
  });
});

describe('leaving a body', () => {
  test('a step is never left more than 0.9 above take-off', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    for (let i = 0; i < 30; i++) step(s, press({ jump: true }));
    expect(s.player!.y).toBeGreaterThan(1.8);
    expect(stepHeight(s)).toBe(0.9);
    const events = step(s, press({ jump: true, step: true }));
    expect(s.bodies).toHaveLength(1);
    expect(s.bodies[0].y).toBe(0.9);
    expect(s.bodies[0].kind).toBe('stay');
    expect(events.map(e => e.type)).toContain('stay');
  });

  test('a step on flat ground sits on the ground', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    step(s, press({ step: true }));
    expect(s.bodies[0].y).toBe(0);
  });

  test('stepping above a button drops onto it and opens its gate', () => {
    const level = flatLevel({
      buttons: [{ id: 'b', x: 3, y: 0, z: 0 }],
      gates: [{ ...box(-1, 1, 0, 4, -3, -2.5), button: 'b' }],
    });
    const s = createGame(level);
    moveTo(s, 3, 0, 0);
    for (let i = 0; i < 20; i++) step(s, press({ jump: true }));
    expect(s.player!.y).toBeGreaterThan(1);
    const events = step(s, press({ step: true }));
    expect(s.bodies[0]).toMatchObject({ y: 0, on: 'b', kind: 'stay' });
    expect(s.bodies[0].dropFrom).toBeGreaterThan(1);
    expect(s.gateOpen.b).toBe(0);
    const later = [...events, ...run(s, 40, idle)];
    expect(s.gateOpen.b).toBeGreaterThan(0.75);
    expect(later.map(e => e.type)).toContain('button');
    expect(later.map(e => e.type)).toContain('gate');
  });

  test('a gate blocks while shut, and its button closes it again when released', () => {
    const level = flatLevel({
      buttons: [{ id: 'b', x: 3, y: 0, z: 0 }],
      gates: [{ ...box(-1, 1, 0, 4, -3, -2.5), button: 'b' }],
    });
    const s = createGame(level);
    moveTo(s, 0, 0, 0);
    run(s, 90, press({ z: -1 }));
    expect(s.player!.z).toBeGreaterThan(-2.5 + 0.4 - 0.01);
    moveTo(s, 3, 0, 0);
    run(s, 40, idle);
    expect(s.gateOpen.b).toBeGreaterThan(0.75);
    moveTo(s, 0, 0, 0);
    run(s, 40, idle);
    expect(s.gateOpen.b).toBe(0);
  });

  test('drowning leaves a floating body', () => {
    const s = createGame(flatLevel());
    moveTo(s, 4.5, 0, 0);
    const events = run(s, 120, press({ x: 1 }));
    expect(s.bodies).toHaveLength(1);
    expect(s.bodies[0].kind).toBe('float');
    expect(s.bodies[0].y).toBe(-1.3);
    expect(events.map(e => e.type)).toContain('lost');
    expect(s.gen).toBe(1);
  });

  test('spikes leave a body on the spikes', () => {
    const level = flatLevel({
      lands: [
        { ...box(-5, 5, -5, 3, 0, 10), side: '#000', cap: '#fff' },
        { ...box(-5, 5, -5, 2, -10, 0), side: '#000', cap: '#fff' },
      ],
      spikes: [box(-5, 5, 0, 3, -10, 0)],
      beacon: { x: 0, y: 3, z: 100 },
      spots: [{ x: 0, y: 3, z: 8 }],
    });
    const s = createGame(level);
    moveTo(s, 0, 3, 3);
    run(s, 60, press({ z: -1 }));
    expect(s.bodies).toHaveLength(1);
    expect(s.bodies[0].kind).toBe('spike');
    expect(s.bodies[0].y).toBeCloseTo(2.4, 5);
  });

  test('no step within 1.7 of the spot', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 5 - 1.6);
    const events = step(s, press({ step: true }));
    expect(events.map(e => e.type)).toEqual(['refused']);
    expect(s.gen).toBe(0);
    expect(s.bodies).toHaveLength(0);
    moveTo(s, 0, 0, 5 - 1.8);
    step(s, idle);
    step(s, press({ step: true }));
    expect(s.gen).toBe(1);
  });

  test('holding step leaves one body per press', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    run(s, 300, press({ step: true }));
    expect(s.gen).toBe(1);
    expect(s.bodies).toHaveLength(1);
    expect(s.player).not.toBeNull();
  });

  test('releasing and pressing again leaves another', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    run(s, 1, press({ step: true }));
    run(s, 60, idle);
    expect(s.player).not.toBeNull();
    moveTo(s, 2, 0, 0);
    run(s, 1, press({ step: true }));
    expect(s.gen).toBe(2);
  });

  test('letting go during the flight means the next press counts straight away', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    run(s, 20, press({ step: true }));
    run(s, 30, idle);
    expect(s.player).not.toBeNull();
    moveTo(s, 0, 0, 0);
    step(s, press({ step: true }));
    expect(s.gen).toBe(2);
  });

  test('the next person appears on the spot after a 42 tick flight', () => {
    const s = createGame(flatLevel());
    moveTo(s, 0, 0, 0);
    const events = step(s, press({ step: true }));
    expect(s.player).toBeNull();
    expect(s.flight).not.toBeNull();
    const after = run(s, 43, idle);
    expect(s.player).toMatchObject({ x: 0, y: 0, z: 5 });
    expect(s.flight).toBeNull();
    expect([...events, ...after].filter(e => e.type === 'born')).toHaveLength(1);
  });

  test('running out ends the level', () => {
    const s = createGame(flatLevel());
    const seen: GameEvent[] = [];
    for (let n = 0; n < 9 && s.status === 'play'; n++) {
      while (!s.player) seen.push(...step(s, idle));
      moveTo(s, 0, 0, 0);
      seen.push(...step(s, press({ step: true })));
      seen.push(...step(s, idle));
    }
    expect(s.gen).toBe(s.family);
    expect(s.status).toBe('lost');
    expect(s.player).toBeNull();
    expect(seen.map(e => e.type)).toContain('out');
  });
});

describe('progress', () => {
  test('reaching a later spot is a checkpoint', () => {
    const level = flatLevel({ spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -3 }] });
    const s = createGame(level);
    moveTo(s, 0, 0, 0);
    const events = run(s, 60, press({ z: -1 }));
    expect(s.spot).toBe(1);
    expect(events.map(e => e.type)).toContain('checkpoint');
  });

  test('a checkpoint brings a fresh family, sized for what comes next, without touching the score', () => {
    const s = createGame(flatLevel({ needs: [0, 3], spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -3 }] }));
    moveTo(s, 3, 0, 0);
    step(s, press({ step: true }));
    run(s, 50, idle);
    expect(s.family - s.gen).toBe(1);
    moveTo(s, 0, 0, 0);
    run(s, 60, press({ z: -1 }));
    expect(s.gen).toBe(1);
    expect(s.family - s.gen).toBe(5);
  });

  test('reaching the beacon wins', () => {
    const s = createGame(flatLevel());
    const events = run(s, 200, press({ z: -1 }));
    expect(s.status).toBe('won');
    expect(events.map(e => e.type)).toContain('won');
    expect(s.gen).toBe(0);
  });
});

describe('determinism', () => {
  test('same inputs give the same state', () => {
    const level = flatLevel({ spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -3 }] });
    const script = (i: number): Input => ({
      x: ([-1, 0, 1] as const)[Math.floor(i / 7) % 3],
      z: ([-1, 1, 0] as const)[Math.floor(i / 11) % 3],
      jump: i % 23 < 5,
      step: i % 97 === 0,
    });
    const a = createGame(level), b = createGame(level);
    for (let i = 0; i < 600; i++) { step(a, script(i)); step(b, script(i)); }
    expect(a).toEqual(b);
    expect(a.tick).toBeGreaterThan(0);
  });
});
