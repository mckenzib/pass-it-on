import { BALL, chain, cone, glow, hex, move, put, roundBox, scale, tint, turnY, turnZ, type V3 } from './engine';

export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const FAMILY_CSS = ['#ff5f6d', '#ff9f43', '#ffd23f', '#5fd068', '#22c3b6', '#3fa7f5', '#7a6cf0', '#c56cf0', '#ff7ac0', '#f4f1ea', '#b98a5e', '#8fa3b8'];
export const FAMILY = FAMILY_CSS.map(hex);
export const WHITE: V3 = [1, 1, 1], INK = hex('#1c1b3a'), FIRE = hex('#ffa02e'), GOLD = hex('#ffd65a');

const BODY = roundBox(0.86, 0.9, 0.86, 0.27, 5), FOOT = roundBox(0.26, 0.2, 0.34, 0.09), STICK = roundBox(0.08, 0.5, 0.08, 0.03);
const LID = roundBox(0.2, 0.045, 0.05, 0.02), MOUTH = roundBox(0.13, 0.05, 0.05, 0.02), PAD = roundBox(0.7, 0.06, 0.7, 0.03);
const DROP = cone(0.49, 0.01, 1, 20), WOOD = hex('#8a5a3a'), CORE = hex('#fff0b0');

export interface Pose { squash?: number; asleep?: boolean; walk?: number; flame?: boolean }

/** One family member, standing on y. `turn` 0 faces the camera. */
export function person(clock: number, x: number, y: number, z: number, turn: number, col: V3, { squash = 0, asleep = false, walk = 0, flame = false }: Pose = {}): void {
  const wide = 1 + squash * 0.6, base = chain(move(x, y, z), turnY(turn), scale(wide, 1 - squash, wide)), swing = Math.sin(clock * 16) * walk;
  const on = (dx: number, dy: number, dz: number) => chain(base, move(dx, dy, dz));
  put(BODY, on(0, 0.53 + Math.abs(swing) * 0.05, 0), col, { gloss: asleep ? 0.25 : 0.9 });
  put(MOUTH, on(0, 0.4, 0.43), INK, { gloss: 0 });
  if (asleep) put(PAD, on(0, 0.975, 0), WHITE, { alpha: 0.55, noShadow: true });
  const blink = Math.sin(clock * 1.1 + x) > 0.992 ? 0.1 : 1;
  for (const s of [-1, 1]) {
    if (asleep) { put(LID, chain(on(s * 0.18, 0.56, 0.43), turnZ(s * -0.18)), INK, { gloss: 0 }); continue; }
    put(FOOT, on(s * 0.2, 0.09 + Math.max(0, swing * s) * 0.16, swing * s * 0.16 + 0.03), tint(col, c => c * 0.6));
    put(BALL, chain(on(s * 0.18, 0.6, 0.4), scale(0.24, 0.3 * blink, 0.13)), WHITE);
    put(BALL, chain(on(s * 0.18, 0.59, 0.455), scale(0.12, 0.17 * blink, 0.07)), INK, { gloss: 1.5 });
  }
  if (flame) {
    const a = chain(on(0.5, 0.75, 0.05), turnZ(-0.2));
    put(STICK, a, WOOD);
    fire(clock, a[12] + a[4] * 0.38, a[13] + a[5] * 0.38, a[14] + a[6] * 0.38, 0.34);
  }
}

/** A flame with a round bottom and a pointed, wavering top. */
export function fire(clock: number, x: number, y: number, z: number, s: number): void {
  const flicker = calm ? 0 : Math.sin(clock * 17) * 0.1, lean = calm ? 0 : Math.sin(clock * 9) * 0.12;
  for (const [w, h, col, emit, forward] of [[0.8, 1.3, FIRE, 1, 0], [0.48, 0.75, CORE, 1.4, 0.36]] as const) {
    const at = move(x, y + s * (w - 0.8) * 0.4, z + s * forward);
    put(BALL, chain(at, scale(s * w)), col, { emit, noShadow: true });
    put(DROP, chain(at, turnZ(lean), move(0, s * w * 0.08, 0), scale(s * w, s * (h + flicker), s * w)), col, { emit, noShadow: true });
  }
  glow(x, y + s * 0.2, z, s * 4, FIRE, 0.45);
}
