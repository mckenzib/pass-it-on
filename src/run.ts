// A run is every key state of a play-through, so the game's own rules can play it again.
import { carryOn, createGame, placeOf, step } from './sim/game';
import type { GameEvent, Input, Level, State } from './sim/types';

/** One string of key states for each part. A new part starts wherever the game carries on from a checkpoint. */
export type Run = string[];

const KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghij';
const MOST = 1_000_000;            // ticks in one part: over four hours
const keyOf = (i: Input): string => KEYS[i.x + 1 + 3 * (i.z + 1) + 9 * Number(i.jump) + 18 * Number(i.step)];
const inputOf = (key: string): Input => {
  const n = KEYS.indexOf(key);
  return { x: n % 3 - 1 as Input['x'], z: Math.floor(n / 3) % 3 - 1 as Input['z'], jump: Math.floor(n / 9) % 2 === 1, step: n >= 18 };
};
const packed = (key: string, count: number): string => (count === 0 ? '' : count === 1 ? key : key + count);

/** Give it the run so far to add to it, or null if how the run started is not known. */
export class Recorder {
  private done: string[] | null;
  private part = '';               // the current part, up to the key state being held now
  private key = '';
  private count = 0;
  constructor(run: Run | null = ['']) { this.done = run && run.slice(0, -1); this.part = run?.at(-1) ?? ''; }

  add(input: Input): void {
    const key = keyOf(input);
    if (key !== this.key) { this.part += packed(this.key, this.count); this.key = key; this.count = 0; }
    this.count++;
  }
  nextPart(): void {
    this.done?.push(this.part + packed(this.key, this.count));
    this.part = this.key = '';
    this.count = 0;
  }
  get run(): Run | null { return this.done && [...this.done, this.part + packed(this.key, this.count)]; }
}

/** The key states of one part, or null if it is damaged. */
export function unpack(part: string): Input[] | null {
  if (!/^([A-Za-j]([1-9]\d{0,6})?)*$/.test(part)) return null;
  const out: Input[] = [];
  for (const [, key, count] of part.matchAll(/([A-Za-j])(\d*)/g)) {
    const n = Number(count || 1), input = inputOf(key);
    if (out.length + n > MOST) return null;
    for (let i = 0; i < n; i++) out.push(input);
  }
  return out;
}

/** Plays a run by the rules of the game. `seen` is shown the game after each tick. Null if the run is damaged. */
export function playRun(level: Level, run: Run, seen?: (s: State, events: GameEvent[], part: number) => void): State | null {
  const parts = run.map(unpack);
  let s = createGame(level);
  for (const [n, inputs] of parts.entries()) {
    if (!inputs) return null;
    if (n) s = carryOn({ level, ...placeOf(s) });
    for (const input of inputs) { const events = step(s, input); seen?.(s, events, n); }
  }
  return s;
}
