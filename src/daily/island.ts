// Which island belongs to which day, and how it is put together. Everybody gets the same one, worked out from the date alone.
import { isle, rock, snow, DEEP, MINT, SAND } from '../levels/colors';
import type { Box, Level, World } from '../sim/types';
import { BOX, PLAZA, type Part, type Section } from './sections';

export interface Pick { section: Section; need: number }
/** Told apart from the sixteen levels by its number. */
export const DAILY = 100;
/** How many must stay behind, Monday first. */
export const TARGETS = [4, 5, 6, 6, 7, 8, 9];
const WORLDS: World[] = ['water', 'ice', 'sky', 'lava'];

/** Island 1 was on Monday, December 21, 2026. The day changes at midnight on the player's own clock, and a clock set to before then gets the first one. */
export const dayNumber = (now: Date): number => Math.max(1, Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 21)) / 864e5) + 1);

/** A fixed, well-mixed number from 0 up to `below` for each day and purpose. */
function mixed(day: number, purpose: number, below: number): number {
  let a = Math.imul(day + 1, 2654435761) ^ Math.imul(purpose + 1, 1597334677);
  a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61);
  return ((a ^ a >>> 14) >>> 0) % below;
}
/** Every world once in each four days, shuffled, and never the same two days running. */
function worldFor(day: number): World {
  const four = (block: number): World[] => {
    const order = [...WORLDS];
    for (let i = 3; i > 0; i--) { const j = mixed(block, 10 + i, i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    return order;
  };
  const block = Math.floor((day - 1) / 4), order = four(block), before = block > 0 ? four(block - 1)[3] : null;
  // The last of a block never moves here, so the one after can count on it.
  if (order[0] === before) [order[0], order[1]] = [order[1], order[0]];
  return order[(day - 1) % 4];
}

interface Chosen { parts: Pick[]; mirrored: boolean }
const picked: Chosen[] = [];             // each day's pick depends on the ones before it, so they are worked out in order
/** The three sections for a day, and whether left and right are swapped. As few as can be were there the last time this world came up. */
export function pickFor(day: number): Chosen {
  while (picked.length < day) picked.push(choose(picked.length + 1));
  return picked[day - 1];
}
function choose(day: number): Chosen {
  const world = worldFor(day), target = TARGETS[(day - 1) % 7], box = BOX.filter(s => s.world === world && (s.from ?? 1) <= day), all: Pick[][] = [];
  let before = day - 1;
  while (before > 0 && worldFor(before) !== world) before--;
  const last = before > 0 ? picked[before - 1].parts.map(p => p.section) : [];
  for (const a of box) for (const b of box) for (const c of box) {
    if (a === b || b === c || a === c) continue;
    for (const x of a.needs) for (const y of b.needs) for (const z of c.needs) {
      if (x + y + z === target && x <= z) all.push([{ section: a, need: x }, { section: b, need: y }, { section: c, need: z }]);
    }
  }
  const again = (way: Pick[]) => way.filter(p => last.includes(p.section)).length, least = Math.min(...all.map(again)), ways = all.filter(w => again(w) === least);
  return { parts: ways[mixed(day, 1, ways.length)], mirrored: mixed(day, 2, 2) === 1 };
}

const swap = <T extends { x0: number; x1: number }>(b: T): T => ({ ...b, x0: -b.x1, x1: -b.x0 });
const flip = <T extends { x: number }>(v: T): T => ({ ...v, x: -v.x });
function mirror(l: Level): Level {
  const inBox = <T extends { box: Box }>(o: T): T => ({ ...o, box: swap(o.box) });
  return { ...l, lands: l.lands.map(swap), walls: l.walls.map(swap), spikes: l.spikes.map(swap), gates: l.gates.map(swap), floes: l.floes!.map(swap),
    buttons: l.buttons.map(flip), trees: l.trees.map(([x, y, z, size]) => [-x, y, z, size]),
    cannons: l.cannons!.map(c => ({ ...flip(c), dir: -c.dir as 1 | -1 })), jets: l.jets!.map(j => ({ ...flip(j), way: j.way === 'up' ? j.way : -j.way as 1 | -1 })),
    tides: l.tides!.map(inBox), drafts: l.drafts!.map(inBox), storms: l.storms!.map(w => ({ ...inBox(w), ...(w.by && { by: flip(w.by) }) })), scales: l.scales!.map(s => ({ ...s, a: swap(s.a), b: swap(s.b) })),
    ferries: l.ferries!.map(f => ({ ...inBox(f), by: flip(f.by) })), winds: l.winds!.map(w => ({ ...inBox(w), push: -w.push })),
    // Some of the words say which side is which.
    tips: l.tips.map(t => ({ ...t, after: t.after.replace(/left|right/g, w => (w === 'left' ? 'right' : 'left')) })) };
}

const GROUND = { water: (z1: number, z0: number) => ({ x0: -5.5, x1: 5.5, y0: DEEP, y1: 0, z0, z1, side: SAND, cap: MINT }), ice: (z1: number, z0: number) => snow(0, z1, z0), sky: (z1: number, z0: number) => isle(0, z1, z0), lava: (z1: number, z0: number) => rock(0, z1, z0) };
const RUN_OUT = 10;
/** Lays the sections out one behind another, with a checkpoint at the start of each and the beacon after the last. */
export function assemble(picks: Pick[], mirrored: boolean, name = 'Daily island', time: Level['time'] = 'morning'): Level {
  const world = picks[0].section.world, parts: Part[] = [], starts: number[] = [], ground: Level['lands'] = [];
  let z = PLAZA;
  picks.forEach(({ section, need }, i) => {
    // The camera follows from behind, so a tall end needs flat ground after it, or the next checkpoint is seen from inside the block.
    if (parts.at(-1)?.lands.some(b => b.z0 < z + 0.01 && b.y1 > 0)) { ground.push(GROUND[world](z, z - RUN_OUT)); z -= RUN_OUT; }
    starts.push(z);
    const part = section.build(z, need, `daily-${i}`);
    parts.push(part);
    z = part.end;
  });
  const all = <K extends 'walls' | 'spikes' | 'buttons' | 'gates' | 'cannons' | 'jets' | 'tides' | 'drafts' | 'storms' | 'scales' | 'floes' | 'ferries' | 'winds'>(k: K): NonNullable<Part[K]> => parts.flatMap(p => (p[k] ?? []) as never[]) as unknown as NonNullable<Part[K]>;
  const level: Level = {
    id: DAILY, name, world, time, needs: picks.map(p => p.need), lands: [...parts.flatMap(p => p.lands), ...ground, GROUND[world](z, z - 16)],
    walls: all('walls'), spikes: all('spikes'), buttons: all('buttons'), gates: all('gates'), cannons: all('cannons'), jets: all('jets'), tides: all('tides'), drafts: all('drafts'), storms: all('storms'), scales: all('scales'), floes: all('floes'), ferries: all('ferries'), winds: all('winds'),
    spots: starts.map(at => ({ x: 0, y: 0, z: at - 3 })), beacon: { x: 0, y: 0, z: z - 9 },
    tips: parts.map((p, spot) => ({ spot, before: p.before, after: p.after })), trees: [...parts.flatMap(p => p.trees), [-4.4, 0, z - 13, 1], [4.4, 0, z - 14, 0.9]],
  };
  return mirrored ? mirror(level) : level;
}
const TIMES: Record<World, Level['time'][]> = { water: ['morning', 'afternoon', 'sunset'], ice: ['morning', 'afternoon'], sky: ['morning', 'afternoon'], lava: ['afternoon', 'sunset'] };
export function islandFor(day: number): Level {
  const { parts, mirrored } = pickFor(day), times = TIMES[parts[0].section.world];
  return assemble(parts, mirrored, `Island ${day}`, times[mixed(day, 3, times.length)]);
}
