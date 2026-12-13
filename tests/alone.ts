import { expect, test } from 'vitest';
import { createGame, step } from '../src/sim/game';
import type { Level, State } from '../src/sim/types';

/**
 * Tries every mix of running and jumping from each starting place, with a short hold on each choice.
 * Without leaving a body, nobody may get to the next checkpoint or the beacon.
 */
export function cannotBeDoneAlone(l: Level): void {
  test.each(l.spots.map((_, spot) => spot))(`${l.name}, from checkpoint %i: cannot be done alone`, spot => {
    // Cannons only get in the way, so leave them out. Thin ice is made solid, which is easier than the real thing. Where ferries are in their trip matters, so keep those.
    const first = createGame({ ...l, cannons: [], floes: [], lands: [...l.lands, ...(l.floes ?? []).map(f => ({ ...f, side: '', cap: '' }))] }), end = (l.spots[spot + 1] ?? l.beacon).z;
    const beat = Math.min(...(l.ferries ?? []).filter(f => f.box.z1 < l.spots[spot].z && f.box.z0 > end).map(f => f.period)) / 5;
    // The same goes for winds in this section.
    const ahead = (b: { z0: number; z1: number }) => b.z0 < l.spots[spot].z && b.z1 > end;
    const winds = (l.winds ?? []).filter(w => ahead(w.box));
    first.spot = spot;
    Object.assign(first.player!, l.spots[spot]);
    const seen = new Set<string>(), queue: State[] = [first];
    for (let i = 0; i < queue.length; i++) {
      for (const x of [-1, 0, 1] as const) for (const z of [-1, 0, 1] as const) for (const jump of [false, true]) {
        const from = queue[i], s: State = { ...from, player: { ...from.player! }, gateOpen: { ...from.gateOpen }, pressed: { ...from.pressed }, bodies: [] };
        for (let t = 0; t < 8 && s.player && s.status === 'play'; t++) step(s, { x, z, jump, step: false });
        if (s.status === 'won' || s.spot !== spot) throw new Error(`Got through alone, by ${JSON.stringify(from.player)}`);
        const p = s.player;
        if (!p) continue;                         // fell in: that is a body
        const speed = p.grounded && !s.onIce ? [] : [p.vx / 6, p.vy / 6, p.vz / 6];      // on the ground you are up to speed almost at once
        const key = [p.x, p.y, p.z * 1.5, ...speed].map(Math.round).join() + p.grounded + s.jumpHeld + Object.values(s.gateOpen).map(g => g > 0.75) + (beat < Infinity && Math.floor(s.tick / beat) % 5)
          + winds.map(w => Math.floor(((s.tick - (w.after ?? 0)) % (w.on + w.off)) / 10));
        if (!seen.has(key)) { seen.add(key); queue.push(s); }
      }
    }
    expect(seen.size).toBeGreaterThan(500);
  }, 240_000);
}
