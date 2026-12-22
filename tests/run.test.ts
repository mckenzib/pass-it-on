import { expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { loadProgress, saveResume } from '../src/progress';
import { playRun, Recorder, unpack } from '../src/run';
import { carryOn, familySize, placeOf, step, targetFor } from '../src/sim/game';
import type { Input } from '../src/sim/types';
import { lossThenSolved, solved } from './runs';

const still: Input = { x: 0, z: 0, jump: false, step: false };

test('key states pack small and come back the same', () => {
  const r = new Recorder(), all: Input[] = [];
  let many = 0;
  for (const x of [-1, 0, 1] as const) for (const z of [-1, 0, 1] as const) for (const jump of [false, true]) for (const step of [false, true]) {
    many = many % 13 + 1;
    for (let n = 0; n < many; n++) all.push({ x, z, jump, step });
  }
  all.forEach(i => r.add(i));
  expect(unpack(r.run![0])).toEqual(all);
  const quiet = new Recorder();
  for (let i = 0; i < 600; i++) quiet.add(still);
  expect(quiet.run).toEqual(['E600']);
});

test.each(['7', 'N0', '!', 'N12?', 'N99999999999', 'N600000N600000'])('damaged keys %s are refused', part => {
  expect(unpack(part)).toBeNull();
  expect(playRun(LEVELS[0], [part])).toBeNull();
});

test('an unknown start stays unknown', () => {
  const r = new Recorder(null);
  r.add(still); r.nextPart(); r.add(still);
  expect(r.run).toBeNull();
});

test('recording on does not change a copy taken earlier', () => {
  const r = new Recorder();
  r.add(still);
  const saved = r.run;
  r.add(still); r.nextPart();
  expect(saved).toEqual(['E']);
});

test.each(LEVELS.map(l => [l.name, l] as const))('%s plays back to the same finish', (_, l) => {
  const { run, s } = solved(l);
  expect(playRun(l, run)).toEqual(s);
});

test('a family that runs out before a checkpoint is played back too', () => {
  const l = LEVELS[0], { run, s } = lossThenSolved(l);
  expect(run).toHaveLength(2);
  expect(playRun(l, run)).toMatchObject({ status: 'won', gen: familySize(l, 0) + targetFor(l), tick: s.tick });
});

test.each([3, 5, 6, 8, 12])('level %i, left at each checkpoint and reloaded, plays back as one run', id => {
  const l = LEVELS.find(o => o.id === id)!, { run } = solved(l), inputs = unpack(run[0])!;
  for (let spot = 1; spot < l.spots.length; spot++) {
    let r = new Recorder(), s = carryOn({ level: l, spot: 0, gen: 0, tick: 0, kept: [] });
    for (const i of inputs) { r.add(i); step(s, i); if (s.spot === spot) break; }
    let text = '';
    const store = { getItem: () => text || null, setItem: (_: string, v: string) => { text = v; } } as unknown as Storage;
    saveResume(loadProgress(store), { level: id, ...placeOf(s), run: r.run! }, store);
    const place = loadProgress(store).resume!;
    s = carryOn({ ...place, level: l }); r = new Recorder(place.run); r.nextPart();
    // Then the next family is used up, one step at a time, and another sets out.
    for (let t = 1; s.status === 'play' && t < 9000; t++) { const i = { ...still, z: t % 60 < 40 ? -1 : 0, step: t % 60 === 50 } as Input; r.add(i); step(s, i); }
    expect(s.status).toBe('lost');
    s = carryOn(s); r.nextPart();
    for (let t = 0; t < 30; t++) { r.add(still); step(s, still); }
    expect(playRun(l, r.run!)).toEqual(s);
  }
});
