// Draws a level and everyone in it. Reads the game state and never changes it.
import { medalFor, solidsOf, type Medal } from '../sim/game';
import { BALL_RADIUS, WARNING_TICKS } from '../sim/cannons';
import { CRACK_TICKS, holds, windNow, windSoon } from '../sim/ice';
import { jetLength, jetNow, jetSoon, tideLevel } from '../sim/fire';
import { islandAt } from '../ending';
import { carriers, ferryBox } from '../sim/movers';
import { airLevel, highest, stormBox, stormSoon } from '../sim/sky';
import { below } from '../sim/physics';
import type { Ghost } from '../challenge';
import type { Body, Box, GameEvent, Level, State, Vec3, World } from '../sim/types';
import { BALL, camera, chain, clamp, cone, FLOOR, glow, hex, mix, move, norm, puff, put, render, RING, roundBox, scale, tint, turnY, turnZ, type Look, type Mat, type Mesh, type V3 } from './engine';
import { calm, crown, FAMILY, FIRE, fire, GOLD, INK, person, WHITE } from './people';

/** Twelve colours, round and round. */
export const colourOf = (gen: number): V3 => FAMILY[gen % FAMILY.length];
const PARTY = 10;
export const SEA = -1.2;
const SPEED = 6.5;
export const MORNING: Look = { top: hex('#2f8fe0'), low: hex('#bfe9f5'), fog: hex('#a9dcef'), light: [1.4, 1.22, 0.98], ambient: 0.5, sun: norm([-0.55, 0.85, 0.5]), haze: 0.0075, gloss: 0.55 };
const COLD: Look = { top: hex('#5b93d6'), low: hex('#e6f1fb'), fog: hex('#d3e5f4'), light: [1.18, 1.14, 1.12], ambient: 0.62, sun: norm([-0.55, 0.8, 0.5]), haze: 0.0095, gloss: 0.55 };
const COLD_EVENING: Look = { ...COLD, top: hex('#5a6cc4'), low: hex('#f6d9e4'), fog: hex('#dcd3ea'), light: [1.3, 1.04, 0.98] };
const HOT: Look = { top: hex('#5d4596'), low: hex('#ffbe8a'), fog: hex('#f0a07c'), light: [1.42, 1.1, 0.9], ambient: 0.6, sun: norm([-0.55, 0.8, 0.5]), haze: 0.0085, gloss: 0.4 };
const HOT_EVENING: Look = { ...HOT, top: hex('#43307e'), low: hex('#ff946b'), fog: hex('#d97762'), light: [1.4, 0.98, 0.86] };
export const HOT_NIGHT: Look = { ...HOT, top: hex('#1d1a4c'), low: hex('#c4536a'), fog: hex('#8a4462'), light: [1.2, 0.95, 1], ambient: 0.75 };
const SKY_MORNING: Look = { top: hex('#3f8fea'), low: hex('#e4f3ff'), fog: hex('#dcedfb'), light: [1.4, 1.26, 1.06], ambient: 0.6, sun: norm([-0.55, 0.85, 0.5]), haze: 0.0065, gloss: 0.5 };
const SKY_STORM: Look = { ...SKY_MORNING, top: hex('#3c4668'), low: hex('#8d9bbb'), fog: hex('#77849f'), light: [0.86, 0.88, 1.02], ambient: 0.62, haze: 0.0105 };
const SKY_GOLD: Look = { ...SKY_MORNING, top: hex('#6b8fdc'), low: hex('#ffe2ae'), fog: hex('#f8dcb8'), light: [1.52, 1.18, 0.82] };
const SKY_DUSK: Look = { ...SKY_MORNING, top: hex('#2b2a72'), low: hex('#f2a7b8'), fog: hex('#b98ac0'), light: [1.24, 0.98, 1.08], ambient: 0.72 };
const skyLook = (l: Level): Look => (l.time === 'storm' ? SKY_STORM : l.time === 'afternoon' ? SKY_GOLD : l.time === 'sunset' ? SKY_DUSK : SKY_MORNING);
export const lookOf = (l: Level): Look => (l.world === 'sky' ? skyLook(l) : l.world === 'lava' ? (l.time === 'night' ? HOT_NIGHT : l.time === 'sunset' ? HOT_EVENING : HOT) : l.world !== 'ice' ? MORNING : l.time === 'morning' ? COLD : COLD_EVENING);
export const SEAS: Record<World, [V3, V3]> = { water: [hex('#0f7fb5'), hex('#1fb5c9')], ice: [hex('#174f86'), hex('#3d8fb8')], sky: [hex('#e8f0fb'), WHITE], lava: [hex('#6e1c1c'), hex('#ff5a14')] };
/** The sea all round, whatever it is made of. In the sky it is cloud, heaped up away from the path. */
const sea = (w: World, z: number, more = 1): void => {
  if (w !== 'sky') return water(w, z, more);
  put(FLOOR, chain(move(0, SEA - 0.15, z - 60), scale(220 * more, 1, 190 * more)), SEAS.sky[0], { top: SEAS.sky[1], gloss: 0, noShadow: true });
  const far = 11 * more;
  for (let i = -3, first = Math.floor((z + 14) / 7); i < far; i++) for (let k = -5; k <= 5; k++) {
    const n = first - i, r = 2.6 + (((n * 7 + k * 13) % 5) + 5) % 5 * 0.45, x = k * 7.5 + (n % 2 ? 3 : 0), high = Math.min(1.5, Math.max(0, Math.abs(x) - 7) * 0.14);
    put(BALL, chain(move(x, SEA - 0.75 + high, n * 7), scale(r * 2.1, r * 0.55 + high, r * 1.7)), SEAS.sky[0], { top: WHITE, gloss: 0, emit: 0.1, noShadow: true });
  }
};
const water = (w: World, z: number, more: number): void => put(FLOOR, chain(move(0, SEA, z - 60), scale(220 * more, 1, 190 * more)), SEAS[w][0], { top: SEAS[w][1], sea: true, emit: w === 'lava' ? 1 : 0, noShadow: true });
const SNOW = hex('#f6faff'), FROST = hex('#9db9ea'), ICE = hex('#7fd2f5'), PINE = hex('#2c8a7c');
const ROCK = hex('#4a3a52'), ASH = hex('#6f6280'), SMOKE = hex('#6d5a72'), CORE = hex('#ffe08a'), COAL = hex('#2b2230');
const SAND = hex('#f7e3b8'), MINT = hex('#6fdba0'), BLUE = hex('#69c3f0'), CORAL = hex('#ff5f7a');
export const GROUND: Record<World, { side: V3; cap: V3; shut: V3 }> = { water: { side: SAND, cap: MINT, shut: hex('#a9b4c4') }, ice: { side: FROST, cap: SNOW, shut: hex('#cfdae8') }, sky: { side: hex('#d8caf6'), cap: hex('#93e3b4'), shut: hex('#c2c4d8') }, lava: { side: ROCK, cap: ASH, shut: hex('#6f6675') } };
// Each button matches its gate: the first is red and gold, as the hints say.
const PAIRS: { button: V3; gate: V3 }[] = [{ button: hex('#ff4d5e'), gate: GOLD }, { button: hex('#3f8cff'), gate: hex('#58b4ff') }, { button: hex('#9a4df0'), gate: hex('#c58cff') },
  { button: hex('#1f9e5a'), gate: hex('#7fd88f') }, { button: hex('#ff8a1f'), gate: hex('#ffb36b') }];

