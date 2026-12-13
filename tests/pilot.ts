import { createGame, step } from '../src/sim/game';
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
  go(x: number, z: number, { jumpAt, stepAt, maxTicks = 600 }: Moves = {}): this {
    const { s } = this, gen = s.gen;
    let jumping = false;
    for (let t = 0; t < maxTicks; t++) {
      if (s.status !== 'play') return this;
      const p = s.player;
      if (s.gen !== gen) { if (p) return this; this.wait(1); continue; }
      if (!p) { this.wait(1); continue; }
      const dx = toward(x - p.x), dz = toward(z - p.z);
      if (!dx && !dz && p.grounded && !jumpAt?.(p) && Math.hypot(p.vx, p.vz) < 0.3) return this;
      // A new jump needs the key let go first, just as for a person.
      if (p.grounded) jumping = !this.inputs[this.inputs.length - 1]?.jump && (jumpAt?.(p) ?? false);
      this.tick({ x: dx, z: dz, jump: jumping, step: stepAt?.(p) ?? false });
    }
    const p = s.player;
    throw new Error(`Timed out heading for ${x}, ${z}; at ${p ? `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}` : 'nobody'}`);
  }

  /** Walks to (x, z) and stops there as a step. */
  stay(x: number, z: number): this {
    this.go(x, z);
    const gen = this.s.gen;
    this.tick({ x: 0, z: 0, jump: false, step: true });
    if (this.s.gen === gen) throw new Error(`Could not stop at ${x}, ${z}`);
    while (this.s.flight) this.wait(1);
    return this.wait(1);
  }
}
