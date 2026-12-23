// The box of hand-made sections that daily islands are put together from. Each starts and ends on ground at height 0, so any can follow any other.
import { DEEP, draft, FROZEN, flameGate, fireWall, flood, floe, ice, isle, LILAC, lowRock, MINT, PINK, rock, ROCK, SAND, scales, SKY, snow, storm } from '../levels/colors';
import type { Level, World } from '../sim/types';

/** One section laid out in the world. It covers the ground from its start back to `end`. */
export interface Part extends Partial<Pick<Level, 'walls' | 'spikes' | 'buttons' | 'gates' | 'cannons' | 'jets' | 'tides' | 'drafts' | 'storms' | 'scales' | 'floes'>> {
  lands: Level['lands']; trees: Level['trees']; end: number; before: string; after: string;
}
export interface Section {
  key: string; world: World;
  /** The versions it comes in, by how many must stay behind. */
  needs: number[];
  /** The first day it may turn up. Anything added later needs one, so that no island changes under somebody playing it. */
  from?: number;
  /** Lays it out from z backwards. `id` keeps its buttons and scales apart from those of the other sections. */
  build(z: number, need: number, id: string): Part;
}
/** Every section opens with this much flat ground. */
export const PLAZA = 8;

const sand = (y: number, z1: number, z0: number, half = 5.5) => ({ x0: -half, x1: half, y0: DEEP, y1: y, z0, z1, side: y ? LILAC : SAND, cap: y ? PINK : MINT });
/** A wall right across, with a doorway 2.6 wide at x `gap`, and the gate that fills it. */
const doorway = (button: string, z: number, tall: number, gap: number, color: string) => ({
  walls: [{ x0: -9, x1: gap - 1.3, y0: DEEP, y1: tall, z0: z, z1: z + 1, color }, { x0: gap + 1.3, x1: 9, y0: DEEP, y1: tall, z0: z, z1: z + 1, color }],
  gates: [{ button, x0: gap - 1.3, x1: gap + 1.3, y0: 0, y1: tall, z0: z + 0.2, z1: z + 0.8 }],
});
/** Gaps that take one, two and three sleepers to cross. */
const GAP = [0, 8.5, 15, 20];
/** Cliffs that take one, two and three steps to climb. */
const CLIFF = [0, 2.9, 5.2, 7.1];
/** Steps up from height 0, each low enough to jump. */
export const STAIR = 1.6, TREAD = 3;

// ---- Water ----
const posts: Section = {
  key: 'posts', world: 'water', needs: [1, 2, 3],
  build(z, need) {
    const e = z - PLAZA, one = GAP[1], post = 4, last = need === 3 ? GAP[2] : one, second = e - one - post - last;
    return need === 1
      ? { lands: [sand(0, z, e, 2.5), sand(0, e - one, e - one - 6)], trees: [[4.4, 0, e - one - 4, 0.9]], end: e - one - 6, before: 'Too far to jump. Someone has to go first.', after: 'Now there is a step in the water.' }
      : { lands: [sand(0, z, e), sand(0, e - one, e - one - post, 1.8), sand(0, second, second - 6)], trees: [[-4.6, 0, z - 6, 1], [4.4, 0, second - 4, 0.9]], end: second - 6, before: need === 3 ? 'A little post, and a long way past it.' : 'One post, two gaps. Mind the edges.', after: 'Everyone after you will use that step.' };
  },
};
const doorkeeper: Section = {
  key: 'doorkeeper', world: 'water', needs: [1, 2, 3],
  build(z, need, id) {
    const e = z - PLAZA, top = CLIFF[need - 1], b = e - 9, d = doorway(id, e - 20, 7, -1.5, SKY);
    return { lands: [sand(0, z, e - 28), ...(top ? [{ ...sand(top, b + 2, b - 2), x0: 1.5 }] : [])], ...d, buttons: [{ id, x: 3.5, y: top, z: b }], trees: [[-4.6, 0, z - 4, 1], [-4.6, 0, e - 8, 0.8], [4.4, 0, e - 25, 1]], end: e - 28,
      before: top ? 'The button is up on that block.' : 'Somebody has to hold the door.', after: top ? 'Build up to it, and leave someone on the button.' : 'The door stays open while the button is held.' };
  },
};
const prickles: Section = {
  key: 'prickles', world: 'water', needs: [2, 3],
  build(z, need) {
    const e = z - PLAZA, far = e - GAP[1], face = far - 6, top = CLIFF[need - 1], lane = face - 6;
    return { lands: [sand(0, z, e), { ...sand(0, e, far, 5.5), y1: -0.7, side: ROCK, cap: ROCK }, sand(0, far, face), sand(top, face, face - 13)], spikes: [{ x0: -5.5, x1: 5.5, y0: -3, y1: 0, z0: far, z1: e }],
      cannons: [{ x: -12, y: top + 0.55, z: lane, dir: 1, every: 80, speed: 9, range: 24 }], trees: [[4.6, 0, z - 5, 1], [4.6, top, face - 11, 0.9]], end: face - 13,
      before: 'Spikes, then a wall, then a cannon.', after: 'One across the spikes. The rest are for the wall.' };
  },
};