const SPIKE = cone(0.2, 0.015, 0.62, 14), TRUNK = cone(0.16, 0.11, 1, 12), BOWL = cone(0.55, 1.05, 0.8, 28), ISLE = cone(1, 0.8, 1, 30), UNDER = cone(0.12, 1, 1, 24);
const BUTTON_TOP = cone(0.95, 0.85, 0.22, 32), BUTTON_BASE = cone(1.2, 1.15, 0.1, 32), FLAG = cone(0.75, 0.68, 0.07, 30);
const PEDESTAL = roundBox(2.6, 0.7, 2.6, 0.22);

const POST = cone(0.75, 0.6, 1, 20), BARREL = cone(0.6, 0.42, 1.8, 24);
const MARK = roundBox(1, 0.02, 0.07, 0.009);
const WOOD = hex('#b9743f'), PLANK = hex('#e9a860'), BALL_COLOUR = hex('#e8344a');

// ---- Fixed scenery, worked out once per level ----
interface Part { m: Mesh; at: Mat; side: V3; top: V3; gloss?: number }
interface Block { box: Box; parts: Part[]; fade: number }
interface Stage { tides: { m: Mesh; x: number; z: number; tall: number }[]; floes: Mesh[]; ferries: { deck: Mesh; rail: Mesh }[]; blocks: Block[]; gates: { block: Block; button: string; colour: V3 }[]; spikes: Mat[]; clouds: { x: number; y: number; z: number; s: number }[]; isles: { x: number; z: number; r: number; h: number }[] }
const stages = new WeakMap<Level, Stage>();

const middle = (b: Box): V3 => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];
const boxPart = (b: Box, colour: V3): Part => ({ m: roundBox(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0, 0.22), at: move(...middle(b)), side: colour, top: colour });
const cycle = (i: number, n: number) => i * n;

function stageFor(level: Level): Stage {
  const known = stages.get(level);
  if (known) return known;
  const blocks: Block[] = level.lands.map(l => {
    const [x, , z] = middle(l), w = l.x1 - l.x0, d = l.z1 - l.z0, side = hex(l.side), cap = hex(l.cap), low = l.y0, high = l.y1 - 0.4;
    return { box: l, fade: 1, parts: [
      { m: roundBox(w - 0.3, high - low, d - 0.3, 0.25), at: move(x, (low + high) / 2, z), side, top: side },
      { m: roundBox(w, 0.7, d, 0.24), at: move(x, l.y1 - 0.35, z), side: cap, top: cap, gloss: l.ice ? 2.2 : undefined }] };
  });
  // Skate marks, so slippery ice is easy to tell from snow
  level.lands.forEach((l, n) => {
    if (!l.ice) return;
    for (let z = l.z1 - 1.2, i = n; z > l.z0 + 1; z -= 1.7, i++) blocks[n].parts.push({ m: MARK, at: chain(move(mix(l.x0 + 0.9, l.x1 - 0.9, (i * 0.618) % 1), l.y1 + 0.004, z), turnY(0.5 + ((i * 0.377) % 1) * 0.7), scale(0.7 + (i % 3) * 0.35, 1, 1)), side: WHITE, top: WHITE });
  });
  for (const w of level.walls) blocks.push({ box: w, fade: 1, parts: [boxPart(w, hex(w.color))] });
  const gates = level.gates.map(g => {
    const colour = PAIRS[level.buttons.findIndex(b => b.id === g.button) % PAIRS.length].gate;
    return { block: { box: g, fade: 1, parts: [boxPart(g, colour)] }, button: g.button, colour };
  });
  const spikes = level.spikes.flatMap(s => {
    const out: Mat[] = [], across = Math.max(1, Math.round((s.x1 - s.x0 - 0.6) / 0.74)), along = Math.max(1, Math.round((s.z1 - s.z0 - 0.6) / 0.74));
    for (let i = 0; i <= across; i++) for (let j = 0; j <= along; j++) out.push(move(mix(s.x0 + 0.3, s.x1 - 0.3, i / across), s.y1 - 0.72, mix(s.z0 + 0.3, s.z1 - 0.3, j / along)));
    return out;
  });
  const far = Math.min(...level.lands.map(l => l.z0)) - 60;
  const clouds = [], isles = [];
  for (let i = 0, z = 10; z > far; i++, z -= 7.5) clouds.push({ x: (i % 2 ? 1 : -1) * (16 + cycle(i, 13) % 30), y: 7 + cycle(i, 5) % 13, z, s: 2.4 + (cycle(i, 7) % 4) * 0.5 });
  for (let i = 0, z = 4; z > far; i++, z -= 8) isles.push({ x: (i % 2 ? 1 : -1) * (24 + cycle(i, 11) % 24), z, r: 2.4 + cycle(i, 5) % 4, h: 1.6 + cycle(i, 3) % 6 });
  const ferries = (level.ferries ?? []).map(({ box: b }) => ({ deck: roundBox(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0, 0.16), rail: roundBox(b.x1 - b.x0 - 0.5, 0.06, 0.16, 0.03) }));
  const floes = (level.floes ?? []).map(f => roundBox(f.x1 - f.x0, f.y1 - f.y0, f.z1 - f.z0, 0.12));
  // Rising lava spills over the sides of the low ground it floods, so you can see it coming.
  const tides = (level.tides ?? []).map(({ box: b }) => {
    const low = level.lands.filter(l => l.z0 < (b.z0 + b.z1) / 2 && l.z1 > (b.z0 + b.z1) / 2)[0], tall = b.y1 - SEA + 1;
    return { m: roundBox(low.x1 - low.x0 + 0.5, tall, b.z1 - b.z0, 0.2), x: (low.x0 + low.x1) / 2, z: (b.z0 + b.z1) / 2, tall };
  });
  const stage = { tides, floes, ferries, blocks, gates, spikes, clouds, isles };
  stages.set(level, stage);
  return stage;
}

// ---- Things that only matter for looks ----
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; size: number; col: V3 }
let bits: Bit[] = [];
interface Bolt { x: number; y: number; z: number; age: number }
let bolts: Bolt[] = [];
let squash = 0, pop = 0, turn = 0, wonTicks = 0, snap = true;

/** Call when a level starts, so the camera jumps there and old sparks are gone. */
export function resetView(): void { bits = []; bolts = []; squash = 0; pop = 0; turn = 0; wonTicks = 0; snap = true; }

export function spray(at: Vec3, n: number, cols: V3[], speed: number, up: number, size: number): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, s = Math.random() * speed;
    bits.push({ x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * s, vy: Math.random() * up, vz: Math.sin(a) * s, life: 1, size: size * (0.5 + Math.random()), col: cols[i % cols.length] });
  }
}

export function moveBits(): void {
  for (const b of bits) { b.x += b.vx / 60; b.y += b.vy / 60; b.z += b.vz / 60; b.vy -= 0.15; b.life -= 0.02; }
  bits = bits.filter(b => b.life > 0);
}

