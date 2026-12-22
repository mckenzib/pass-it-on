import { createGame, step } from '../src/sim/game';
import { jetNow, tideLevel } from '../src/sim/fire';
import { airLevel, stormBox, stormSoon } from '../src/sim/sky';
import { windNow } from '../src/sim/ice';
import { ferryBox } from '../src/sim/movers';
import type { Input, Level, Player, State } from '../src/sim/types';

interface Moves { jumpAt?: (p: Player) => boolean; stepAt?: (p: Player) => boolean; maxTicks?: number }
const toward = (d: number): -1 | 0 | 1 => (Math.abs(d) < 0.12 ? 0 : d > 0 ? 1 : -1);

/** A scripted player. It only presses keys, so whatever it can do, a person can do. */
export class Pilot {
  readonly s: State;
  /** Every key state so far, so a run can be replayed in the real game. */
  readonly inputs: Input[] = [];
  constructor(level: Level) { this.s = createGame(level); }

  tick(input: Input): void { this.inputs.push(input); step(this.s, input); }
  wait(ticks: number): this { for (let i = 0; i < ticks; i++) this.tick({ x: 0, z: 0, jump: false, step: false }); return this; }

  /**
   * Heads for (x, z). Ends on arriving and standing still with no jump left to make, on winning, or once the next person
   * is ready after this one stays behind. Throws if it takes too long.
   */
  go(toX: number | (() => number), toZ: number | (() => number), { jumpAt, stepAt, maxTicks = 600 }: Moves = {}): this {
    const { s } = this, gen = s.gen;
    const at = (v: number | (() => number)) => (typeof v === 'number' ? v : v());
    let jumping = false;
    for (let t = 0; t < maxTicks; t++) {
      if (s.status !== 'play') return this;
      const p = s.player;
      if (s.gen !== gen) { if (p) return this; this.wait(1); continue; }
      if (!p) { this.wait(1); continue; }
      const dx = this.steer(at(toX) - p.x, p.vx), dz = this.steer(at(toZ) - p.z, p.vz);
      if (!dx && !dz && p.grounded && !jumpAt?.(p) && Math.hypot(p.vx, p.vz) < 0.3) return this;
      // A new jump needs the key let go first, just as for a person.
      if (p.grounded) jumping = !this.inputs[this.inputs.length - 1]?.jump && (jumpAt?.(p) ?? false);
      this.tick({ x: dx, z: dz, jump: jumping, step: stepAt?.(p) ?? false });
    }
    const p = s.player;
    throw new Error(`Timed out heading for ${at(toX)}, ${at(toZ)}; at ${p ? `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}` : 'nobody'}`);
  }

  /** Which key to hold to cover a distance. On ice, it brakes early, as a person learns to. */
  private steer(d: number, v: number): -1 | 0 | 1 {
    if (!this.s.onIce) return toward(d);
    const want = Math.max(-6.5, Math.min(6.5, d * 1.3));
    return Math.abs(want - v) < 0.25 ? 0 : want > v ? 1 : -1;
  }
  /** Waits for a wind to have just dropped. */
  lull(wind: number): this {
    const w = this.s.level.winds![wind];
    this.until(s => windNow(s, w) === 1);
    return this.until(s => windNow(s, w) === 0);
  }

  /** Waits for a flame that comes and goes to have just gone out. */
  flameOut(jet: number): this {
    const j = this.s.level.jets![jet];
    this.until(s => jetNow(s, j));
    return this.until(s => !jetNow(s, j));
  }
  /** Waits for the lava to have just drained. */
  ebb(tide: number): this {
    const t = this.s.level.tides![tide], low = (s: State) => tideLevel(s, t) < t.box.y0 + 0.05;
    this.until(s => !low(s));
    return this.until(low);
  }

  /** Waits for the lava to be at its highest and just starting to drain. */
  draining(tide: number): this {
    const t = this.s.level.tides![tide];
    this.until(s => tideLevel(s, t) > t.box.y1 - 0.01);
    return this.until(s => tideLevel(s, t) < t.box.y1 - 0.05);
  }

  /** Waits for the air to have just let its sleepers down. */
  settled(draft: number): this {
    const d = this.s.level.drafts![draft];
    this.until(s => airLevel(s, d) > d.box.y0 + 0.5);
    return this.until(s => airLevel(s, d) < d.box.y0 + 0.02);
  }
  /** Waits for a storm to have just struck. */
  struck(storm: number): this {
    const w = this.s.level.storms![storm];
    this.until(s => stormSoon(s, w) > 0);
    return this.until(s => stormSoon(s, w) === 0);
  }
  /** Waits for a storm that moves to have just gone by x 0. */
  passed(storm: number): this {
    const w = this.s.level.storms![storm], here = (s: State) => { const b = stormBox(s, w); return b.x0 < 6 && b.x1 > -6; };
    this.until(here);
    return this.until(s => !here(s));
  }
  /** Stops right here. */
  stop(): this { const { x, z } = this.s.player!; return this.stay(x, z); }

  /** Stands still until something is so. */
  until(ready: (s: State) => boolean): this {
    for (let t = 0; t < 1500; t++) { if (ready(this.s)) return this; this.wait(1); }
    throw new Error('Waited too long');
  }
  /** How far out a ferry is, from 0 to 1. */
  out(id: string): number {
    const f = this.s.level.ferries!.find(o => o.id === id)!, b = ferryBox(this.s, f), by = f.by;
    return Math.max(...(['x', 'y', 'z'] as const).map(k => (by[k] ? ((k === 'x' ? b.x0 - f.box.x0 : k === 'y' ? b.y0 - f.box.y0 : b.z0 - f.box.z0) / by[k]) : 0)));
  }
  /** Waits for a ferry to have just come in, and walks to its middle. */
  board(id: string): this {
    const f = this.s.level.ferries!.find(o => o.id === id)!, b = () => ferryBox(this.s, f);
    this.until(() => this.out(id) > 0.1).until(() => this.out(id) < 0.02);
    return this.go(() => (b().x0 + b().x1) / 2, () => (b().z0 + b().z1) / 2);
  }
  /** Waits for a cannonball to clear x, then runs past its lane at z. */
  dash(x: number, lane: number, past = 1.5): this {
    this.go(x, lane + 1.5);
    this.until(s => s.balls.some(b => Math.abs(b.z - lane) < 0.1 && (b.x - x) * Math.sign(b.vx) > 0.8 && (b.x - x) * Math.sign(b.vx) < 2));
    return this.go(x, lane - past);
  }

  /** Walks to (x, z) and stops there as a step. */
  stay(x: number | (() => number), z: number | (() => number)): this {
    this.go(x, z);
    const gen = this.s.gen;
    this.tick({ x: 0, z: 0, jump: false, step: true });
    if (this.s.gen === gen) throw new Error(`Could not stop`);
    while (this.s.flight) this.wait(1);
    return this.wait(1);
  }
}
