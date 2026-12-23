import { moveBalls } from './cannons';
import { burns } from './fire';
import { holds, moveBodies, moveFloes, moveWinds, windAt } from './ice';
import { carriers, ferryUnder, levelled, moveFerries } from './movers';
import { below, BODY_HALF, BODY_HEIGHT, GRAVITY, MAX_FALL, PLAYER_HALF, slide, type Solid } from './physics';
import { caughtByAir, moveDrafts, strikes } from './sky';
import { length } from './sums';
import type { Body, BodyKind, GameEvent, Input, Level, Place, State, Vec3 } from './types';

const SPEED = 6.5;
const JUMP = 11;
const GRIP = 0.3, AIR_GRIP = 0.15, ICE_GRIP = 0.035;
const GLIDE_FROM = 1.5;         // moving faster than this on ice, X sends the body gliding
const SEA = -1.2;
const FLOAT_Y = -1.3;           // where a drowned body floats
const KEEP_CLEAR = 1.7;         // no step this close to where the next person appears
const STEP_UP = 0.9;            // the highest a body may sit above where you took off
const FLIGHT_TICKS = 42;
const COYOTE_TICKS = 7;
const JUMP_BUFFER = 8;
const BUTTON_REACH = 1.05;
const GATE_OPEN = 0.035;
const GATE_CLOSE = 0.05;
const GATE_PASSABLE = 0.75;     // a gate stops blocking above this
const BEACON_REACH = 2.3;
const SPIKE_DEPTH = 0.25;       // fall this far below the top of the spikes to be caught
const SPIKE_BODY_SINK = 0.6;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const SPARE = 2;
/** How many set out from a spot: as many as are needed, and a couple to spare. */
export const familySize = (level: Level, spot: number): number => (level.needs[spot] ?? 0) + SPARE;
/** The fewest who can stay behind in the whole level. */
export const targetFor = (level: Level): number => level.needs.reduce((a, b) => a + b, 0);
/** Gold for a finish on target. A crown for a better one, which a few levels allow. */
export type Medal = 'gold' | 'crown';
export const medalFor = (level: Level, behind: number | undefined): Medal | null =>
  behind === undefined || behind > targetFor(level) ? null : behind === targetFor(level) ? 'gold' : 'crown';

export function createGame(level: Level): State {
  const s: State = {
    level, tick: 0, gen: 0, family: familySize(level, 0), spot: 0, usedHere: 0, kept: [],
    player: null, flight: null, bodies: [],
    gateOpen: Object.fromEntries(level.gates.map(g => [g.button, 0])),
    balls: [], riding: null,
    floes: (level.floes ?? []).map(() => 0), standingOn: null, onIce: false,
    tilt: Object.fromEntries((level.scales ?? []).map(w => [w.id, 0])),
    status: 'play',
    coyote: 0, jumpBuf: 0, jumpHeld: false, stepHeld: false, onBody: false,
    pressed: Object.fromEntries(level.buttons.map(b => [b.id, false])),
  };
  born(s, []);
  return s;
}

const copyOf = (b: Body): Body => ({ ...b, glide: b.glide && { ...b.glide } });

/** After the last of a family: another takes up the flame at the last checkpoint. The score and clock carry on. */
export function carryOn(lost: Place & { level: Level }): State {
  const s = createGame(lost.level);
  Object.assign(s, { spot: lost.spot, tick: lost.tick, gen: lost.gen, family: lost.gen + familySize(lost.level, lost.spot), kept: lost.kept, bodies: lost.kept.map(copyOf) });
  born(s, []);
  return s;
}

export const placeOf = (s: State): Place => ({ spot: s.spot, gen: s.gen, tick: s.tick, kept: s.kept.map(copyOf) });

function born(s: State, events: GameEvent[]): void {
  const at = s.level.spots[s.spot];
  s.player = { x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, from: at.y, grounded: true };
  s.coyote = 0;
  s.jumpBuf = 0;
  s.onBody = false;
  s.riding = null;
  s.standingOn = null;
  s.onIce = false;
  events.push({ type: 'born', ...at });
}

/** Everything solid that never moves: land, walls and closed gates. */
function fixedOf(s: State): Solid[] {
  const out: Solid[] = [...s.level.lands, ...s.level.walls];
  for (const g of s.level.gates) if (s.gateOpen[g.button] <= GATE_PASSABLE) out.push(g);
  return out;
}

/** Everything solid right now. Also used to find where a landing shadow goes. */
export function solidsOf(s: State): Solid[] {
  const out = fixedOf(s), rides = carriers(s);
  for (const f of rides) out.push({ ...f.box, ride: f.id });
  (s.level.floes ?? []).forEach((f, i) => { if (holds(s, i)) out.push({ ...f, floe: i }); });
  for (const b of s.bodies) {
    const ride = rides.find(f => f.id === b.on)?.id;
    out.push({ x0: b.x - BODY_HALF, x1: b.x + BODY_HALF, y0: b.y, y1: b.y + BODY_HEIGHT, z0: b.z - BODY_HALF, z1: b.z + BODY_HALF, body: true, ride });
  }
  return out;
}