/** Once per game tick, with that tick's events. */
export function tickView(s: State, events: GameEvent[]): void {
  squash *= 0.86; pop *= 0.88;
  moveBits();
  for (const b of bolts) b.age++;
  bolts = bolts.filter(b => b.age < 22);
  const lava = s.level.world === 'lava', chips = lava ? [ROCK, ASH, FIRE] : s.level.world === 'sky' ? [WHITE] : [WHITE, ICE];
  const left = colourOf(Math.max(0, s.gen - 1));
  for (const e of events) switch (e.type) {
    case 'fire': spray({ ...e, x: e.x - Math.sign(e.x) * 1.2 }, 5, [WHITE], 1.5, 1.5, 0.16); break;
    case 'crack': spray({ ...e, y: e.y + 0.05 }, 6, chips, 2.5, 1.5, 0.07); break;
    case 'break': spray({ ...e, y: e.y - 0.1 }, 22, chips, 3.5, 3, 0.15); break;
    case 'strike': bolts.push({ x: e.x, y: e.y, z: e.z, age: 0 }); spray(e, 18, [GOLD, WHITE, CORE], 4, 5, 0.12); break;
    case 'jump': squash = -0.28; break;
    case 'land': squash = 0.3; spray({ ...e, y: e.y + 0.05 }, 5, [WHITE], 2.4, 1.2, 0.07); break;
    case 'born': pop = 1; spray({ ...e, y: e.y + 0.4 }, 14, [colourOf(s.gen), WHITE], 3, 4, 0.1); break;
    case 'checkpoint': spray({ ...e, y: e.y + 0.2 }, 14, [GOLD, FIRE], 2, 5, 0.1); break;
    case 'stay': spray({ ...e, y: e.y + 0.5 }, 24, [left, WHITE, GOLD], 4, 5, 0.13); break;
    case 'burn': spray({ ...e, y: e.y + 0.6 }, 26, [FIRE, GOLD, SMOKE], 3, 6, 0.16); break;
    case 'lost': spray({ ...e, y: e.y + 1 }, 26, e.y < 0 ? (lava ? [FIRE, GOLD, CORE] : [WHITE, BLUE]) : [left, WHITE, GOLD], 4, 7, 0.13); break;
  }
  if (s.status === 'won' && ++wonTicks % 14 === 0 && wonTicks < 260) {
    const b = s.level.beacon, medal = medalFor(s.level, s.gen);
    spray({ x: b.x + Math.random() * 10 - 5, y: b.y + 5, z: b.z + 1 }, medal ? 30 : 16, medal ? [GOLD, CORE, WHITE] : FAMILY, 5, 4, medal ? 0.2 : 0.15);
  }
}

// ---- Drawing ----
/** Fade whatever stands between the camera and the person being followed. */
function seeThrough(blocks: Block[], q: Vec3, whole: boolean): void {
  const a = camera.eye, b: V3 = [q.x, q.y + 0.6, q.z];
  for (const block of blocks) {
    const { box } = block;
    let t0 = 0, t1 = 0.97;
    for (const [i, lo, hi] of [[0, box.x0, box.x1], [1, box.y0, box.y1], [2, box.z0, box.z1]]) {
      const d = b[i] - a[i] || 1e-9, m = (lo - a[i]) / d, n = (hi - a[i]) / d;
      t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n));
    }
    const underfoot = box.y1 <= q.y + 0.1;
    block.fade = mix(block.fade, t0 < t1 && !underfoot && !whole ? 0.28 : 1, 0.15);
  }
}

function tree(clock: number, x: number, y: number, z: number, s: number): void {
  const sway = calm ? 0 : Math.sin(clock * 1.2 + x * 3) * 0.04;
  put(TRUNK, chain(move(x, y, z), scale(s)), hex('#a8704a'), { gloss: 0.1 });
  put(BALL, chain(move(x + sway, y + 1.35 * s, z), scale(1.35 * s, 1.25 * s, 1.35 * s)), hex('#37b98a'), { gloss: 0.3 });
  put(BALL, chain(move(x + sway * 1.6, y + 1.95 * s, z), scale(0.95 * s)), hex('#58d39c'), { gloss: 0.3 });
}

const BOUGHS = [[0.75, 0.95, 0.95], [1.3, 0.75, 0.85], [1.8, 0.52, 0.75]].map(([y, r, h]) => ({ y, m: cone(r, 0.06, h, 14), snow: cone(r * 0.62, 0.04, h * 0.64, 14), up: h * 0.4 }));
function pine(x: number, y: number, z: number, s: number): void {
  put(TRUNK, chain(move(x, y, z), scale(s)), hex('#8a6253'), { gloss: 0.1 });
  for (const b of BOUGHS) {
    put(b.m, chain(move(x, y + (b.y - 0.3) * s, z), scale(s)), PINE, { gloss: 0.2 });
    put(b.snow, chain(move(x, y + (b.y - 0.3 + b.up) * s, z), scale(s)), SNOW, { gloss: 0.3 });
  }
}
/** A charred trunk with leaves like embers. */
function ember(clock: number, x: number, y: number, z: number, s: number): void {
  const sway = calm ? 0 : Math.sin(clock * 1.1 + x * 3) * 0.04;
  put(TRUNK, chain(move(x, y, z), turnZ(0.08), scale(s)), COAL, { gloss: 0.1 });
  for (const [dx, dy, r, col] of [[-0.3, 1.25, 0.85, hex('#c23a3a')], [0.36, 1.45, 0.8, hex('#e85d2f')], [0, 1.95, 0.75, hex('#ff8f3c')]] as const) put(BALL, chain(move(x + (dx + sway * dy) * s, y + dy * s, z), scale(r * s, r * 0.85 * s, r * s)), col, { gloss: 0.2, emit: 0.12 });
}
/** A tree with blossom like small clouds. */
function blossom(clock: number, x: number, y: number, z: number, s: number): void {
  const sway = calm ? 0 : Math.sin(clock * 0.9 + x * 3) * 0.05;
  put(TRUNK, chain(move(x, y, z), scale(s)), hex('#a08bd0'), { gloss: 0.1 });
  for (const [dx, dy, r, col] of [[-0.35, 1.3, 1, hex('#ffc9dc')], [0.4, 1.45, 0.95, hex('#ffb3d0')], [0, 2, 0.95, hex('#ffe4ee')]] as const) put(BALL, chain(move(x + (dx + sway * dy) * s, y + dy * s, z), scale(r * s, r * 0.85 * s, r * s)), col, { gloss: 0.2 });
}
const grow = (w: World, clock: number, x: number, y: number, z: number, s: number) => (w === 'ice' ? pine(x, y, z, s) : w === 'sky' ? blossom(clock, x, y, z, s) : w === 'lava' ? ember(clock, x, y, z, s) : tree(clock, x, y, z, s));