// ---- Ice ----
const runway: Section = {
  key: 'runway', world: 'ice', needs: [1, 2, 3],
  build(z, need) {
    const e = z - PLAZA, edge = e - 12, far = edge - GAP[need];
    return { lands: [snow(0, z, e), ice(0, e, edge), snow(0, far, far - 6)], trees: [[-4.6, 0, z - 5, 1], [4.4, 0, far - 4, 0.9]], end: far - 6, before: 'It is slippery all the way to the edge. Leap in good time.', after: 'Aim for whoever went before.' };
  },
};
const thaw: Section = {
  key: 'thaw', world: 'ice', needs: [1, 2, 3],
  build(z, need) {
    const e = z - PLAZA, face = e - 8.8;
    return { lands: [snow(0, z, e), snow(CLIFF[need], face, face - 8)], floes: [floe(-1.4, e - 2.9), floe(1.2, e - 6.8)], trees: [[4.6, 0, z - 5, 1], [-4.6, CLIFF[need], face - 5, 1]], end: face - 8, before: 'Thin ice, with a wall at the end of it.', after: 'Ice grows back if you wait. Then up you go.' };
  },
};
const iceGate: Section = {
  key: 'ice gate', world: 'ice', needs: [2, 3],
  build(z, need, id) {
    const e = z - PLAZA, w = e - 22, edge = w - 9, far = edge - GAP[need - 1];
    return { lands: [snow(0, z, e), ice(0, e, e - 16), snow(0, e - 16, edge), snow(0, far, far - 6)], ...doorway(id, w, 5, 2, FROZEN), buttons: [{ id, x: -3.6, y: 0, z: e - 11 }], trees: [[4.6, 0, z - 5, 1], [-4.6, 0, w - 5, 0.9]], end: far - 6,
      before: 'The button is out on the ice. Slide up to it gently.', after: 'The door is open. There is a gap behind it.' };
  },
};

