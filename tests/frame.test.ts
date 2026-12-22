import { expect, test } from 'vitest';
import { LEVELS } from '../src/levels';
import { fieldOfView } from '../src/render/engine';
import { inShot, wideShot } from '../src/render/frame';

test.each([[1.6], [2.16], [1], [0.46]])('the wide shot fits every level in a page %f times as wide as it is tall', aspect => {
  const fov = fieldOfView(aspect);
  for (const l of LEVELS) {
    const all = [...l.spots, l.beacon], shot = wideShot(all, fov, aspect);
    const at = all.map(p => inShot(p, shot, fov, aspect)!);
    expect(at.every(q => Math.abs(q.x) < 0.93 && Math.abs(q.y) < 0.93)).toBe(true);
    // And fills it, one way or the other.
    expect(Math.max(...at.flatMap(q => [Math.abs(q.x), Math.abs(q.y)]))).toBeGreaterThan(0.8);
  }
});