/** Thin ice or crumbling rock: whole, shaking with cracks, or gone. */
const CRACKS = [[-0.5, -0.3, 0.5, 0.9], [0.3, 0.4, -0.7, 1.1], [0.55, -0.45, 1.2, 0.7], [-0.25, 0.5, 2.2, 0.8], [0, 0, 0.1, 1.2]], CRACK = roundBox(1, 0.03, 0.06, 0.012);
function thinIce(s: State, stage: Stage): void {
  const lava = s.level.world === 'lava';
  (s.level.floes ?? []).forEach((f, i) => {
    if (!holds(s, i)) return;
    const [x, y, z] = middle(f), gone = s.floes[i] / CRACK_TICKS, shake = calm ? 0 : Math.sin(s.tick * 2.4) * 0.05 * gone;
    if (s.level.world === 'sky') {                              // a wisp of cloud, thinning as it goes
      const wide = f.x1 - f.x0, thin = 1 - gone * 0.55;
      for (const [dx, dz, r] of [[0, 0, 0.72], [-0.27, 0.22, 0.5], [0.28, 0.2, 0.48], [-0.24, -0.25, 0.48], [0.25, -0.24, 0.5]]) put(BALL, chain(move(x + shake + dx * wide, f.y1 - 0.24 - gone * 0.06, z + dz * wide), scale(r * wide * thin, 0.5, r * wide * thin)), WHITE, { gloss: 0, emit: 0.2, alpha: 0.95 - gone * 0.6 });
      return;
    }
    put(stage.floes[i], move(x + shake, y - gone * 0.06, z), lava ? ROCK : hex('#4fa9dd'), lava ? { top: mixed(hex('#a8745f'), FIRE, gone * 0.5) } : { top: tint(ICE, c => mix(c, 1, gone * 0.5)), gloss: 2.2, alpha: 0.88 });
    const half = (f.x1 - f.x0) / 2, n = gone ? 2 + Math.floor(gone * 3.9) : 1;         // one hairline crack gives it away before anyone steps on it
    for (const [cx, cz, a, len] of CRACKS.slice(0, n)) put(CRACK, chain(move(x + shake + cx * half, f.y1 - gone * 0.06 + 0.012, z + cz * half), turnY(a), scale(len, 1, 1)), lava ? FIRE : gone ? hex('#2f6fae') : WHITE, { noShadow: true, emit: lava ? 1 : 0 });
  });
}
export const mixed = (a: V3, b: V3, t: number): V3 => a.map((v, i) => mix(v, b[i], t)) as V3;

/** Vents and flame throwers: smoking before they light, and stopped short by whoever is in the way. */
function flames(s: State, clock: number, q: Vec3, whole: boolean): void {
  const { jets } = s.level;
  if (!jets?.length) return;
  const solids = solidsOf(s), t = calm ? clock * 0.3 : clock;
  jets.forEach((j, n) => {
    if (!whole && (j.z > q.z + 10 || j.z < q.z - 60)) return;
    const up = j.way === 'up', way = up ? 0 : j.way as number, far = jetLength(j, solids), lit = jetNow(s, j), soon = jetSoon(s, j);
    if (up) {
      put(BUTTON_BASE, chain(move(j.x, j.y - 0.02, j.z), scale(0.46, 0.7, 0.46)), COAL, { noShadow: true });
      put(BUTTON_TOP, chain(move(j.x, j.y + 0.02, j.z), scale(0.36, 0.2, 0.36)), hex('#ff6a1c'), { emit: lit || soon ? 1 : 0.35, noShadow: true });
    } else {
      put(BARREL, chain(move(j.x - way * 0.7, j.y, j.z), turnZ(-way * Math.PI / 2), scale(0.75, 1, 0.75)), INK, { gloss: 1.2 });
      if (jets[n - 1]?.z !== j.z || jets[n - 1]?.way !== j.way) put(POST, chain(move(j.x - way * 1.1, SEA - 1, j.z), scale(1.1, j.y - SEA + 3.4, 1.1)), ROCK);
    }
    const at = (d: number, wide: number, k: number): V3 => (up ? [j.x + Math.sin(k * 2.4 + t * 5) * wide, j.y + d, j.z + Math.cos(k * 1.7 + t * 4) * wide] : [j.x + way * d, j.y + Math.sin(k * 2.4 + t * 6) * wide, j.z + Math.cos(k * 1.7 + t * 4) * wide]);
    if (!lit) {
      for (let k = 0; k < 5 * soon; k++) { const u = (k * 0.29 + t * 0.9) % 1; puff(...at(u * 1.5, 0.1, k), 0.12 + u * 0.16, SMOKE, 0.7 * (1 - u)); }
      return;
    }
    if (far < 0.1) {                                        // plugged: only wisps get out
      for (let k = 0; k < 3; k++) { const u = (k * 0.33 + t * 0.5) % 1; puff(j.x + Math.sin(k * 2.1) * 0.5, j.y + 0.9 + u, j.z, 0.08 + u * 0.12, SMOKE, 0.5 * (1 - u)); }
      return;
    }
    const count = Math.ceil(far * (up ? 5 : 3.2));
    for (const [size, col] of [[0.46, hex('#ff4a1a')], [0.33, FIRE], [0.19, CORE]] as const) for (let k = 0; k < count; k++) {
      const u = (k / count + t * (up ? 1.6 : 0.9)) % 1, taper = up ? 1 - u * 0.75 : far < j.reach ? 1 : Math.min(1, (1 - u) * 5);
      puff(...at(u * far, 0.08, k), size * taper * (0.85 + ((k * 0.618) % 1) * 0.3), col, 0.9);
    }
    for (let d = 0.6; d < far; d += 2) glow(...at(d, 0, 0), 1.7, FIRE, 0.28);
    if (!up && far < j.reach) for (let k = 0; k < 5; k++) puff(...at(far - 0.1, 0.5, k), 0.2, FIRE, 0.8);
  });
}
/** Sparks drifting up off the lava. */
export function embers(clock: number, q: Vec3): void {
  for (let i = 0; i < 70; i++) {
    const t = clock * (calm ? 0.2 : 0.8), u = (i * 0.618 + t * (0.1 + (i % 4) * 0.03)) % 1, z = (((i * 0.7549 * 34 - q.z) % 34) + 34) % 34;
    puff(q.x * 0.7 + ((i * 0.5698) % 1) * 34 - 17 + Math.sin(t + i) * 0.6, SEA + u * 12, q.z + 6 - z, 0.04 + (i % 3) * 0.015, i % 3 ? FIRE : GOLD, Math.min(1, (1 - u) * 2) * 0.9);
  }
}
/** Streaks of snow, thin as a gust builds and thick while it blows. */
function wind(s: State, clock: number, q: Vec3, whole: boolean): void {
  for (const w of s.level.winds ?? []) {
    const { box } = w, power = windNow(s, w) || windSoon(s, w) * 0.4;
    if (!power || (!whole && (box.z0 > q.z + 8 || box.z1 < q.z - 45))) continue;
    const wide = box.x1 - box.x0 + 8, deep = box.z1 - box.z0, way = Math.sign(w.push);
    for (let i = 0; i < deep * 9 * power; i++) {
      const u = (i * 0.618 + clock * (0.9 + (i % 5) * 0.13) * (calm ? 0.4 : 1)) % 1, x = way * (u - 0.5) * wide, y = box.y0 + 0.25 + ((i * 0.377) % 1) * 4.5, z = box.z0 + ((i * 0.7549) % 1) * deep;
      for (let k = 0; k < 4; k++) puff(x - way * k * 0.22, y, z, 0.075 - k * 0.014, WHITE, (0.85 - k * 0.18) * Math.min(1, power * 1.5));
    }
  }
}
function snowfall(clock: number, q: Vec3): void {
  for (let i = 0; i < 130; i++) {
    const t = clock * (calm ? 0.25 : 1), y = 11 - ((i * 0.618 * 14 + t * (1 + (i % 4) * 0.25)) % 14), z = (((i * 0.7549 * 34 - q.z) % 34) + 34) % 34;
    puff(q.x * 0.7 + ((i * 0.5698) % 1) * 30 - 15 + Math.sin(t + i) * 0.5, q.y + y, q.z + 6 - z, 0.045 + (i % 3) * 0.015, WHITE, 0.8);
  }
}

