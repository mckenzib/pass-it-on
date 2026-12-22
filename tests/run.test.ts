import { expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { playRun, Recorder, unpack } from '../src/run';
import { familySize, targetFor } from '../src/sim/game';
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
