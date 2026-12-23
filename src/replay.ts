// Turns a finished run into a short film: which tick to show on each frame, and the trail everyone leaves.
import { playRun, unpack, type Run } from './run';
import { carryOn, createGame, placeOf, step } from './sim/game';
import type { Body, GameEvent, Input, Level, State, Vec3 } from './sim/types';

/** The path of one person. Times are counted in ticks played, over the whole run. */
export interface Trail { gen: number; points: Vec3[]; ticks: number[]; /** When their family ran out, if it did. */ faded: number | null }
export interface Film {
  level: Level; run: Run; trails: Trail[];
  /** How many ticks have been played by each frame. */
  upTo: number[];
  /** What the camera follows on each frame. */
  where: Vec3[];
  /** The frame the wide shot starts on. */
  action: number;
}

const FINISH = 90, WIDE = 240;     // the last leap at its real speed; then the wide shot
const SPEED_UP = 4, SHORTEST = 800, LONGEST = 2250;
const IDLE = 0.1;                  // waiting goes by ten times faster
const GAP = 0.4, MOST_POINTS = 3000;
const GLIDE = 20;                  // frames either side that the camera's path is smoothed over

const apart = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Null unless the run plays back to the very same finish, as it would not if the level has changed. */
export function filmOf(level: Level, run: Run | null, gen: number, tick: number): Film | null {
  if (!run) return null;
  const spots: Vec3[] = [], weights: number[] = [];
  let trails: Trail[] = [], hopeful: Trail[] = [];      // hopeful: since the last checkpoint
  let trail: Trail | null = null, before: Vec3 | null = null, part = 0;
  const end = playRun(level, run, (s, events, n) => {
    const now = spots.length + 1, p = s.player && { x: s.player.x, y: s.player.y, z: s.player.z };
    // They went back to the checkpoint, or ran out: nothing since then came to anything.
    if (n !== part) { for (const t of hopeful) t.faded ??= now; part = n; trail = null; before = null; hopeful = []; }
    const passed = events.some(e => e.type === 'checkpoint');
    if (p) {
      if (!trail || trail.gen !== s.gen) { trail = { gen: s.gen, points: [p], ticks: [now], faded: null }; trails.push(trail); hopeful.push(trail); }
      else if (apart(p, trail.points.at(-1)!) >= GAP) { trail.points.push(p); trail.ticks.push(now); }
    } else if (before && trail && apart(before, trail.points.at(-1)!) > 0) { trail.points.push(before); trail.ticks.push(now); }
    if (passed) {
      hopeful = [];
      // The rest of this person's way is a trail of its own, as it may yet come to nothing.
      if (p) { trail = { gen: s.gen, points: [p], ticks: [now], faded: null }; trails.push(trail); hopeful.push(trail); }
    }
    if (s.status === 'lost') { for (const t of hopeful) t.faded ??= now; }
    weights.push(p && before && apart(p, before) >= 0.02 ? 1 : IDLE);
    spots.push(p ?? before ?? spots.at(-1) ?? level.spots[s.spot]);
    before = p;
  });
  if (end?.status !== 'won' || end.gen !== gen || end.tick !== tick) return null;

  const all = spots.length, main = Math.max(0, all - FINISH), upTo: number[] = [];
  const weight = weights.slice(0, main).reduce((a, b) => a + b, 0);
  const frames = Math.min(main, Math.max(SHORTEST, Math.min(LONGEST, Math.round(weight / SPEED_UP))));
  for (let f = 1, n = 0, sum = 0; f <= frames; f++) {
    while (n < main && (f === frames || sum + weights[n] <= weight * f / frames)) sum += weights[n++];
    upTo.push(n);
  }
  for (let n = main + 1; n <= all; n++) upTo.push(n);
  const action = upTo.length;
  for (let i = 0; i < WIDE; i++) upTo.push(all);

  const at = upTo.map(n => spots[Math.max(0, n - 1)]);
  const where = at.map((_, f) => {
    const near = at.slice(Math.max(0, f - GLIDE), f + GLIDE + 1), mean = (k: keyof Vec3) => near.reduce((a, b) => a + b[k], 0) / near.length;
    return { x: mean('x'), y: mean('y'), z: mean('z') };
  });

  // Too many points to draw? Thin out the ways that came to nothing first.
  for (const some of [(t: Trail) => t.faded !== null, () => true]) {
    const count = (list: Trail[]) => list.reduce((n, t) => n + t.points.length, 0), over = count(trails) - MOST_POINTS;
    if (over <= 0) break;
    const mine = count(trails.filter(some)), nth = Math.ceil(mine / Math.max(1, mine - over));
    trails = trails.map(t => {
      const keep = (_: unknown, i: number) => i % nth === 0 || i === t.points.length - 1;
      return some(t) ? { ...t, points: t.points.filter(keep), ticks: t.ticks.filter(keep) } : t;
    });
  }
  return { level, run, trails, upTo, where, action };
}

/** Runs a film, a frame at a time. */
export class Projector {
  state: State;
  frame = -1;
  /** Bodies of families that ran out, and the frame they went on. */
  readonly gone: { body: Body; at: number }[] = [];
  private readonly parts: Input[][];
  private part = 0;
  private at = 0;                  // the next key state in this part
  private played = 0;
  constructor(readonly film: Film) {
    this.state = createGame(film.level);
    this.parts = film.run.map(part => unpack(part)!);
  }
  get done(): boolean { return this.frame >= this.film.upTo.length - 1; }

  next(): GameEvent[] {
    if (this.done) return [];
    const events: GameEvent[] = [], upTo = this.film.upTo[++this.frame];
    while (this.played < upTo) {
      if (this.at >= this.parts[this.part].length) { this.carryOn(); continue; }
      events.push(...step(this.state, this.parts[this.part][this.at++]));
      this.played++;
    }
    return events;
  }

  private carryOn(): void {
    const old = this.state;
    this.state = carryOn({ level: old.level, ...placeOf(old) });
    const kept = new Set(this.state.bodies.map(b => b.gen));
    for (const body of old.bodies) if (!kept.has(body.gen)) this.gone.push({ body, at: this.frame });
    this.part++;
    this.at = 0;
  }
}
