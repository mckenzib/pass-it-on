// Draws a level and everyone in it. Reads the game state and never changes it.
import { stepHeight, solidsOf } from '../sim/game';
import { BALL_RADIUS, WARNING_TICKS } from '../sim/cannons';
import { CRACK_TICKS, holds, windNow, windSoon } from '../sim/ice';
import { ferryBox } from '../sim/movers';
import { below } from '../sim/physics';
import type { Box, GameEvent, Level, State, Vec3, World } from '../sim/types';
import { BALL, camera, chain, cone, FLOOR, glow, hex, mix, move, norm, puff, put, render, RING, roundBox, scale, tint, turnY, turnZ, type Look, type Mat, type Mesh, type V3 } from './engine';
import { calm, FAMILY, FIRE, fire, GOLD, INK, person, WHITE } from './people';

/** Twelve colours, round and round. */
const colourOf = (gen: number): V3 => FAMILY[gen % FAMILY.length];
const PARTY = 10;
const SEA = -1.2, SPEED = 6.5;
const MORNING: Look = { top: hex('#2f8fe0'), low: hex('#bfe9f5'), fog: hex('#a9dcef'), light: [1.4, 1.22, 0.98], ambient: 0.5, sun: norm([-0.55, 0.85, 0.5]), haze: 0.0075, gloss: 0.55 };
const COLD: Look = { top: hex('#5b93d6'), low: hex('#e6f1fb'), fog: hex('#d3e5f4'), light: [1.18, 1.14, 1.12], ambient: 0.62, sun: norm([-0.55, 0.8, 0.5]), haze: 0.0095, gloss: 0.55 };
const COLD_EVENING: Look = { ...COLD, top: hex('#5a6cc4'), low: hex('#f6d9e4'), fog: hex('#dcd3ea'), light: [1.3, 1.04, 0.98] };
const lookOf = (l: Level): Look => (l.world !== 'ice' ? MORNING : l.time === 'morning' ? COLD : COLD_EVENING);
const SEAS: Record<'water' | 'ice', [V3, V3]> = { water: [hex('#0f7fb5'), hex('#1fb5c9')], ice: [hex('#174f86'), hex('#3d8fb8')] };
const seaOf = (w?: World) => SEAS[w === 'ice' ? 'ice' : 'water'];
const SNOW = hex('#f6faff'), FROST = hex('#9db9ea'), ICE = hex('#7fd2f5'), PINE = hex('#2c8a7c');
const SAND = hex('#f7e3b8'), MINT = hex('#6fdba0'), BLUE = hex('#69c3f0'), CORAL = hex('#ff5f7a');
// Each button matches its gate: the first is red and gold, as the hints say.
const PAIRS: { button: V3; gate: V3 }[] = [{ button: hex('#ff4d5e'), gate: GOLD }, { button: hex('#3f8cff'), gate: hex('#58b4ff') }, { button: hex('#9a4df0'), gate: hex('#c58cff') },
  { button: hex('#1f9e5a'), gate: hex('#7fd88f') }, { button: hex('#ff8a1f'), gate: hex('#ffb36b') }];

const SPIKE = cone(0.2, 0.015, 0.62, 14), TRUNK = cone(0.16, 0.11, 1, 12), BOWL = cone(0.55, 1.05, 0.8, 28), ISLE = cone(1, 0.8, 1, 30);
const BUTTON_TOP = cone(0.95, 0.85, 0.22, 32), BUTTON_BASE = cone(1.2, 1.15, 0.1, 32), FLAG = cone(0.75, 0.68, 0.07, 30);
const PEDESTAL = roundBox(2.6, 0.7, 2.6, 0.22), PREVIEW = roundBox(0.94, 1, 0.94, 0.2);

const POST = cone(0.75, 0.6, 1, 20), BARREL = cone(0.6, 0.42, 1.8, 24);
const MARK = roundBox(1, 0.02, 0.07, 0.009);
const WOOD = hex('#b9743f'), PLANK = hex('#e9a860'), BALL_COLOUR = hex('#e8344a');