const overButton = (q: Vec3, b: Vec3) => Math.abs(q.x - b.x) < BUTTON_REACH && Math.abs(q.z - b.z) < BUTTON_REACH;
const onButton = (q: Vec3, b: Vec3) => overButton(q, b) && q.y < b.y + 0.25 && q.y > b.y - 0.5;

function buttonUnder(s: State): ({ id: string } & Vec3) | undefined {
  const p = s.player!;
  return s.level.buttons.find(b => overButton(p, b) && p.y < b.y + 3 && p.y > b.y - 0.1);
}

/** Too close to where the next person appears. */
function nearSpot(s: State, p: Vec3): boolean {
  const at = s.level.spots[s.spot];
  return length(p.x - at.x, p.z - at.z) < KEEP_CLEAR && p.y < at.y + 3;
}

/** Where X would leave a body: always low enough for the next one to reach. */
export function stepHeight(s: State): number {
  const p = s.player;
  if (!p) return s.level.spots[s.spot].y;
  const b = buttonUnder(s);
  if (b) return b.y;
  return Math.max(Math.min(p.y, p.from + STEP_UP), Math.min(below(p, solidsOf(s)), p.y));
}

function leave(s: State, kind: BodyKind, y: number, on: string | null, events: GameEvent[]): void {
  const p = s.player!;
  const body: Body = { x: p.x, y, z: p.z, gen: s.gen, kind, age: 0, dropFrom: p.y - y, on, glide: null, fall: null };
  if (kind === 'stay' && on === null && p.grounded && s.onIce && length(p.vx, p.vz) > GLIDE_FROM) body.glide = { vx: p.vx, vz: p.vz };
  s.bodies.push(body);
  s.usedHere++;
  events.push({ type: kind === 'stay' ? 'stay' : 'lost', x: p.x, y, z: p.z });
  s.gen++;
  s.player = null;
  if (s.gen >= s.family) {
    s.flight = null;
    s.status = 'lost';
    events.push({ type: 'out', x: p.x, y, z: p.z });
  } else {
    const to = s.level.spots[s.spot];
    s.flight = { from: { x: p.x, y: p.y + 1.2, z: p.z }, to: { x: to.x, y: to.y, z: to.z }, t: 0 };
  }
}

function updateButtons(s: State, events: GameEvent[]): void {
  const p = s.player;
  for (const b of s.level.buttons) {
    const now = s.bodies.some(o => onButton(o, b)) || (p !== null && p.grounded && onButton(p, b));
    if (now !== s.pressed[b.id]) { s.pressed[b.id] = now; events.push({ type: 'button', x: b.x, y: b.y, z: b.z }); }
  }
  for (const g of s.level.gates) {
    const before = s.gateOpen[g.button];
    // Several gates may share a button; move each button's value once.
    if (g !== s.level.gates.find(o => o.button === g.button)) continue;
    const after = clamp01(before + (s.pressed[g.button] ? GATE_OPEN : -GATE_CLOSE));
    s.gateOpen[g.button] = after;
    if ((before <= GATE_PASSABLE) !== (after <= GATE_PASSABLE)) {
      events.push({ type: 'gate', x: (g.x0 + g.x1) / 2, y: g.y0, z: (g.z0 + g.z1) / 2 });
    }
  }
}

