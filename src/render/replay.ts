// Draws a replay: the run going by, everyone's trail, then the whole level at once.
import type { Projector, Trail } from '../replay';
import type { Vec3 } from '../sim/types';
import { clamp, fieldOfView, glow, mix, puff, render, type V3 } from './engine';
import { calm, fire } from './people';
import { aim, bodies, body, colourOf, drawBits, lookOf, party, player, scenery, stepBack } from './world';
import { wideShot } from './frame';

const PULL_BACK = 90, FADE = 40;   // frames
const BRIGHT = 0.85, FAINT = 0.28;
/** Side by side, so people who took the same way can still be told apart. */
const lane = (gen: number): number => ((gen * 2) % 5 - 2) * 0.17;
const v3 = (p: Vec3): V3 => [p.x, p.y, p.z];

function drawTrail(t: Trail, played: number, faint: number, size: number, apart: number): void {
  const col = colourOf(t.gen), alpha = mix(BRIGHT, FAINT, faint), aside = lane(t.gen) * apart;
  for (let i = 0; i < t.points.length && t.ticks[i] <= played; i++) {
    const { x, y, z } = t.points[i];
    puff(x + aside, y + 0.5 + aside * 0.4, z, size, col, alpha);
    if (faint < 1) glow(x + aside, y + 0.5 + aside * 0.4, z, size * 3, col, 0.12 * (1 - faint));
  }
}

export function drawReplay(p: Projector, clock: number): void {
  const { film, state: s } = p, frame = Math.max(0, p.frame), played = film.upTo[frame], q = film.where[frame];
  const { spots, beacon } = s.level, aspect = innerWidth / innerHeight;
  const shot = wideShot([...spots, { ...beacon, y: beacon.y + 4 }], fieldOfView(aspect), aspect);
  const wide = calm ? 1 : clamp((frame - film.action) / PULL_BACK), ease = wide * wide * (3 - 2 * wide), whole = wide > 0;
  const back = stepBack(1.28), eye: V3 = [q.x * 0.6, q.y + 8 * back, q.z + 13 * back], at: V3 = [q.x * 0.7, q.y + 1, q.z - 5];
  aim(eye.map((v, i) => mix(v, v3(shot.eye)[i], ease)) as V3, at.map((v, i) => mix(v, v3(shot.at)[i], ease)) as V3, whole ? 1 : 0.2);

  const centre = whole ? { x: mix(q.x, shot.at.x, ease), y: q.y, z: mix(q.z, shot.at.z, ease) } : q;
  scenery(s, clock, centre, ease);
  bodies(s, clock);
  for (const g of p.gone) if (frame - g.at < FADE) body(s, clock, g.body, 1 - (frame - g.at) / FADE);
  if (s.status === 'won') party(s, clock);
  else if (s.player) player(s, clock);
  if (s.flight) { const { from, to, t } = s.flight, k = t / 42; fire(clock, mix(from.x, to.x, k), mix(from.y, to.y + 1, k) + Math.sin(k * Math.PI) * 2.2, mix(from.z, to.z, k), 0.5); }
  const size = mix(0.12, 0.26, ease);                     // thicker from far away
  for (const t of film.trails) {
    if (t.ticks[0] > played) continue;
    const since = t.faded === null || t.faded > played ? 0 : frame - film.upTo.findIndex(n => n >= t.faded!);
    drawTrail(t, played, clamp(since / FADE), size, 1 + ease * 1.8);
  }
  drawBits();
  const look = lookOf(s.level);
  render({ ...look, haze: look.haze * mix(1, 0.4, ease) }, [centre.x, centre.y, centre.z - 9 * (1 - ease)], clock);
}
