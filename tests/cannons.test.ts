import { expect, test } from 'vitest';
import { createGame, step } from '../src/sim/game';
import type { Cannon, GameEvent, Input, Level, State } from '../src/sim/types';
import { box, flatLevel } from './levels';

const still: Input = { x: 0, z: 0, jump: false, step: false };
const cannon = (o: Partial<Cannon> = {}): Cannon => ({ x: -9, y: 0.5, z: 0, dir: 1, every: 60, speed: 9, range: 18, ...o });
const range = (o: Partial<Level> = {}) => flatLevel({ cannons: [cannon()], ...o });
function run(s: State, n: number): GameEvent[] { const out: GameEvent[] = []; for (let i = 0; i < n; i++) out.push(...step(s, still)); return out; }

test('a ball flies flat at its speed and is gone at the end of its range', () => {
  const s = createGame(range());
  run(s, 60);
  expect(s.balls.length).toBe(1);
  const x = s.balls[0].x;
  run(s, 20);
  expect(s.balls[0].x - x).toBeCloseTo(3, 5);
  expect(s.balls[0].y).toBe(0.5);
  run(s, 300);
  expect(s.balls.every(b => b.x < 9.2)).toBe(true);
  expect(s.balls.length).toBeLessThanOrEqual(2);
});

test('walls and bodies stop a ball', () => {
  const s = createGame(range({ walls: [{ ...box(-3, -2, 0, 3, -1, 1), color: '#000' }] }));
  run(s, 200);
  expect(Math.max(...s.balls.map(b => b.x), -9)).toBeLessThan(-2.9);
  const t = createGame(range());
  Object.assign(t.player!, { x: 0, z: 0 });
  step(t, { ...still, step: true });
  for (let i = 0; i < 300; i++) { run(t, 1); for (const b of t.balls) expect(b.x).toBeLessThan(0); }
});

test('being hit leaves a body right there, and the next person is safe behind it', () => {
  const s = createGame(range());
  Object.assign(s.player!, { x: 0, z: 0 });
  const events = run(s, 170);
  expect(s.bodies.map(b => b.kind)).toEqual(['shot']);
  expect(s.bodies[0]).toMatchObject({ x: 0, y: 0, z: 0 });
  expect(events.some(e => e.type === 'lost')).toBe(true);
  Object.assign(s.player!, { x: 2, z: 0 });
  run(s, 300);
  expect(s.gen).toBe(1);
});

test('nobody can be shot where the next person appears', () => {
  const s = createGame(range({ cannons: [cannon({ z: 5 })] }));
  run(s, 600);
  expect(s.gen).toBe(0);
});

test('two cannons can take turns', () => {
  const s = createGame(range({ cannons: [cannon(), cannon({ z: 3, after: 30 })] }));
  run(s, 60);
  expect(s.balls.map(b => b.z)).toEqual([3, 0]);
});
