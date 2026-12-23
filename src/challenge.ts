// A run sent to a friend in a link, and the ghost family that runs it beside them. Knows nothing about drawing.
import { playRun, unpack, type Run } from './run';
import { carryOn, createGame, placeOf, step } from './sim/game';
import type { Body, Input, Level, State } from './sim/types';

/** Goes up by one whenever the rules of movement change, as older runs would no longer play back the same. */
const RULES = 1;
/** Some apps cut long links short. */
export const MOST_LETTERS = 6000;
const LONGEST = 60 * 60 * 60;      // an hour, so that no link can keep a browser busy
const MOST_FAMILIES = 1000;

export interface Score { gen: number; tick: number }
export interface Challenge extends Score { level: Level; run: Run }

/** A short mark that differs for different text. It spots accidents and changes; it is not a secret. */
function mark(text: string): string {
  let a = 2166136261, b = 5381;
  for (let i = 0; i < text.length; i++) { a = Math.imul(a ^ text.charCodeAt(i), 16777619); b = Math.imul(b, 33) ^ text.charCodeAt(i); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const LOOKS = new Set(['name', 'time', 'tips', 'trees', 'side', 'cap', 'color', 'world']);
/** A mark for everything about a level that affects play. */
export const shapeOf = (l: Level): string => mark(RULES + JSON.stringify(l, (key, value) => (LOOKS.has(key) ? undefined : value)));

async function through(bytes: Uint8Array, way: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(way as ReadableWritablePair)).arrayBuffer());
}
async function squeeze(text: string): Promise<string> {
  const bytes = await through(new TextEncoder().encode(text), new CompressionStream('deflate-raw'));
  return btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
async function unsqueeze(letters: string): Promise<string> {
  const bytes = Uint8Array.from(atob(letters.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return new TextDecoder().decode(await through(bytes, new DecompressionStream('deflate-raw')));
}

/** How a run ends, if it reaches the beacon on its very last tick. */
function scoreOf(level: Level, run: Run): Score | null {
  let ticks = 0;
  if (run.length > MOST_FAMILIES) return null;
  for (const part of run) {
    for (const [, count] of part.matchAll(/[A-Za-j](\d*)/g)) ticks += Number(count || 1);
    if (ticks > LONGEST) return null;
  }
  const end = playRun(level, run);
  return end?.status === 'won' && end.tick === ticks ? { gen: end.gen, tick: end.tick } : null;
}

/** What goes after `#c=`, or null if this run cannot be sent. */
export async function linkCode(level: Level, run: Run | null): Promise<string | null> {
  if (!run || !scoreOf(level, run)) return null;
  try {
    const front = `${level.id}.${await squeeze(run.join('.'))}.${shapeOf(level)}`, code = `${front}.${mark(front)}`;
    return code.length > MOST_LETTERS ? null : code;
  } catch { return null; }          // a browser too old to squeeze it
}

/** The challenge in an address, or what is wrong with it. Null if there is none. */
export async function openCode(hash: string, levels: Level[]): Promise<Challenge | 'damaged' | 'changed' | null> {
  if (!hash.startsWith('#c=')) return null;
  const code = hash.slice(3), cut = code.lastIndexOf('.'), front = code.slice(0, cut), [id, letters, shape] = front.split('.');
  if (cut < 0 || code.length > MOST_LETTERS || code.slice(cut + 1) !== mark(front)) return 'damaged';
  const level = levels.find(l => l.id === Number(id));
  if (!level || shapeOf(level) !== shape) return 'changed';
  try {
    const run = (await unsqueeze(letters)).split('.'), score = scoreOf(level, run);
    return score ? { level, run, ...score } : 'damaged';
  } catch { return 'damaged'; }
}

/** The friend's family, a tick at a time. It has a game of its own, so it can neither help nor get in the way. */
export class Ghost {
  state: State;
  /** Bodies of families that ran out, and the tick they went on. */
  readonly gone: { body: Body; at: number }[] = [];
  private readonly parts: Input[][];
  private part = 0;
  private at = 0;
  constructor(readonly of: Challenge) {
    this.state = createGame(of.level);
    this.parts = of.run.map(part => unpack(part)!);
  }
  /** Runs on to this tick, so that lifts and flames are where they were for them. */
  keepUp(tick: number): void {
    while (this.state.tick < tick && this.state.status !== 'won') {
      if (this.at < this.parts[this.part].length) { step(this.state, this.parts[this.part][this.at++]); continue; }
      if (this.part + 1 >= this.parts.length) return;
      const old = this.state;
      this.state = carryOn({ level: old.level, ...placeOf(old) });
      const kept = new Set(this.state.bodies.map(b => b.gen));
      for (const body of old.bodies) if (!kept.has(body.gen)) this.gone.push({ body, at: old.tick });
      this.part++;
      this.at = 0;
    }
  }
}

export type Verdict = 'won' | 'lost' | 'draw';
/** Fewest left behind wins. If that ties, the quicker time does. */
export function judge(mine: Score, theirs: Score): Verdict {
  const by = theirs.gen - mine.gen || theirs.tick - mine.tick;
  return by > 0 ? 'won' : by < 0 ? 'lost' : 'draw';
}

export const challengeText = (level: string, behind: number, link: string): string =>
  `I left ${behind || 'nobody'} behind on ${level}. Can you ${behind ? 'leave fewer' : 'match that'}?\n${link}`;