// ---- Sky ----
const air: Section = {
  key: 'air', world: 'sky', needs: [1, 2, 3],
  build(z, need) {
    const face = z - PLAZA - 4, top = [0, 5.2, 8, 9.2][need];
    return { lands: [isle(0, z, face), isle(top, face, face - 9)], drafts: [draft(0, face + 1.8, 0, need === 1 ? 3.2 : 4.3)], trees: [[-4.6, 0, z - 4, 1], [4.6, top, face - 6, 1]], end: face - 9, before: 'The air here lifts anyone who is asleep.', after: need > 1 ? 'Sleepers settle into a stack. A taller stack goes higher.' : 'Ride up on their back, and leap from the top.' };
  },
};
const balance: Section = {
  key: 'balance', world: 'sky', needs: [2, 3],
  build(z, need, id) {
    const e = z - PLAZA, stairs = need + 1, base = +(STAIR * stairs).toFixed(1), edge = e - stairs * TREAD - 5, step = need === 2 ? 4.5 : 3, most = step * (need - 1), top = base + most + (need === 2 ? 2 : 1.8), far = edge - 4.6;
    return { lands: [isle(0, z, e), ...Array.from({ length: stairs }, (_, i) => isle(+(STAIR * (i + 1)).toFixed(1), e - i * TREAD, i === stairs - 1 ? edge : e - (i + 1) * TREAD)), isle(top, far, far - 9)], scales: [scales(id, edge - 2.2, base, step, most)], trees: [[4.6, 0, z - 5, 1], [-4.6, top, far - 6, 1]], end: far - 9,
      before: 'Two platforms on one rope. The heavy side sinks.', after: need === 3 ? 'Put more weight on the left, then ride up on the right.' : 'One more on the left, then ride up on the right.' };
  },
};
const thunder: Section = {
  key: 'thunder', world: 'sky', needs: [1, 2, 3],
  build(z, need) {
    const e = z - PLAZA;
    if (need === 1) return { lands: [isle(0, z, e - 24)], storms: [storm(0, e, e - 17)], trees: [[-4.6, 0, z - 4, 1], [4.6, 0, e - 21, 1]], end: e - 24, before: 'The lightning goes for whoever is highest.', after: 'It keeps striking them now. They do not mind.' };
    // A taller climb gets longer between strikes, and so a longer way to go before shelter.
    const face = e - 7, [top, every, past] = need === 2 ? [3.2, 130, 17] : [5.2, 170, 22];
    return { lands: [isle(0, z, face), isle(top, face, face - past - 8)], storms: [storm(0, e, face - past, every)], trees: [[-4.6, 0, z - 4, 1], [4.6, top, face - past - 4, 1]], end: face - past - 8, before: 'A wall to climb, in a storm that hits the highest.', after: 'Somebody has to be the highest up there.' };
  },
};

// ---- Fire ----
const curtains: Section = {
  key: 'curtains', world: 'lava', needs: [1, 2, 3],
  build(z, need) {
    const e = z - PLAZA, walls = Array.from({ length: need }, (_, i) => fireWall(0, e - 6 - i * 8.5)), end = e - 6 - need * 8.5;
    return { lands: [rock(0, z, e), rock(0, e, end + 1, 2.5), ...walls.flatMap(w => w.beams), rock(0, end + 1, end - 6)], jets: walls.flatMap(w => w.jets), trees: [[-4.6, 0, z - 4, 1], [4.6, 0, end - 3, 0.9]], end: end - 6, before: 'Fire from below, right across the path. It never goes out.', after: 'A sleeper smothers the flames. Go over their back.' };
  },
};
const highWater: Section = {
  key: 'high water', world: 'lava', needs: [2, 3],      // a road for one is short enough to run alone
  build(z, need) {
    const e = z - PLAZA, far = e - 13 - 10.5 * need;
    return { lands: [rock(0, z, e), lowRock(-0.8, e, far), rock(0, far, far - 6)], tides: [flood(-0.8, e, far)], trees: [[4.6, 0, z - 4, 1], [-4.6, 0, far - 4, 0.9]], end: far - 6, before: 'The lava comes and goes. Set off as it starts to drain.', after: 'On a sleeper’s back you are above the lava. Wait there.' };
  },
};
const embers: Section = {
  key: 'embers', world: 'lava', needs: [1, 2, 3],
  build(z, need) {
    const e = z - PLAZA, face = e - 8.5, top = CLIFF[need - 1];
    return { lands: [rock(0, z, e), rock(top, face, face - 18, 4)], floes: [floe(-1.2, e - 2.8), floe(1.2, e - 6.6)], jets: flameGate(1, top, face - 9), trees: [[-4.6, 0, z - 4, 1]], end: face - 18, before: top ? 'Crumbling stones, a wall, and a flame at the top.' : 'Crumbling stones, then a flame across the way.', after: top ? 'Save one for the flame. Then slip by behind their back.' : 'Slip by behind the sleeper’s back.' };
  },
};

/** Never remove one or change one that has been out: add new ones to the end, with a `from` day. */
export const BOX: Section[] = [posts, doorkeeper, prickles, runway, thaw, iceGate, air, balance, thunder, curtains, highWater, embers];
