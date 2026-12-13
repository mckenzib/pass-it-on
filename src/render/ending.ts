// Draws the ending: the lava cools, the beacons light one by one, and everybody who stayed behind comes to the party.
import { COOL, FINALE, HERO, litAt, PARTY_AT, whereIs } from '../ending';
import type { World } from '../sim/types';
import { BALL, blend, chain, clamp, cone, FLOOR, hex, mix, move, put, render, roundBox, scale, type V3 } from './engine';
import { calm, FAMILY, FIRE, fire, GOLD, person, WHITE } from './people';
import { aim, drawBits, embers, GROUND, HOT_NIGHT, isles, mixed, MORNING, moveBits, PUFFS, SEA, SEAS, spray, stepBack } from './world';

const ease = (u: number): number => { const v = clamp(u); return v * v * (3 - 2 * v); };
const PARTY_ISLE = cone(1, 0.93, 1, 48), BOWL = cone(0.55, 1.05, 0.8, 28), STONE = roundBox(2, 0.5, 2, 0.2);
const ASHES = hex('#0c0b12');

/** Once per tick: sparks as each beacon lights, and fireworks at the end. */
export function tickEnding(t: number, worlds: World[], islandAt: (i: number) => { x: number; y: number; z: number }): void {
  moveBits();
  worlds.forEach((_, i) => { const at = islandAt(i); if (t === litAt(i)) spray({ x: at.x, y: at.y + 1.4, z: at.z - 1.1 }, 26, [GOLD, FIRE, WHITE], 4, 6, 0.15); });
  if (t === FINALE) spray({ ...PARTY_AT, y: PARTY_AT.y + 2 }, 50, [GOLD, FIRE, WHITE], 5, 9, 0.2);
  if (t > FINALE && (t - FINALE) % 20 === 10) {
    const n = (t - FINALE) / 20 | 0, x = Math.sin(n * 2.3) * 9;
    spray({ x, y: 8 + (n % 3) * 1.6, z: PARTY_AT.z - 9 }, 60, [FAMILY[n % FAMILY.length], WHITE, FAMILY[(n + 4) % FAMILY.length]], 11, 9, 0.34);
  }
}

export function drawEnding(t: number, clock: number, worlds: World[]): void {
  const last = litAt(0), first = litAt(worlds.length - 1);
  // The camera goes back along the chain as the beacons light, with the family coming after it.
  const along = clamp((t - first) / (last - first)), end = ease((t - last) / 200), z = mix(-(worlds.length - 1) * 8, 0, along);
  const back = stepBack(1.4), eye: V3 = [0, 9.5 * back, z + 14 * back], at: V3 = [0, -0.4, z - 1.5];
  const far = stepBack(1.7), drift = calm ? 0 : Math.sin(clock * 0.2) * 1.5;
  aim([mix(eye[0], drift, end), mix(eye[1], 7.5 * far, end), mix(eye[2], PARTY_AT.z + 15 * far, end)], [0, mix(at[1], 2.2, end), mix(at[2], PARTY_AT.z - 3, end)]);

  // Lava, then cold rock, then the sea coming in over it as the day breaks.
  const day = ease((t - COOL * 0.7) / (last - COOL)), floor = chain(move(0, SEA, z - 50), scale(220, 1, 190));
  if (t < COOL) put(FLOOR, floor, SEAS.lava[0], { top: SEAS.lava[1], sea: true, emit: mix(1, 0.501, ease(t / COOL)), noShadow: true });
  else { const u = ease((t - COOL) / 200); put(FLOOR, floor, mixed(ASHES, SEAS.water[0], u), { top: mixed(ASHES, SEAS.water[1], u), sea: true, noShadow: true }); }
  if (t < COOL) embers(clock, { x: 0, y: 0, z: z + 6 });

  for (let i = 0; i < 14; i++) for (const [dx, dy, r] of PUFFS) {
    const x = (i % 2 ? 1 : -1) * (19 + (i * 7) % 14), s = 2.3;
    put(BALL, chain(move(x + dx * s, 4 + (i * 5) % 6 + dy * s, 10 - i * 8), scale(r * s * 1.5, r * s * 1.15, r * s * 1.2)), mixed(hex('#b98aa0'), WHITE, day), { gloss: 0, emit: 0.22, noShadow: true });
  }
  isles(worlds.map((world, i) => ({ open: true, done: t >= litAt(i), world })), clock);

  const p = PARTY_AT, ground = GROUND.water;
  put(PARTY_ISLE, chain(move(p.x, SEA - 0.4, p.z), scale(7.6, p.y - SEA + 0.4, 7.6)), ground.side, { top: ground.cap });
  put(STONE, move(p.x, p.y + 0.25, p.z), WHITE);
  put(BOWL, chain(move(p.x, p.y + 0.5, p.z), scale(1.1)), GOLD, { gloss: 1 });
  if (t >= FINALE) { const s = Math.min(1.7, (t - FINALE) * 0.05); fire(clock, p.x, p.y + 1.7, p.z, s); }

  for (let id = 0; id <= HERO; id++) {
    const w = whereIs(id, t), col = FAMILY[(id === HERO ? 0 : id + 1) % FAMILY.length], waking = w.there || w.asleep ? 0 : Math.max(0, 1 - w.since / 20);
    if (w.z > z + 22 && t < last) continue;                        // behind the camera
    const dance = w.there && t >= FINALE && !calm ? Math.abs(Math.sin(clock * 5 + id * 0.9)) * 0.55 : 0;
    const landed = w.there ? Math.max(0, 1 - w.since / 14) * 0.3 : 0;
    person(clock, w.x, w.y + dance, w.z, 0, w.asleep ? col.map(c => mix(c, 0.42, 0.35)) as V3 : col, { asleep: w.asleep, squash: w.flying ? -0.12 : dance > 0 && dance < 0.06 ? 0.12 : landed - waking * 0.3 * Math.cos(w.since * 0.5), flame: id === HERO && t < FINALE });
  }
  drawBits();
  render(blend(HOT_NIGHT, MORNING, day), [0, 1, mix(z - 3, p.z - 2, end)], clock);
}