/** Advances exactly one tick (1/60 s). */
export function step(s: State, input: Input): GameEvent[] {
  const events: GameEvent[] = [];
  const jumpEdge = input.jump && !s.jumpHeld;
  s.jumpHeld = input.jump;
  // Tracked through the flight too: holding X across it does not leave another body,
  // but letting go during it means the next press counts.
  const stepEdge = input.step && !s.stepHeld;
  s.stepHeld = input.step;
  if (jumpEdge) s.jumpBuf = JUMP_BUFFER;
  for (const b of s.bodies) b.age++;
  updateButtons(s, events);
  if (s.status !== 'play') return events;
  s.tick++;
  if (s.level.winds?.length) moveWinds(s, events);
  if (s.level.floes?.length) moveFloes(s, events);
  if (s.bodies.some(b => b.glide || b.fall !== null)) moveBodies(s, solidsOf(s).filter(o => !o.body));
  if (s.level.ferries?.length || s.level.scales?.length) moveFerries(s, fixedOf(s));
  if (s.level.drafts?.length) moveDrafts(s, fixedOf(s));
  if (s.level.cannons?.length && moveBalls(s, solidsOf(s), s.player !== null && nearSpot(s, s.player), events)) {
    leave(s, 'shot', stepHeight(s), ferryUnder(s, s.player!), events);
    return events;
  }

  const burnt = s.level.jets?.length || s.level.tides?.length ? burns(s, solidsOf(s), s.player !== null && nearSpot(s, s.player), events) : null;
  if (burnt) {
    events.push({ type: 'burn', x: s.player!.x, y: s.player!.y, z: s.player!.z });
    Object.assign(s.player!, burnt);
    leave(s, 'burnt', stepHeight(s), ferryUnder(s, s.player!), events);
    return events;
  }

  if (s.level.storms?.length && strikes(s, s.player !== null && nearSpot(s, s.player), events)) {
    leave(s, 'burnt', stepHeight(s), ferryUnder(s, s.player!), events);
    return events;
  }

  if (s.flight) {
    if (++s.flight.t > FLIGHT_TICKS) { s.flight = null; born(s, events); }
    return events;
  }
  const p = s.player!;
  const level = s.level;

  // Steer
  const n = length(input.x, input.z) || 1;
  const grip = !p.grounded ? AIR_GRIP : s.onIce ? ICE_GRIP : GRIP;
  const wind = s.level.winds?.length ? windAt(s, p, solidsOf(s)) : 0;
  p.vx = mix(p.vx, (input.x / n) * SPEED + wind, wind ? Math.max(grip, AIR_GRIP) : grip);
  p.vz = mix(p.vz, (input.z / n) * SPEED, grip);

  const air = level.drafts?.length ? caughtByAir(s, SPEED) : null;
  if (air) { p.vx = air.x * 60; p.vz = air.z * 60; }

  // Jump, with coyote time and a buffered press
  s.coyote = p.grounded ? COYOTE_TICKS : s.coyote - 1;
  if (s.jumpBuf > 0 && s.coyote > 0) {
    p.vy = JUMP; s.coyote = 0; s.jumpBuf = 0;
    events.push({ type: 'jump', x: p.x, y: p.y, z: p.z });
  }
  if (s.jumpBuf > 0) s.jumpBuf--;
  if (!input.jump && p.vy > 4) p.vy *= 0.86;
  p.vy = Math.max(p.vy - GRAVITY / 60, -MAX_FALL);

  // Move
  const wasAir = !p.grounded, fell = p.vy;
  const ground = slide(p, solidsOf(s), 1 / 60);
  s.onBody = ground?.body === true;
  s.standingOn = ground?.floe ?? null;
  s.onIce = ground?.ice === true;
  if (ground) s.riding = ground.ride ?? null;
  if (p.grounded) p.from = p.y;
  if (!p.grounded && !wasAir && p.vy <= 0) p.vy = Math.max(p.vy, -0.5);
  if (p.grounded && wasAir && fell < -3) events.push({ type: 'land', x: p.x, y: p.y, z: p.z });

  // Checkpoints: standing on real ground at or past a later spot
  if (p.grounded && !s.onBody && !s.riding) {
    for (let i = s.spot + 1; i < level.spots.length; i++) {
      const at = level.spots[i];
      if (p.z < at.z + 1.5 && p.y > at.y - 0.3) {
        s.spot = i; s.usedHere = 0; s.family = s.gen + familySize(level, i); s.kept = s.bodies.map(b => copyOf(levelled(s, b)));
        events.push({ type: 'checkpoint', ...at });
      }
    }
  }

  // Step: one body per press
  if (stepEdge) {
    if (nearSpot(s, p)) {
      events.push({ type: 'refused', x: p.x, y: p.y, z: p.z });
    } else {
      const b = buttonUnder(s);
      leave(s, 'stay', stepHeight(s), b ? b.id : ferryUnder(s, p), events);
      return events;
    }
  }

  for (const sp of level.spikes) {
    // Any part of the person counts, so nobody can tiptoe along the rim.
    if (p.x > sp.x0 - PLAYER_HALF && p.x < sp.x1 + PLAYER_HALF && p.z > sp.z0 - PLAYER_HALF && p.z < sp.z1 + PLAYER_HALF && p.y < sp.y1 - SPIKE_DEPTH && p.y > sp.y0) {
      leave(s, 'spike', sp.y1 - SPIKE_BODY_SINK, null, events);
      return events;
    }
  }
  if (p.y < SEA - 0.25) {
    leave(s, 'float', FLOAT_Y, null, events);
    return events;
  }

  const bc = level.beacon;
  if (length(p.x - bc.x, p.z - bc.z) < BEACON_REACH && p.y > bc.y - 0.2) {
    s.status = 'won';
    events.push({ type: 'won', x: p.x, y: p.y, z: p.z });
  }
  return events;
}
