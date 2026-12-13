import { describe, expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { carryOn, createGame, placeOf, step } from '../src/sim/game';
import type { Input, State } from '../src/sim/types';
import { box, flatLevel } from './levels';
import { Pilot } from './pilot';
import { SOLUTIONS } from './solutions';

const still: Input = { x: 0, z: 0, jump: false, step: false };
const level = flatLevel({ needs: [1, 2], spots: [{ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: 0 }], buttons: [{ id: 'a', x: 3, y: 0, z: 8 }], gates: [{ ...box(-5, 5, 0, 3, -5, -4), button: 'a' }] });
function wait(s: State, n: number): void { for (let i = 0; i < n; i++) step(s, still); }
function loseOne(s: State, x = -4, z = -3): void { Object.assign(s.player!, { x, z }); step(s, { ...still, step: true }); step(s, still); wait(s, 50); }

describe('when the whole family is gone', () => {
  test('a new family carries on from the last checkpoint, with the steps left before it still there', () => {
    const s = createGame(level);
    loseOne(s, 3, 8);                                   // on the button, before the checkpoint
    Object.assign(s.player!, { z: 1 }); wait(s, 2);
    expect(s.spot).toBe(1);
    while (s.status === 'play') loseOne(s);
    const next = carryOn(s);
    expect(next).toMatchObject({ spot: 1, gen: 5, family: 9, status: 'play' });
    expect(next.player).toMatchObject({ x: 0, y: 0, z: 0 });
    expect(next.bodies.map(b => [b.x, b.z])).toEqual([[3, 8]]);
    expect(next.tick).toBe(s.tick);                     // the clock keeps counting
    wait(next, 60);
    expect(next.gateOpen.a).toBe(1);
  });

  test('it works again and again', () => {
    let s = createGame(level);
    Object.assign(s.player!, { z: 1 }); wait(s, 2);
    for (let n = 1; n < 4; n++) {
      while (s.status === 'play') loseOne(s);
      s = carryOn(s);
      expect(s).toMatchObject({ spot: 1, gen: n * 4, family: n * 4 + 4 });
      expect(s.bodies).toEqual([]);
    }
  });

  test('a place saved and loaded again is the same as carrying on', () => {
    const s = createGame(level);
    loseOne(s, 3, 8);
    Object.assign(s.player!, { z: 1 }); wait(s, 2);
    loseOne(s);
    const place = JSON.parse(JSON.stringify(placeOf(s)));
    expect(carryOn({ level, ...place })).toEqual(carryOn(s));
  });

  test('before any checkpoint it is a clean start, but the score and clock carry on', () => {
    const s = createGame(level);
    while (s.status === 'play') loseOne(s, -4, 2.5);
    expect(carryOn(s)).toEqual({ ...createGame(level), gen: 3, family: 6, tick: s.tick });
  });
});

// Nothing left behind in an earlier part may be needed later, or carrying on could get stuck.
test.each(LEVELS.map(l => [l.name, l] as const))('%s can be finished after carrying on from each checkpoint', (_, l) => {
  const p = new Pilot(l), tick = p.tick.bind(p), inputs: Input[] = [], at: { i: number; state: State }[] = [];
  let spot = 0;
  p.tick = input => {
    inputs.push({ ...input });
    const out = tick(input);
    if (p.s.spot !== spot) { spot = p.s.spot; at.push({ i: inputs.length, state: structuredClone(p.s) }); }
    return out;
  };
  SOLUTIONS[l.id](p);
  expect(at).toHaveLength(l.spots.length - 1);
  for (const { i, state } of at) {
    const on = carryOn(state);
    expect(on.bodies).toHaveLength(state.bodies.length);
    Object.assign(on, { player: structuredClone(state.player), gateOpen: { ...state.gateOpen }, pressed: { ...state.pressed }, floes: [...state.floes], balls: structuredClone(state.balls), coyote: state.coyote, jumpBuf: state.jumpBuf, jumpHeld: state.jumpHeld, stepHeld: state.stepHeld });
    for (const input of inputs.slice(i)) step(on, input);
    expect(on.status).toBe('won');
  }
});