/** Rising streaks where the air lifts sleepers, faint while it rests, with a ring of light at the height it reaches. */
function updrafts(s: State, clock: number, q: Vec3, whole: boolean): void {
  for (const d of s.level.drafts ?? []) {
    const { box: b } = d, tall = b.y1 - b.y0, now = (airLevel(s, d) - b.y0) / tall, wide = b.x1 - b.x0, deep = b.z1 - b.z0;
    if (!whole && (b.z0 > q.z + 10 || b.z1 < q.z - 55)) continue;
    const blow = airLevel({ ...s, tick: s.tick + 24 }, d) > b.y0 + tall * 0.05 ? 1 : 0.25, n = Math.min(90, Math.round(wide * deep * 5));
    for (let i = 0; i < n; i++) {
      const u = (i * 0.7549 + clock * (0.25 + 0.5 * blow) * (calm ? 0.4 : 1) * (0.8 + (i % 4) * 0.13)) % 1, a = i * 2.4;
      const x = (b.x0 + b.x1) / 2 + Math.cos(a) * wide * 0.46 * Math.sqrt((i * 0.377) % 1), z = (b.z0 + b.z1) / 2 + Math.sin(a) * deep * 0.46 * Math.sqrt((i * 0.377) % 1);
      for (let k = 0; k < 4; k++) puff(x, b.y0 + u * (tall + 1.2) - k * 0.2, z, 0.12 - k * 0.02, i % 3 ? BREEZE : WHITE, (0.9 - k * 0.18) * blow * Math.min(1, (1 - u) * 4));
    }
    for (let k = 0; k < 20; k++) {
      const v = (k % 5) / 5 - 0.5, side = k / 5 | 0, x = side % 2 ? (side === 1 ? 0.5 : -0.5) : v, z = side % 2 ? v : (side ? 0.5 : -0.5);
      for (const y of [Math.max(b.y0, SEA) + 0.12, b.y1 + 0.05]) puff((b.x0 + b.x1) / 2 + x * wide, y, (b.z0 + b.z1) / 2 + z * deep, 0.1, BREEZE, 0.65 + now * 0.35);
    }
  }
}
const BREEZE = hex('#4cc3f2'), GLOOM = hex('#565f7d'), BOLT = hex('#fff3b0');
/** A dark cloud high over the ground it strikes, rain under it, and a glow gathering on whoever it is about to strike. */
function storms(s: State, clock: number, q: Vec3, whole: boolean): void {
  for (const w of s.level.storms ?? []) {
    const b = stormBox(s, w), soon = stormSoon(s, w), deep = b.z1 - b.z0;
    if (!whole && (b.z0 > q.z + 10 || b.z1 < q.z - 55)) continue;
    for (let z = b.z1 - 1.5, i = 0; z > b.z0; z -= 3.4, i++) for (const side of [-1, 1]) for (const [dx, dy, r] of PUFFS)
      if (whole || !w.by || z < q.z - 1) put(BALL, chain(move((b.x0 + b.x1) / 2 + side * (Math.min(8.4, (b.x1 - b.x0) / 2 - 1) + (i % 3)) + dx * 1.7, b.y0 + 7.6 + dy * 1.5 + (i % 2) * 0.5, z + dx * 0.6), scale(r * 3.1, r * 2, r * 2.6)), GLOOM, { gloss: 0, emit: 0.1 + soon * 0.3, noShadow: true, alpha: whole ? 0.5 : w.by ? 0.8 : 0.92 });
    for (let i = 0; i < deep * 7; i++) {
      const u = (i * 0.618 + clock * (calm ? 0.5 : 1.4)) % 1, x = (b.x0 + b.x1) / 2 + ((i * 0.7549) % 1 - 0.5) * Math.min(15, b.x1 - b.x0), z = b.z0 + ((i * 0.5698) % 1) * deep;
      for (let k = 0; k < 3; k++) puff(x, b.y0 + 7 * (1 - u) + k * 0.16, z, 0.035, BREEZE, 0.4 - k * 0.1);
    }
    // The edge of the storm on the ground
    for (let k = 0; k <= 14; k++) if (!w.by) for (const z of [b.z0, b.z1]) puff((k / 14 - 0.5) * 11, b.y0 + 0.1, z, 0.13, hex('#ffb800'), 0.6 + soon * 0.4);
    const at = highest(s, w);
    if (soon && at) {
      glow(at.x, at.y + 1.2, at.z, 1 + soon * 1.8, BOLT, 0.25 + soon * 0.6);
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + clock * (calm ? 1 : 7), r = 1.5 - soon * 0.8; puff(at.x + Math.cos(a) * r, at.y + 1.3, at.z + Math.sin(a) * r, 0.09, BOLT, 0.5 + soon * 0.5); }
    }
  }
  for (const o of bolts) {
    const fade = 1 - o.age / 22;
    for (let k = 0; k < 44; k++) { const jag = (n: number) => ((n * 0.618 + o.z * 0.37) % 1 - 0.5) * 1.5 * Math.min(1, n / 2), n = Math.floor(k / 5), u = (k % 5) / 5; puff(o.x + mix(jag(n), jag(n + 1), u), o.y + k * 0.22, o.z, 0.17, BOLT, fade); }
    glow(o.x, o.y + 0.4, o.z, 4.5, BOLT, fade * (calm ? 0.4 : 0.9));
  }
}
/** Two platforms hung from one wheel, which hangs from a small cloud. */
const DISC = cone(1, 1, 0.3, 32), ROPE = cone(0.07, 0.07, 1, 8);
function balances(s: State, clock: number, q: Vec3): void {
  const at = carriers(s);
  for (const w of s.level.scales ?? []) {
    const a = at.find(c => c.id === `${w.id}.a`)!.box, b = at.find(c => c.id === `${w.id}.b`)!.box, z = (w.a.z0 + w.a.z1) / 2, high = w.a.y1 + w.most + 4.6, x = (w.a.x1 + w.b.x0) / 2, r = (w.b.x0 - w.a.x1) / 2 + 0.2;
    const alpha = clamp((q.z - z) / 2.5, 0.12, 1);            // out of the way of whoever is on it or past it
    for (const [n, side] of [a, b].entries()) {
      put(roundBox(side.x1 - side.x0, side.y1 - side.y0, side.z1 - side.z0, 0.16), move(...middle(side)), WOOD, { top: n ? hex('#ffd58a') : PLANK });
      const rope = n ? side.x0 + 0.2 - 0.4 : side.x1 - 0.2 + 0.4;
      put(ROPE, chain(move(rope, side.y1 - 0.3, z), scale(1, high - side.y1 + 0.3, 1)), WHITE, { alpha });
      put(BALL, chain(move(rope, side.y1 - 0.2, z), scale(0.4)), GOLD);
    }
    put(DISC, chain(move(x, high, z + 0.15), turnY(Math.PI / 2), turnZ(Math.PI / 2 ), scale(r, 1, r)), WOOD, { top: GOLD, alpha });
    for (let k = 0; k < 6; k++) { const t = k * Math.PI / 3 + s.tilt[w.id] / r; put(BALL, chain(move(x + Math.cos(t) * r * 0.65, high + Math.sin(t) * r * 0.65, z + 0.3), scale(0.16)), WHITE, { noShadow: true, alpha }); }
    for (const [dx, dy, size] of PUFFS) put(BALL, chain(move(x + dx * 1.1, high + 1.2 + dy + (calm ? 0 : Math.sin(clock + z) * 0.06), z), scale(size * 1.9, size * 1.3, size * 1.5)), WHITE, { alpha, gloss: 0, emit: 0.22, noShadow: true });
  }
}
function starlight(clock: number, q: Vec3): void {
  for (let i = 0; i < 90; i++) { const a = -Math.PI * ((i * 0.618) % 1), r = 70, y = 12 + ((i * 0.377) % 1) * 46; puff(q.x + Math.cos(a) * r, q.y + y, q.z + Math.sin(a) * r, 0.13 + (i % 4) * 0.06, i % 5 ? WHITE : CORE, 0.5 + (calm ? 0.2 : 0.4 * Math.sin(clock * 1.3 + i))); }
}

