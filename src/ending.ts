// The ending, as a timetable: who is where at each tick. Drawing it is up to render/ending.ts.
import type { Vec3 } from './sim/types';

/** Where each level's island stands on the map. */
export const islandAt = (i: number): Vec3 => ({ x: i % 2 ? 4.2 : -4.2, y: 1, z: -i * 8 });
export const PARTY_AT: Vec3 = { x: 0, y: 1, z: 14 };

const ISLES = 16, PER_ISLE = 3;
/** Sleepers are numbered island by island. The one who carried the flame comes after them. */
export const FAMILY_COUNT = ISLES * PER_ISLE, HERO = FAMILY_COUNT;

/** The lava cools over this long, before anything else happens. */
export const COOL = 170;
const BEAT = 60;                    // between one beacon and the next, and for each leap
const LEAP = 46;                    // how much of that is spent in the air
export const litAt = (i: number): number => COOL + (ISLES - 1 - i) * BEAT;
const WAKE = 14;
export const FINALE = litAt(0) + 300;
/** When the second line appears, and when it is all over. */
const SECOND = 170;
export const total = FINALE + 480;

const spiral = (n: number, r: number) => ({ x: Math.cos(n * 2.4) * r, z: Math.sin(n * 2.4) * r });
/** Places to stand at the party: four rings round the fire, with the flame carrier in front of it. */
const RINGS = [[8, 2.9], [12, 4.1], [14, 5.3], [14, 6.5]];
function seat(id: number): { x: number; z: number } {
  if (id === HERO) return { x: 0, z: 1.5 };
  let n = (id * 7) % FAMILY_COUNT;
  for (const [size, r] of RINGS) {
    if (n < size) { const a = ((n + 0.5) / size) * 2 * Math.PI; return { x: Math.cos(a) * r, z: Math.sin(a) * r }; }
    n -= size;
  }
  return { x: 0, z: 0 };
}
/** A spot on island `i`: their bed on their own, and wherever there is room on the ones they cross. */
const BEDS = [[-1.25, 0.75], [0.1, 1.25], [1.4, 0.7]];
function standing(id: number, i: number): Vec3 {
  if (i < 0) { const s = seat(id); return { x: PARTY_AT.x + s.x, y: PARTY_AT.y, z: PARTY_AT.z + s.z }; }
  const home = islandAt(i);
  if (id === HERO) return { ...home, z: home.z + 0.3 };
  if (i === Math.floor(id / PER_ISLE)) { const [x, z] = BEDS[id % PER_ISLE]; return { x: home.x + x, y: home.y, z: home.z + z }; }
  const s = spiral(id, 0.9 + (id % 4) * 0.35);
  return { x: home.x + s.x, y: home.y, z: home.z + Math.abs(s.z) };
}

export interface Place extends Vec3 { asleep: boolean; flying: boolean; /** Ticks since waking, or since landing at the party. */ since: number; there: boolean }
export function whereIs(id: number, t: number): Place {
  const home = id === HERO ? ISLES - 1 : Math.floor(id / PER_ISLE), woke = litAt(home) + WAKE;
  // Setting off a little apart keeps it a stream rather than a crush.
  const leave = woke + 26 + (id === HERO ? 0 : (id * 53) % 150), leg = Math.floor((t - leave) / BEAT);
  if (t < leave) return { ...standing(id, home), asleep: id !== HERO && t < woke, flying: false, since: Math.max(0, t - woke), there: false };
  if (leg > home) return { ...standing(id, -1), asleep: false, flying: false, since: t - leave - (home + 1) * BEAT, there: true };
  const a = standing(id, home - leg), b = standing(id, home - leg - 1), u = Math.min(1, (t - leave - leg * BEAT) / LEAP);
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * 3, z: a.z + (b.z - a.z) * u, asleep: false, flying: u < 1, since: 0, there: false };
}

export const endingTotal = (best: Record<number, number>): number => Object.values(best).reduce((a, b) => a + b, 0);
/** The closing words on show. */
export const showing = (t: number, behind: number): string[] =>
  (t < FINALE ? [] : [`${behind} stayed behind.`, ...(t < FINALE + SECOND ? [] : ['Nobody was left behind.'])]);