// ---- Fixed scenery, worked out once per level ----
interface Part { m: Mesh; at: Mat; side: V3; top: V3; gloss?: number }
interface Block { box: Box; parts: Part[]; fade: number }
interface Stage { floes: Mesh[]; ferries: { deck: Mesh; rail: Mesh }[]; blocks: Block[]; gates: { block: Block; button: string; colour: V3 }[]; spikes: Mat[]; clouds: { x: number; y: number; z: number; s: number }[]; isles: { x: number; z: number; r: number; h: number }[] }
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
  const stage = { floes, ferries, blocks, gates, spikes, clouds, isles };
  stages.set(level, stage);
  return stage;
}

// ---- Things that only matter for looks ----
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; size: number; col: V3 }
let bits: Bit[] = [];
let squash = 0, pop = 0, turn = 0, wonTicks = 0, snap = true;

/** Call when a level starts, so the camera jumps there and old sparks are gone. */
export function resetView(): void { bits = []; squash = 0; pop = 0; turn = 0; wonTicks = 0; snap = true; }

function spray(at: Vec3, n: number, cols: V3[], speed: number, up: number, size: number): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, s = Math.random() * speed;
    bits.push({ x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * s, vy: Math.random() * up, vz: Math.sin(a) * s, life: 1, size: size * (0.5 + Math.random()), col: cols[i % cols.length] });
  }
}

/** Once per game tick, with that tick's events. */
export function tickView(s: State, events: GameEvent[]): void {
  squash *= 0.86; pop *= 0.88;
  for (const b of bits) { b.x += b.vx / 60; b.y += b.vy / 60; b.z += b.vz / 60; b.vy -= 0.15; b.life -= 0.02; }
  bits = bits.filter(b => b.life > 0);
  const left = colourOf(Math.max(0, s.gen - 1));
  for (const e of events) switch (e.type) {
    case 'fire': spray({ ...e, x: e.x - Math.sign(e.x) * 1.2 }, 5, [WHITE], 1.5, 1.5, 0.16); break;
    case 'crack': spray({ ...e, y: e.y + 0.05 }, 6, [WHITE, ICE], 2.5, 1.5, 0.07); break;
    case 'break': spray({ ...e, y: e.y - 0.1 }, 22, [WHITE, ICE], 3.5, 3, 0.15); break;
    case 'jump': squash = -0.28; break;
    case 'land': squash = 0.3; spray({ ...e, y: e.y + 0.05 }, 5, [WHITE], 2.4, 1.2, 0.07); break;
    case 'born': pop = 1; spray({ ...e, y: e.y + 0.4 }, 14, [colourOf(s.gen), WHITE], 3, 4, 0.1); break;
    case 'checkpoint': spray({ ...e, y: e.y + 0.2 }, 14, [GOLD, FIRE], 2, 5, 0.1); break;
    case 'stay': spray({ ...e, y: e.y + 0.5 }, 24, [left, WHITE, GOLD], 4, 5, 0.13); break;
    case 'lost': spray({ ...e, y: e.y + 1 }, 26, e.y < 0 ? [WHITE, BLUE] : [left, WHITE, GOLD], 4, 7, 0.13); break;
  }
  if (s.status === 'won' && ++wonTicks % 14 === 0 && wonTicks < 260) {
    const b = s.level.beacon;
    spray({ x: b.x + Math.random() * 10 - 5, y: b.y + 5, z: b.z + 1 }, 16, FAMILY, 5, 4, 0.15);
  }
}

