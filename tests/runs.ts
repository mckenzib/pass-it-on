import { Recorder, type Run } from '../src/run';
import { carryOn, createGame, step } from '../src/sim/game';
import type { Input, Level, State } from '../src/sim/types';
import { Pilot } from './pilot';
import { SOLUTIONS } from './solutions';

/** The scripted run of a level, recorded. It can begin with `losses` whole families who walk straight on and fall. */
export function lossThenSolved(l: Level, losses = 1): { run: Run; s: State } {
  const r = new Recorder(), on: Input = { x: 0, z: -1, jump: false, step: false };
  let s = createGame(l);
  for (let n = 0; n < losses; n++) {
    while (s.status === 'play') { r.add(on); step(s, on); }
    if (s.status !== 'lost') throw new Error('They were meant to fall');
    s = carryOn(s); r.nextPart();
  }
  const p = new Pilot(l);
  Object.assign(p.s, s);
  SOLUTIONS[l.id](p);
  p.inputs.forEach(i => r.add(i));
  return { run: r.run!, s: p.s };
}
export const solved = (l: Level): { run: Run; s: State } => lossThenSolved(l, 0);