const cloud = (w: World): V3 => (w === 'lava' ? hex('#b98aa0') : WHITE);
/** A far-off peak with a glowing mouth and a thread of smoke. */
function volcano(x: number, y: number, z: number, r: number, clock: number): void {
  put(ISLE, chain(move(x, y - 0.2, z), scale(r, r * 1.5, r)), ROCK, { top: hex('#ff7a2a') });
  glow(x, y + r * 1.5, z, r * 1.6, FIRE, 0.5);
  for (let k = 0; k < 5; k++) { const u = (k / 5 + clock * (calm ? 0.01 : 0.05)) % 1; puff(x + u * 1.6, y + r * 1.5 + u * 5, z, 0.4 + u * 0.9, SMOKE, 0.5 * (1 - u)); }
}
export const PUFFS = [[0, 0, 1.1], [-1, -0.2, 0.8], [1, -0.25, 0.75], [0.45, 0.35, 0.8], [-0.5, 0.25, 0.7]];
/** Everything but the people. Only what is near q is drawn in full, unless the whole level is in view: `wide` goes from 0 to 1 as the camera draws back. */
export function scenery(s: State, clock: number, q: Vec3, wide = 0): void {
  const whole = wide > 0;
  const { level } = s, stage = stageFor(level), world = level.world ?? 'water', ground = GROUND[world];
  seeThrough([...stage.blocks, ...stage.gates.map(g => g.block)], q, whole);
  for (const b of stage.blocks) for (const p of b.parts) put(p.m, p.at, p.side, { top: p.top, alpha: b.fade, gloss: p.gloss });
  for (const g of stage.gates) {
    const [x, y, z] = middle(g.block.box), sink = (s.gateOpen[g.button] ?? 0) * (g.block.box.y1 - g.block.box.y0 + 0.2);
    put(g.block.parts[0].m, move(x, y - sink, z), g.colour, { alpha: g.block.fade });
  }
  sea(world, q.z, whole ? 3 : 1);
  (level.tides ?? []).forEach((t, i) => { const { m, x, z, tall } = stage.tides[i]; put(m, move(x, tideLevel(s, t) - tall / 2, z), SEAS.lava[0], { top: SEAS.lava[1], sea: true, emit: 1, noShadow: true }); });
  for (const c of stage.clouds) {
    const alpha = c.x > -14 ? 1 - wide : 1;               // out of the way of the view from the side
    if (alpha <= 0) continue;
    const x = c.x + (calm ? 0 : Math.sin(clock * 0.1 + c.z) * 2);
    for (const [dx, dy, r] of PUFFS) put(BALL, chain(move(x + dx * c.s, c.y + dy * c.s, c.z), scale(r * c.s * 1.5, r * c.s * 1.15, r * c.s * 1.2)), cloud(world), { alpha, gloss: 0, emit: 0.22, noShadow: true });
  }
  for (const i of stage.isles) {
    if (world === 'sky') {                                      // small islands afloat, narrow underneath
      const y = 1.5 + i.h * 1.3 + (calm ? 0 : Math.sin(clock * 0.4 + i.z) * 0.25);
      put(UNDER, chain(move(i.x, y - i.r * 0.9, i.z), scale(i.r, i.r * 0.9, i.r)), ground.side);
      put(ISLE, chain(move(i.x, y - 0.05, i.z), scale(i.r * 1.08, 0.45, i.r * 1.08)), ground.cap, { top: ground.cap });
      grow(world, clock, i.x - i.r * 0.3, y + 0.35, i.z, 1.3);
      continue;
    }
    put(ISLE, chain(move(i.x, SEA - 0.4, i.z), scale(i.r, i.h, i.r)), ground.side, { top: ground.cap });
    if (world === 'lava' && i.h > 3) volcano(i.x, SEA - 0.4 + i.h, i.z, i.r * 0.6, clock); else grow(world, clock, i.x - i.r * 0.3, SEA - 0.4 + i.h, i.z, 1.3);
  }
  for (const [x, y, z, size] of level.trees) if (whole || z < q.z + 4) grow(world, clock, x, y, z, size);
  for (const at of stage.spikes) put(SPIKE, at, CORAL, { top: WHITE, gloss: 0.9 });

  thinIce(s, stage);
  wind(s, clock, q, whole);
  flames(s, clock, q, whole);
  updrafts(s, clock, q, whole);
  storms(s, clock, q, whole);
  balances(s, clock, q);
  if (world === 'sky' && level.time === 'sunset') starlight(clock, q);
  if (world === 'ice') snowfall(clock, q); else if (world === 'lava') embers(clock, q);

  (level.ferries ?? []).forEach((f, i) => {
    const b = ferryBox(s, f), [x, y, z] = middle(b), { deck, rail } = stage.ferries[i];
    put(deck, move(x, y, z), WOOD, { top: PLANK });
    for (const dz of [-0.95, 0, 0.95]) put(rail, move(x, b.y1 + 0.005, z + dz), WHITE, { alpha: 0.8, noShadow: true });
    if (f.by.y) put(POST, chain(move(x, SEA - 1, z), scale(1, b.y0 - SEA + 1, 1)), WHITE);             // a lift stands on a post
    // Lights along the way it goes
    for (let k = 0; k <= 8; k++) {
      const u = k / 8, o = f.box, side = f.by.x ? 0 : (o.x1 - o.x0) / 2 + 0.4;
      for (const way of f.by.x ? [1] : [-1, 1]) put(BALL, chain(move((o.x0 + o.x1) / 2 + f.by.x * u + side * way, o.y1 - 0.1 + f.by.y * u, f.by.x ? o.z1 + 0.4 : (o.z0 + o.z1) / 2 + f.by.z * u), scale(0.16)), GOLD, { emit: 0.8, noShadow: true });
    }
  });
  for (const c of level.cannons ?? []) {
    const due = c.every - (((s.tick - (c.after ?? 0)) % c.every) + c.every) % c.every, warm = due < WARNING_TICKS ? 1 - due / WARNING_TICKS : 0;
    const kick = calm ? 0 : Math.max(0, 1 - (c.every - due) / 10) * 0.35;
    put(POST, chain(move(c.x, SEA - 1, c.z), scale(1.5, c.y - SEA + 0.6, 1.5)), ground.side);
    put(BARREL, chain(move(c.x - c.dir * (0.7 + kick), c.y, c.z), turnZ(-c.dir * Math.PI / 2)), INK, { gloss: 1.2 });
    put(BALL, chain(move(c.x - c.dir * (0.7 + kick), c.y, c.z), scale(1.15)), INK, { gloss: 1.2 });
    if (warm) glow(c.x + c.dir * 1.1, c.y, c.z, 0.6 + warm * 1.6, FIRE, warm);
  }
  if (s.status !== 'won') for (const b of s.balls) {
    put(BALL, chain(move(b.x, b.y, b.z), scale(BALL_RADIUS * 2)), BALL_COLOUR, { gloss: 1.5 });
    puff(b.x - Math.sign(b.vx) * 0.5, b.y, b.z, 0.16, WHITE, 0.6);
    puff(b.x - Math.sign(b.vx) * 0.85, b.y, b.z, 0.1, WHITE, 0.4);
  }

  level.buttons.forEach((b, n) => {
    const pair = PAIRS[n % PAIRS.length], on = s.pressed[b.id];
    put(BUTTON_BASE, move(b.x, b.y, b.z), WHITE);
    put(BUTTON_TOP, move(b.x, b.y + (on ? -0.1 : 0.06), b.z), pair.button, { emit: on ? 0.5 : 0, gloss: 0.9 });
    for (const g of level.gates) if (g.button === b.id) {                       // a dotted trail from the button to its gate
      const to = { x: (g.x0 + g.x1) / 2, z: g.z1 + 0.5 }, away = Math.sign(to.x - b.x) || 1;
      for (let i = 0; i < 9; i++) put(BALL, chain(move(mix(b.x + away * 1.2, to.x, i / 8), g.y0 + 0.03, mix(b.z, to.z, i / 8)), scale(0.2, 0.07, 0.2)), on ? pair.gate : WHITE, { emit: on ? 1 : 0, noShadow: true });
    }
  });
  level.spots.forEach((at, i) => {
    const here = i === s.spot;
    put(FLAG, move(at.x, at.y, at.z), here ? GOLD : WHITE, { emit: here ? 0.35 : 0 });
    if (here) glow(at.x, at.y + 0.2, at.z, 1.5, GOLD, 0.3);
  });
  const b = level.beacon;
  put(PEDESTAL, move(b.x, b.y + 0.35, b.z), WHITE, { top: BLUE });
  put(BOWL, move(b.x, b.y + 0.7, b.z), GOLD, { gloss: 1 });
  if (wonTicks > 20) {
    const medal = medalFor(level, s.gen);
    fire(clock, b.x, b.y + 2, b.z, Math.min(2.6, wonTicks * 0.06), !!medal);
    if (medal === 'crown' && wonTicks > 50) crown(clock, b.x, b.y + 6 + Math.max(0, 80 - wonTicks) * 0.12, b.z, 1.5);
  }
  else glow(b.x, b.y + 2, b.z, 1.6 + (calm ? 0 : Math.sin(clock * 3) * 0.3), GOLD, 0.35);
}

