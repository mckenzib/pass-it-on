import { createGame, step } from '../src/sim/game';
import type { Input, Level, State } from '../src/sim/types';

const IDLE: Input = { x: 0, z: 0, jump: false, step: false };
const copy = (s: State): State => ({ ...s, player: s.player && { ...s.player }, gateOpen: { ...s.gateOpen }, tilt: { ...s.tilt }, pressed: { ...s.pressed }, bodies: s.bodies.map(b => ({ ...b })) });

/**
 * Can a straight section be done with `count` left behind? Tries every mix of running and jumping along the middle, and leaving
 * someone in every place they could get to. Returns where they were left, or null. `goal` is the z that counts as through.
 */
export function withFewer(l: Level, spot: number, count: number, goal = (l.spots[spot + 1] ?? l.beacon).z): string | null {
  const start = l.spots[spot].z, near = (z: number) => z < start && z > goal - 6;
  const turns = [...(l.tides ?? []).filter(t => t.box.z1 > goal && t.box.z0 < start).map(t => t.period), ...(l.drafts ?? []).filter(d => near(d.box.z1)).map(d => d.period)];
  const first = createGame({ ...l, cannons: [], floes: [], ferries: [], scales: [], jets: [], drafts: (l.drafts ?? []).filter(d => near(d.box.z1)) });
  first.spot = spot; first.family = 99; Object.assign(first.player!, l.spots[spot]);
  const tried = new Set<string>();
  const explore = (from: State, left: number): string | null => {
    const seen = new Set<string>(), queue = [from], next: State[] = [];
    /** Someone stayed behind: once the next is ready, that is a new thing to try, unless it is much like one already tried. */
    const add = (s: State) => {
      if (!left) return;
      for (let t = 0; t < 300 && !s.player; t++) step(s, IDLE);
      const key = s.bodies.map(b => `${Math.round(b.z * 1.4)}`).sort().join();
      if (s.player && !tried.has(key)) { tried.add(key); next.push(s); }
    };
    for (const at of queue) {
      for (const z of [-1, 0, 1] as const) for (const jump of [false, true]) {
        const s = copy(at);
        for (let t = 0; t < 6 && s.player && s.status === 'play'; t++) step(s, { x: 0, z, jump, step: false });
        if (s.status === 'won' || s.spot !== spot || (s.player?.grounded && s.player.z < goal)) return s.bodies.map(b => `${b.kind} ${b.y.toFixed(1)},${b.z.toFixed(1)}`).join(' + ') || 'nobody';
        const p = s.player;
        if (!p) { add(s); continue; }
        if (p.z > start + 1) continue;
        const key = [p.z * 2, p.y * 2, p.vz / 3, p.vy / 4, ...s.bodies.map(b => b.y)].map(Math.round).join() + p.grounded + s.jumpHeld + turns.map(n => Math.floor((s.tick % n) / n * 24));
        if (seen.has(key)) continue;
        seen.add(key); queue.push(s);
        if (left) { const q = copy(s); step(q, { ...IDLE, step: true }); if (q.gen !== s.gen) add(q); }
      }
    }
    for (const s of next) { const way = explore(s, left - 1); if (way) return way; }
    return null;
  };
  return explore(first, count);
}
