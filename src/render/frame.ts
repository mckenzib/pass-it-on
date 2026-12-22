// Works out where to put the camera so that a whole level fits in the picture.
import type { Vec3 } from '../sim/types';

export interface Shot { eye: Vec3; at: Vec3 }
const EDGE = 0.86;                 // how much of the picture may be used
const cross = (a: Vec3, b: Vec3): Vec3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const unit = (v: Vec3): Vec3 => { const l = Math.hypot(v.x, v.y, v.z); return { x: v.x / l, y: v.y / l, z: v.z / l }; };

/** Where a point lands in the picture: -1 to 1 each way, or null behind the camera. */
export function inShot(p: Vec3, { eye, at }: Shot, fov: number, aspect: number): { x: number; y: number } | null {
  const back = unit({ x: eye.x - at.x, y: eye.y - at.y, z: eye.z - at.z }), right = unit(cross({ x: 0, y: 1, z: 0 }, back)), up = cross(back, right);
  const v = { x: p.x - eye.x, y: p.y - eye.y, z: p.z - eye.z }, far = -dot(v, back), half = Math.tan(fov / 2);
  return far > 0.1 ? { x: dot(v, right) / far / half / aspect, y: dot(v, up) / far / half } : null;
}

/** Levels run away from the camera, so a wide page looks from the side, and a tall one from behind and above. */
export function wideShot(points: Vec3[], fov: number, aspect: number): Shot {
  const mid = (k: keyof Vec3) => (Math.min(...points.map(p => p[k])) + Math.max(...points.map(p => p[k]))) / 2;
  const at = { x: mid('x'), y: mid('y'), z: mid('z') };
  const way = unit(aspect > 1.1 ? { x: 1, y: 0.55, z: 0.28 } : { x: 0.25, y: 1.1, z: 1 });
  const from = (d: number): Shot => ({ at, eye: { x: at.x + way.x * d, y: at.y + way.y * d, z: at.z + way.z * d } });
  const fits = (d: number) => points.every(p => { const q = inShot(p, from(d), fov, aspect); return q && Math.abs(q.x) < EDGE && Math.abs(q.y) < EDGE; });
  let near = 5, far = 400;
  for (let i = 0; i < 30; i++) { const d = (near + far) / 2; if (fits(d)) far = d; else near = d; }
  return from(far);
}