export function bodies(s: State, clock: number): void {
  for (const b of s.bodies) body(s, clock, b);
}
export function body(s: State, clock: number, b: Body, alpha = 1): void {
  const bob = b.kind === 'float' && !calm ? Math.sin(clock * 1.6 + b.x) * 0.04 : 0;
  const settling = Math.max(0, b.dropFrom) * Math.max(0, 1 - b.age / 10) ** 2;
  person(clock, b.x, b.y + bob + settling, b.z, 0, b.kind === 'burnt' || (b.kind === 'float' && s.level.world === 'lava') ? tint(colourOf(b.gen), c => mix(c, 0.06, 0.55)) : tint(colourOf(b.gen), c => mix(c, 0.42, 0.35)), { asleep: true, squash: Math.max(0, 0.3 - b.age * 0.02) * Math.cos(b.age * 0.4), alpha });
  if (b.kind === 'stay' && b.age < 60) glow(b.x, b.y + 0.5, b.z, 2, colourOf(b.gen), 0.6 * (1 - b.age / 60));
}

export function player(s: State, clock: number): void {
  const p = s.player!, floor = below(p, solidsOf(s)), moving = Math.hypot(p.vx, p.vz), col = colourOf(s.gen);
  if (floor > -50) put(RING, chain(move(p.x, Math.max(floor, SEA) + 0.04, p.z), scale(0.52)), p.grounded ? WHITE : INK, { alpha: p.grounded ? 0.3 : 0.75, noShadow: true });
  else put(RING, chain(move(p.x, SEA + 0.1, p.z), scale(0.52)), WHITE, { alpha: 0.8, noShadow: true });
  const want = moving > 1 ? Math.atan2(p.vx, p.vz) : 0, speed = moving > 1 ? 0.25 : p.grounded ? 0.05 : 0;
  turn += Math.atan2(Math.sin(want - turn), Math.cos(want - turn)) * speed;
  person(clock, p.x, p.y, p.z, turn, col, { squash: squash + pop * 0.7, walk: p.grounded ? Math.min(1, moving / SPEED) : 0, flame: true });
}

export function party(s: State, clock: number): void {
  const b = s.level.beacon, n = PARTY;
  for (let i = 0; i < n; i++) {
    if (wonTicks <= i * 5) continue;
    const off = i - (n - 1) / 2, hop = calm ? 0 : Math.abs(Math.sin(wonTicks * 0.09 + i * 0.7)) * 0.55;
    person(clock, b.x + off * 0.97, b.y + hop, b.z + 3.2 + Math.abs(off) * 0.16, 0, colourOf(s.gen + i), { squash: hop < 0.06 ? 0.12 : 0 });
  }
}

/** Who or what the camera follows: the person, the flying flame, or the last body. */
function focus(s: State): Vec3 {
  if (s.player) return s.player;
  if (s.flight) {
    const { from, to, t } = s.flight, k = t / 42, e = k * k * (3 - 2 * k);
    return { x: mix(from.x, to.x, e), y: mix(from.y, to.y + 1, e) + Math.sin(k * Math.PI) * 2.2, z: mix(from.z, to.z, e) };
  }
  return s.bodies[s.bodies.length - 1] ?? s.level.spots[s.spot];
}

export function aim(eye: V3, at: V3, speed = 0.09): void {
  const k = snap ? 1 : speed;
  snap = false;
  for (let i = 0; i < 3; i++) { camera.eye[i] = mix(camera.eye[i], eye[i], k); camera.at[i] = mix(camera.at[i], at[i], k); }
}
export const drawBits = (): void => { for (const b of bits) puff(b.x, b.y, b.z, b.size * Math.min(1, b.life * 2), b.col); };

/** Tall, narrow screens see less to each side, so the camera stands further off. */
export const stepBack = (by: number) => (innerWidth < innerHeight * 0.7 ? by : 1);

