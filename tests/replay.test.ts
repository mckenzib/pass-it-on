import { describe, expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { filmOf, Projector, type Film } from '../src/replay';
import { Recorder, unpack, type Run } from '../src/run';
import { carryOn, createGame, familySize, placeOf, step } from '../src/sim/game';
import type { Input, State } from '../src/sim/types';
import { Pilot } from './pilot';
import { lossThenSolved, solved } from './runs';
import { SOLUTIONS } from './solutions';

const first = LEVELS[0], filmed = ({ run, s }: { run: Run; s: State }): Film => filmOf(s.level, run, s.gen, s.tick)!;
const points = (f: Film) => f.trails.reduce((n, t) => n + t.points.length, 0);
function watch(film: Film) {
  const p = new Projector(film), events = [];
  let frames = 0;
  while (!p.done) { events.push(...p.next()); frames++; }
  return { p, events, frames };
}
/** The scripted run, but one whole family stops for nothing just after the first checkpoint. */
function lostLater(): { run: Run; s: State } {
  const inputs = unpack(solved(first).run[0])!, r = new Recorder();
  let s = createGame(first), n = 0;
  while (s.spot === 0) { r.add(inputs[n]); step(s, inputs[n++]); }
  const lost = s;
  // They hop aside and stop, until nobody is left.
  for (let t = 0; s.status === 'play'; t++) { const i = { x: t % 60 < 30 ? 1 : 0, z: 0, jump: false, step: t % 60 === 40 } as Input; r.add(i); step(s, i); }
  s = carryOn(lost); r.nextPart();
  // From the checkpoint, the rest of the script: a walk up, a step, and so on to the end.
  const rest = solved(first), tail = unpack(rest.run[0])!.slice(n);
  for (const i of tail) { if (s.status !== 'play') break; r.add(i); step(s, i); }
  return { run: r.run!, s };
}

describe('a film of a run', () => {
  test.each(LEVELS.map(l => [l.name, l] as const))('%s lasts 18 to 38 seconds and ends as the run did', (_, l) => {
    const one = solved(l), film = filmed(one), { p, events, frames } = watch(film);
    expect(film.upTo.length).toBeGreaterThanOrEqual(1080);
    expect(film.upTo.length).toBeLessThanOrEqual(2280);
    expect(frames).toBe(film.upTo.length);
    expect(film.where).toHaveLength(film.upTo.length);
    expect(film.upTo.every((n, i) => n >= (film.upTo[i - 1] ?? 0))).toBe(true);
    expect(film.upTo[film.action - 1] - film.upTo[film.action - 91]).toBe(90);
    expect(film.upTo.at(-1)).toBe(film.upTo[film.action - 1]);
    expect(film.trails.map(t => t.gen).filter((g, i, all) => g !== all[i - 1])).toEqual(Array.from({ length: one.s.gen + 1 }, (_, i) => i));
    expect(film.trails.every(t => t.faded === null)).toBe(true);
    expect(p.state).toEqual(one.s);
    expect(p.gone).toEqual([]);
    expect(events.filter(e => e.type === 'won')).toHaveLength(1);
  });

  test('nobody moves at more than about four times their real speed, unless the run is very long', () => {
    for (const l of LEVELS) {
      const { upTo, action } = filmed(solved(l)), frames = action - 90;
      // Waiting goes by faster still, so look at the slowest half of the film.
      const steps = upTo.slice(1, frames).map((n, i) => n - upTo[i]).sort((a, b) => a - b);
      expect(steps[Math.floor(steps.length / 2)]).toBeLessThanOrEqual(4);
    }
  });

  test('standing about goes by ten times faster', () => {
    const idle = new Recorder(), still: Input = { x: 0, z: 0, jump: false, step: false }, inputs = unpack(solved(first).run[0])!;
    for (let i = 0; i < 6000; i++) idle.add(still);
    inputs.forEach(i => idle.add(i));
    const s = createGame(first);
    unpack(idle.run![0])!.forEach(i => step(s, i));
    const film = filmed({ run: idle.run!, s }), waited = film.upTo.findIndex(n => n >= 6000);
    expect(s.status).toBe('won');
    // 6000 idle ticks weigh as much as 600 busy ones.
    const busy = film.upTo.findIndex(n => n >= 6600) - waited;
    expect(waited / busy).toBeLessThan(2.5);
  });

  test('a family that ran out leaves faint trails, and its bodies go', () => {
    const film = filmed(lossThenSolved(first)), size = familySize(first, 0);
    expect(film.trails.filter(t => t.faded !== null).map(t => t.gen)).toEqual(Array.from({ length: size }, (_, i) => i));
    const { p } = watch(film);
    expect(p.gone.map(g => g.body.gen)).toEqual(Array.from({ length: size }, (_, i) => i));
  });

  test('a family sent back to the checkpoint early fades too, and the film still ends the same', () => {
    const r = new Recorder(), on: Input = { x: 0, z: -1, jump: false, step: false };
    let s = createGame(first);
    while (s.gen < 1) { r.add(on); step(s, on); }
    for (let i = 0; i < 60; i++) { r.add(on); step(s, on); }
    expect(s.status).toBe('play');
    s = carryOn({ level: first, ...placeOf(s) }); r.nextPart();
    expect([s.gen, s.bodies.length, s.family]).toEqual([1, 0, 1 + first.needs[0] + 2]);
    const p = new Pilot(first); Object.assign(p.s, s); SOLUTIONS[first.id](p); p.inputs.forEach(i => r.add(i));
    const f = filmOf(first, r.run, p.s.gen, p.s.tick)!;
    expect(f.trails[0].faded).not.toBeNull(); expect(f.trails.at(-1)!.faded).toBeNull();
  });
  test('trails from before the last checkpoint stay bright', () => {
    const run = lostLater(), film = filmOf(first, run.run, run.s.gen, run.s.tick);
    if (run.s.status !== 'won') throw new Error(`the script did not finish: ${run.s.status} at ${JSON.stringify(run.s.player)}`);
    const faint = film!.trails.filter(t => t.faded !== null);
    expect(film!.trails.filter(t => t.gen === 0).every(t => t.faded === null)).toBe(true);
    // The one who reached the checkpoint did get there: only what came after is faint.
    expect(new Set(faint.map(t => t.gen)).size).toBe(familySize(first, 1));
    expect(film!.trails.some(t => t.gen === 1 && t.faded === null)).toBe(true);
  });

  test('sixty lost families still make a short film that is cheap to draw', () => {
    const film = filmed(lossThenSolved(first, 60));
    expect(film.upTo.length).toBeLessThanOrEqual(2280);
    expect(points(film)).toBeLessThanOrEqual(3000 + film.trails.length);
    // The way that worked is still drawn in full.
    const won = (f: Film) => f.trails.filter(t => t.faded === null).map(t => t.points.length);
    expect(won(film)).toEqual(won(filmed(solved(first))));
  });

  test('no film unless the run plays back to the very same finish', () => {
    const { run, s } = solved(first);
    expect(filmOf(first, null, s.gen, s.tick)).toBeNull();
    expect(filmOf(first, ['!'], s.gen, s.tick)).toBeNull();
    expect(filmOf(first, [run[0].slice(0, 60).replace(/\d+$/, '')], s.gen, s.tick)).toBeNull();
    expect(filmOf(first, run, s.gen + 1, s.tick)).toBeNull();
    expect(filmOf(first, run, s.gen, s.tick + 1)).toBeNull();
    expect(filmOf(LEVELS[1], run, s.gen, s.tick)).toBeNull();
  });
});
