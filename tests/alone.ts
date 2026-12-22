import { expect, test } from 'vitest';
import { createGame, step } from '../src/sim/game';
import type { Level, State } from '../src/sim/types';

/**
 * Tries every mix of running and jumping from each starting place, with a short hold on each choice.
 * Without leaving a body, nobody may get to the next checkpoint or the beacon.
 * Wind only ever pushes sideways, so it can make a gap or a cliff harder but never easier. If nobody can get through
 * with the wind off, that settles it. Only a blizzard that is itself the obstacle needs the long search. The same goes
 * for lightning. The slowest levels are shared out between files, a few checkpoints each, so they run side by side.
 */
export function cannotBeDoneAlone(l: Level, spots = l.spots.map((_, spot) => spot)): void {
  test.each(spots)(`${l.name}, from checkpoint %i: cannot be done alone`, async spot => {
    const windy = !!l.winds?.length || !!l.storms?.length;
    const cheat = await search({ ...l, winds: [], storms: [] }, spot);
    if (cheat && !windy) throw new Error(`Got through alone, by ${cheat}`);
    const still = cheat && await search(l, spot);
    if (still) throw new Error(`Got through alone, by ${still}`);
  }, 600_000);
}

/** The way through, as tick:x,y,z, or null if there is none. */
export async function search(l: Level, spot: number): Promise<string | null> {
  // Cannons only get in the way, so leave them out. Thin ice is made solid, which is easier than the real thing. Where ferries are in their trip matters, so keep those. Scales outside this section stay level.
  const lands = [...l.lands, ...(l.floes ?? []).map(f => ({ ...f, side: '', cap: '' }))], end = (l.spots[spot + 1] ?? l.beacon).z, start = l.spots[spot].z;
  const ahead = (b: { z0: number; z1: number }) => b.z0 < start && b.z1 > end;
  const first = createGame({ ...l, cannons: [], floes: [], lands, scales: (l.scales ?? []).filter(w => w.a.z0 < start && w.a.z1 > end), winds: (l.winds ?? []).filter(w => ahead(w.box)) }), winds = first.level.winds!;
  const beat = Math.min(...(l.ferries ?? []).filter(f => f.box.z1 < start && f.box.z0 > end).map(f => f.period)) / 5;
  // Flames that come and go, and lava that rises: where each is in its turn matters too. The same goes for lightning. Updrafts only lift sleepers, and here there are none.
  const turns = [...new Set([...(l.jets ?? []).filter(j => j.off && j.z < start && j.z > end).map(j => j.on + j.off), ...(l.tides ?? []).filter(t => ahead(t.box)).map(t => t.period),
    ...(l.storms ?? []).filter(w => w.box.z0 < start && w.box.z1 > end).flatMap(w => [w.every, w.period ?? w.every])])];
  first.spot = spot;
  Object.assign(first.player!, l.spots[spot]);
  const cameFrom = [-1], places: string[] = [''];
  const seen = new Set<string>(), queue: State[] = [first], ways = winds.length ? [-1, 0] as const : [-1, 0, 1] as const;     // turning back does not beat a wind
  for (let i = 0; i < queue.length; i++) {
    if (i % 5000 === 4999) await new Promise(r => setTimeout(r, 0));     // lets the test runner breathe
    const from = queue[i];
    for (const x of [-1, 0, 1] as const) for (const z of ways) for (const jump of [false, true]) {
      const s: State = { ...from, player: { ...from.player! }, gateOpen: { ...from.gateOpen }, tilt: { ...from.tilt }, pressed: { ...from.pressed }, bodies: [] };
      for (let t = 0; t < 8 && s.player && s.status === 'play'; t++) step(s, { x, z, jump, step: false });
      if (s.status === 'won' || s.spot !== spot) {
        const way = [];
        for (let k = i; k > 0; k = cameFrom[k]) way.unshift(places[k]);
        return way.join(' ');
      }
      const p = s.player;
      if (!p) continue;                         // fell in: that is a body
      const speed = p.grounded && !s.onIce ? [] : [p.vx / 6, p.vy / 6, p.vz / 6];      // on the ground you are up to speed almost at once
      const key = [p.x, p.y, p.z * 1.5, ...speed].map(Math.round).join() + p.grounded + s.jumpHeld + Object.values(s.gateOpen).map(g => g > 0.75) + (beat < Infinity && Math.floor(s.tick / beat) % 5)
        + turns.map(n => Math.floor((s.tick % n) / n * 8)) + Object.values(s.tilt).map(t => Math.round(t)) + winds.map(w => Math.floor(((s.tick - (w.after ?? 0)) % (w.on + w.off)) / 8));
      if (!seen.has(key)) { seen.add(key); queue.push(s); cameFrom.push(i); places.push(`${s.tick}:${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`); }
    }
    queue[i] = undefined as unknown as State;   // done with it
  }
  expect(seen.size).toBeGreaterThan(300);
  return null;
}