/** A friend's family, running alongside: faint, and fainter still close by, so they never hide the way. */
function ghosts(g: Ghost, me: Vec3, clock: number): void {
  const s = g.state, b = s.level.beacon;
  const faint = (p: Vec3, most: number) => most * clamp((Math.hypot(p.x - me.x, p.y - me.y, p.z - me.z) - 0.6) / 3, 0.3, 1);
  const pale = (gen: number) => tint(colourOf(gen), c => mix(c, 1, 0.45));
  const fallen = (o: Body, k: number) => person(clock, o.x, o.y, o.z, 0, pale(o.gen), { asleep: true, alpha: faint(o, 0.3) * k, noShadow: true });
  for (const o of s.bodies) fallen(o, 1);
  for (const o of g.gone) if (s.tick - o.at < 40) fallen(o.body, 1 - (s.tick - o.at) / 40);
  const p = s.status === 'won' ? { x: b.x + 2.4, y: b.y, z: b.z + 1.2 } : s.player;
  if (p) {
    const { vx, vz } = s.player ?? { vx: 0, vz: 0 }, going = s.status !== 'won' && Math.hypot(vx, vz) > 1, a = faint(p, 0.55);
    person(clock, p.x, p.y, p.z, going ? Math.atan2(vx, vz) : 0, pale(s.gen), { walk: going && s.player!.grounded ? 1 : 0, alpha: a, noShadow: true });
    glow(p.x + 0.5, p.y + 1.25, p.z, 1.1, GOLD, a * 0.7);
  } else if (s.flight) glow(focus(s).x, focus(s).y, focus(s).z, 1.1, GOLD, 0.4);
}

export function drawGame(s: State, clock: number, ghost: Ghost | null = null): void {
  const q = focus(s), b = s.level.beacon;
  if (s.status === 'won') aim([b.x + (calm ? 0 : Math.sin(wonTicks * 0.004) * 5), b.y + 4.2, b.z + 8 + PARTY * 0.75], [b.x, b.y + 1.6, b.z]);
  else { const y = Math.max(s.flight ? q.y - 1 : q.y, SEA); const back = stepBack(1.28); aim([q.x * 0.75, y + 5.8 * back, q.z + 9.6 * back], [q.x * 0.8, y + 1, q.z - 3.6]); }
  scenery(s, clock, q);
  if (s.status === 'won') party(s, clock); else bodies(s, clock);
  if (s.flight) { fire(clock, q.x, q.y, q.z, 0.5); if (s.flight.t % 2 === 0) puff(q.x, q.y - 0.3, q.z, 0.08, GOLD); }
  if (s.player && s.status !== 'won') player(s, clock);
  if (ghost) ghosts(ghost, q, clock);
  drawBits();
  render(lookOf(s.level), [q.x, q.y, q.z - 9], clock);
}

/** The family waiting at the start of a level, behind the title. */
export function drawTitle(s: State, clock: number): void {
  const at = s.level.spots[0], drift = calm ? 0 : Math.sin(clock * 0.25) * 4;
  aim([at.x + 4 + drift, at.y + 6, at.z + 9], [at.x, at.y + 1.2, at.z - 11]);
  scenery(s, clock, { ...at, z: at.z + 1 });
  person(clock, at.x, at.y, at.z - 0.5, 0.35, FAMILY[0], { flame: true });
  for (const [dx, dz, c] of [[-1.5, -1.8, 2], [1.6, -1.6, 5], [2.9, -2.4, 7], [-2.9, -2.6, 8]]) person(clock, at.x + dx, at.y, at.z + dz, -dx * 0.1, FAMILY[c]);
  render(lookOf(s.level), [at.x, at.y, at.z - 9], clock);
}

// ---- The map: a chain of small islands ----
let walker: Vec3 | null = null;
const GREY = hex('#a9b4c4'), DARK = hex('#8793a8');

export interface Isle { open: boolean; done: boolean; world: World; /** Null if finished over the target. Left out in the ending, where every flame is the same. */ medal?: Medal | null; /** The daily island's bowl has its own color each day. */ bowl?: V3 }
/** The chain of islands, each with its beacon, and dots leading to the next. */
export function isles(islands: Isle[], clock: number): void {
  islands.forEach(({ open, done, world, medal, bowl }, i) => {
    const at = islandAt(i), ground = GROUND[world];
    put(ISLE, chain(move(at.x, SEA - 0.4, at.z), scale(2.9, at.y - SEA + 0.4, 2.9)), open ? ground.side : DARK, { top: open ? ground.cap : ground.shut });
    if (open || world !== 'water') grow(world, clock, at.x + (i % 2 ? 1.6 : -1.6), at.y, at.z - 0.5, 0.75);
    put(BOWL, chain(move(at.x, at.y, at.z - 1.1), scale(0.75)), bowl ?? (done && medal !== null ? GOLD : open ? WHITE : GREY), { gloss: 1 });
    if (done) fire(clock, at.x, at.y + 1.1, at.z - 1.1, medal ? 0.95 : medal === null ? 0.6 : 0.8, !!medal);
    if (medal === 'crown') crown(clock, at.x, at.y + 2.75, at.z - 1.1, 0.8);
    if (i === 0) return;
    const from = islandAt(i - 1);
    for (let k = 0; k < 4; k++) { const u = 0.35 + k * 0.1; put(BALL, chain(move(mix(from.x, at.x, u), SEA + 0.1, mix(from.z, at.z, u)), scale(0.42, 0.16, 0.42)), open ? GOLD : GREY, { emit: open ? 0.5 : 0 }); }
  });
}

export function drawMap(islands: Isle[], chosen: number, clock: number): void {
  const to = islandAt(chosen);
  if (snap || !walker) walker = { ...to };
  for (const k of ['x', 'y', 'z'] as const) walker[k] = mix(walker[k], to[k], 0.14);
  const left = Math.hypot(to.x - walker.x, to.z - walker.z), hop = calm ? 0 : Math.abs(Math.sin(left * 0.7)) * 0.9;
  aim([to.x * 0.35, 9.5 * stepBack(1.45), to.z + 13.5 * stepBack(1.45)], [to.x * 0.35, -0.6, to.z - 1.2]);
  const here = islands[chosen].world;
  sea(here, to.z);
  for (let i = 0; i < 12; i++) for (const [dx, dy, r] of PUFFS) {
    const x = (i % 2 ? 1 : -1) * (17 + cycle(i, 7) % 14), s = 2.2;
    put(BALL, chain(move(x + dx * s, 3 + cycle(i, 5) % 6 + dy * s, 4 - i * 8), scale(r * s * 1.5, r * s * 1.15, r * s * 1.2)), cloud(here), { gloss: 0, emit: 0.22, noShadow: true });
  }
  isles(islands, clock);
  // Once every beacon is lit, the family lives here.
  if (islands.every(i => i.done || i.bowl)) islands.forEach((_, i) => {
    if (Math.abs(i - chosen) > 5) return;
    const at = islandAt(i);
    for (const s of [-1, 1]) {
      const n = i * 2 + (s > 0 ? 1 : 0), t = calm ? n : clock * 0.5 + n * 1.7, up = calm ? 0 : Math.max(0, Math.sin(clock * 5 + n * 2.1)) * (Math.sin(clock * 0.4 + n) > 0.3 ? 0.4 : 0);
      person(clock, at.x + s * 1.75 + Math.sin(t) * 0.25, at.y + up, at.z + 0.75 + Math.cos(t) * 0.4, Math.sin(t) * 0.5, FAMILY[(n + 1) % FAMILY.length], { walk: up ? 0 : 0.3 });
    }
  });
  person(clock, walker.x, walker.y + hop, walker.z + 0.7, 0, FAMILY[0], { flame: true });
  if (here === 'ice') snowfall(clock, { x: to.x * 0.5, y: 0, z: to.z + 6 }); else if (here === 'lava') embers(clock, { x: to.x * 0.5, y: 0, z: to.z + 6 });
  render(here === 'ice' ? COLD : here === 'lava' ? HOT : here === 'sky' ? SKY_MORNING : MORNING, [to.x, to.y, to.z - 5], clock);
}