// ---- Drawing ----
/** Fade whatever stands between the camera and the person being followed. */
function seeThrough(blocks: Block[], q: Vec3): void {
  const a = camera.eye, b: V3 = [q.x, q.y + 0.6, q.z];
  for (const block of blocks) {
    const { box } = block;
    let t0 = 0, t1 = 0.97;
    for (const [i, lo, hi] of [[0, box.x0, box.x1], [1, box.y0, box.y1], [2, box.z0, box.z1]]) {
      const d = b[i] - a[i] || 1e-9, m = (lo - a[i]) / d, n = (hi - a[i]) / d;
      t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n));
    }
    const underfoot = box.y1 <= q.y + 0.1;
    block.fade = mix(block.fade, t0 < t1 && !underfoot ? 0.28 : 1, 0.15);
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
const grow = (cold: boolean, clock: number, x: number, y: number, z: number, s: number) => (cold ? pine(x, y, z, s) : tree(clock, x, y, z, s));

/** Thin ice: whole, shaking with cracks, or gone. */
const CRACKS = [[-0.5, -0.3, 0.5, 0.9], [0.3, 0.4, -0.7, 1.1], [0.55, -0.45, 1.2, 0.7], [-0.25, 0.5, 2.2, 0.8], [0, 0, 0.1, 1.2]], CRACK = roundBox(1, 0.03, 0.06, 0.012);
function thinIce(s: State, stage: Stage): void {
  (s.level.floes ?? []).forEach((f, i) => {
    if (!holds(s, i)) return;
    const [x, y, z] = middle(f), gone = s.floes[i] / CRACK_TICKS, shake = calm ? 0 : Math.sin(s.tick * 2.4) * 0.05 * gone;
    put(stage.floes[i], move(x + shake, y - gone * 0.06, z), hex('#4fa9dd'), { top: tint(ICE, c => mix(c, 1, gone * 0.5)), gloss: 2.2, alpha: 0.88 });
    const half = (f.x1 - f.x0) / 2, n = gone ? 2 + Math.floor(gone * 3.9) : 1;         // one hairline crack gives it away before anyone steps on it
    for (const [cx, cz, a, len] of CRACKS.slice(0, n)) put(CRACK, chain(move(x + shake + cx * half, f.y1 - gone * 0.06 + 0.012, z + cz * half), turnY(a), scale(len, 1, 1)), gone ? hex('#2f6fae') : WHITE, { noShadow: true });
  });
}
/** Streaks of snow, thin as a gust builds and thick while it blows. */
function wind(s: State, clock: number, q: Vec3): void {
  for (const w of s.level.winds ?? []) {
    const { box } = w, power = windNow(s, w) || windSoon(s, w) * 0.4;
    if (!power || box.z0 > q.z + 8 || box.z1 < q.z - 45) continue;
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

const PUFFS = [[0, 0, 1.1], [-1, -0.2, 0.8], [1, -0.25, 0.75], [0.45, 0.35, 0.8], [-0.5, 0.25, 0.7]];
function scenery(s: State, clock: number, q: Vec3): void {
  const { level } = s, stage = stageFor(level), cold = level.world === 'ice', [deep, shallow] = seaOf(level.world);
  seeThrough([...stage.blocks, ...stage.gates.map(g => g.block)], q);
  for (const b of stage.blocks) for (const p of b.parts) put(p.m, p.at, p.side, { top: p.top, alpha: b.fade, gloss: p.gloss });
  for (const g of stage.gates) {
    const [x, y, z] = middle(g.block.box), sink = (s.gateOpen[g.button] ?? 0) * (g.block.box.y1 - g.block.box.y0 + 0.2);
    put(g.block.parts[0].m, move(x, y - sink, z), g.colour, { alpha: g.block.fade });
  }
  put(FLOOR, chain(move(0, SEA, q.z - 60), scale(220, 1, 190)), deep, { top: shallow, sea: true, noShadow: true });
  for (const c of stage.clouds) {
    const x = c.x + (calm ? 0 : Math.sin(clock * 0.1 + c.z) * 2);
    for (const [dx, dy, r] of PUFFS) put(BALL, chain(move(x + dx * c.s, c.y + dy * c.s, c.z), scale(r * c.s * 1.5, r * c.s * 1.15, r * c.s * 1.2)), WHITE, { gloss: 0, emit: 0.22, noShadow: true });
  }
  for (const i of stage.isles) {
    put(ISLE, chain(move(i.x, SEA - 0.4, i.z), scale(i.r, i.h, i.r)), cold ? FROST : SAND, { top: cold ? SNOW : MINT });
    grow(cold, clock, i.x - i.r * 0.3, SEA - 0.4 + i.h, i.z, 1.3);
  }
  for (const [x, y, z, size] of level.trees) if (z < q.z + 4) grow(cold, clock, x, y, z, size);
  for (const at of stage.spikes) put(SPIKE, at, CORAL, { top: WHITE, gloss: 0.9 });

  thinIce(s, stage);
  wind(s, clock, q);
  if (cold) snowfall(clock, q);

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
    put(POST, chain(move(c.x, SEA - 1, c.z), scale(1.5, c.y - SEA + 0.6, 1.5)), cold ? FROST : SAND);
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
  if (wonTicks > 20) fire(clock, b.x, b.y + 2, b.z, Math.min(2.6, wonTicks * 0.06));
  else glow(b.x, b.y + 2, b.z, 1.6 + (calm ? 0 : Math.sin(clock * 3) * 0.3), GOLD, 0.35);
}

function bodies(s: State, clock: number): void {
  for (const b of s.bodies) {
    const bob = b.kind === 'float' && !calm ? Math.sin(clock * 1.6 + b.x) * 0.04 : 0;
    const settling = Math.max(0, b.dropFrom) * Math.max(0, 1 - b.age / 10) ** 2;
    person(clock, b.x, b.y + bob + settling, b.z, 0, tint(colourOf(b.gen), c => mix(c, 0.42, 0.35)), { asleep: true, squash: Math.max(0, 0.3 - b.age * 0.02) * Math.cos(b.age * 0.4) });
    if (b.kind === 'stay' && b.age < 60) glow(b.x, b.y + 0.5, b.z, 2, colourOf(b.gen), 0.6 * (1 - b.age / 60));
  }
}

function player(s: State, clock: number): void {
  const p = s.player!, floor = below(p, solidsOf(s)), moving = Math.hypot(p.vx, p.vz), col = colourOf(s.gen);
  if (floor > -50) put(RING, chain(move(p.x, Math.max(floor, SEA) + 0.04, p.z), scale(0.52)), p.grounded ? WHITE : INK, { alpha: p.grounded ? 0.3 : 0.75, noShadow: true });
  else put(RING, chain(move(p.x, SEA + 0.1, p.z), scale(0.52)), WHITE, { alpha: 0.8, noShadow: true });
  const want = moving > 1 ? Math.atan2(p.vx, p.vz) : 0, speed = moving > 1 ? 0.25 : p.grounded ? 0.05 : 0;
  turn += Math.atan2(Math.sin(want - turn), Math.cos(want - turn)) * speed;
  if (!p.grounded && p.y > SEA + 0.5) put(PREVIEW, move(p.x, stepHeight(s) + 0.5, p.z), tint(col, c => mix(c, 1, 0.45)), { alpha: 0.6, emit: 0.5, noShadow: true });
  person(clock, p.x, p.y, p.z, turn, col, { squash: squash + pop * 0.7, walk: p.grounded ? Math.min(1, moving / SPEED) : 0, flame: true });
}

function party(s: State, clock: number): void {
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

function aim(eye: V3, at: V3): void {
  const k = snap ? 1 : 0.09;
  snap = false;
  for (let i = 0; i < 3; i++) { camera.eye[i] = mix(camera.eye[i], eye[i], k); camera.at[i] = mix(camera.at[i], at[i], k); }
}
const drawBits = (): void => { for (const b of bits) puff(b.x, b.y, b.z, b.size * Math.min(1, b.life * 2), b.col); };

/** Tall, narrow screens see less to each side, so the camera stands further off. */
const stepBack = (by: number) => (innerWidth < innerHeight * 0.7 ? by : 1);

export function drawGame(s: State, clock: number): void {
  const q = focus(s), b = s.level.beacon;
  if (s.status === 'won') aim([b.x + (calm ? 0 : Math.sin(wonTicks * 0.004) * 5), b.y + 4.2, b.z + 8 + PARTY * 0.75], [b.x, b.y + 1.6, b.z]);
  else { const y = Math.max(s.flight ? q.y - 1 : q.y, SEA); const back = stepBack(1.28); aim([q.x * 0.75, y + 5.8 * back, q.z + 9.6 * back], [q.x * 0.8, y + 1, q.z - 3.6]); }
  scenery(s, clock, q);
  if (s.status === 'won') party(s, clock); else bodies(s, clock);
  if (s.flight) { fire(clock, q.x, q.y, q.z, 0.5); if (s.flight.t % 2 === 0) puff(q.x, q.y - 0.3, q.z, 0.08, GOLD); }
  if (s.player && s.status !== 'won') player(s, clock);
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
export const islandAt = (i: number): Vec3 => ({ x: i % 2 ? 4.2 : -4.2, y: 1, z: -i * 8 });
let walker: Vec3 | null = null;
const GREY = hex('#a9b4c4'), DARK = hex('#8793a8');

export function drawMap(islands: { open: boolean; done: boolean; world: World }[], chosen: number, clock: number): void {
  const to = islandAt(chosen);
  if (snap || !walker) walker = { ...to };
  for (const k of ['x', 'y', 'z'] as const) walker[k] = mix(walker[k], to[k], 0.14);
  const left = Math.hypot(to.x - walker.x, to.z - walker.z), hop = calm ? 0 : Math.abs(Math.sin(left * 0.7)) * 0.9;
  aim([to.x * 0.35, 9.5 * stepBack(1.45), to.z + 13.5 * stepBack(1.45)], [to.x * 0.35, -0.6, to.z - 1.2]);
  put(FLOOR, chain(move(0, SEA, to.z - 60), scale(220, 1, 190)), seaOf(islands[chosen].world)[0], { top: seaOf(islands[chosen].world)[1], sea: true, noShadow: true });
  for (let i = 0; i < 12; i++) for (const [dx, dy, r] of PUFFS) {
    const x = (i % 2 ? 1 : -1) * (17 + cycle(i, 7) % 14), s = 2.2;
    put(BALL, chain(move(x + dx * s, 3 + cycle(i, 5) % 6 + dy * s, 4 - i * 8), scale(r * s * 1.5, r * s * 1.15, r * s * 1.2)), WHITE, { gloss: 0, emit: 0.22, noShadow: true });
  }
  islands.forEach(({ open, done, world }, i) => {
    const at = islandAt(i), cold = world === 'ice';
    put(ISLE, chain(move(at.x, SEA - 0.4, at.z), scale(2.9, at.y - SEA + 0.4, 2.9)), open ? (cold ? FROST : SAND) : DARK, { top: cold ? (open ? SNOW : hex('#cfdae8')) : open ? MINT : GREY });
    if (open || cold) grow(cold, clock, at.x + (i % 2 ? 1.6 : -1.6), at.y, at.z - 0.5, 0.75);
    put(BOWL, chain(move(at.x, at.y, at.z - 1.1), scale(0.75)), done ? GOLD : open ? WHITE : GREY, { gloss: 1 });
    if (done) fire(clock, at.x, at.y + 1.1, at.z - 1.1, 0.8);
    if (i === 0) return;
    const from = islandAt(i - 1);
    for (let k = 0; k < 4; k++) { const u = 0.35 + k * 0.1; put(BALL, chain(move(mix(from.x, at.x, u), SEA + 0.1, mix(from.z, at.z, u)), scale(0.42, 0.16, 0.42)), open ? GOLD : GREY, { emit: open ? 0.5 : 0 }); }
  });
  person(clock, walker.x, walker.y + hop, walker.z + 0.7, 0, FAMILY[0], { flame: true });
  if (islands[chosen].world === 'ice') snowfall(clock, { x: to.x * 0.5, y: 0, z: to.z + 6 });
  render(islands[chosen].world === 'ice' ? COLD : MORNING, [to.x, to.y, to.z - 5], clock);
}
