import { beforeEach, describe, expect, test } from 'vitest';
import { layoutFor, TouchPad, type Layout } from '../src/touch';

const still = { x: 0, z: 0, jump: false, step: false };
let pad: TouchPad, at: Layout;
beforeEach(() => { pad = new TouchPad(); at = layoutFor(375, 812); pad.layout = at; });

describe('the thumb stick', () => {
  test('starts wherever the thumb lands on the left, and steers eight ways', () => {
    pad.down(1, 90, 600);
    expect(pad.read()).toEqual(still);
    for (const [dx, dy, x, z] of [[40, 0, 1, 0], [-40, 3, -1, 0], [0, -40, 0, -1], [2, 40, 0, 1], [30, -30, 1, -1], [-30, 28, -1, 1]] as const) {
      pad.move(1, 90 + dx, 600 + dy);
      expect(pad.read()).toMatchObject({ x, z });
    }
    pad.move(1, 94, 603);                       // a resting thumb does not steer
    expect(pad.read()).toEqual(still);
  });

  test('keeps working when the thumb slides over the other half, and stops when it lifts', () => {
    pad.down(1, 150, 600);
    pad.move(1, 320, 600);
    expect(pad.read()).toMatchObject({ x: 1, jump: false, step: false });
    pad.up(1);
    expect(pad.read()).toEqual(still);
  });

  test('follows a thumb that drifts, so turning back is quick', () => {
    pad.down(1, 60, 600);
    pad.move(1, 160, 600);
    pad.move(1, 124, 600);
    expect(pad.read().x).not.toBe(1);
    pad.move(1, 80, 600);
    expect(pad.read().x).toBe(-1);
  });

  test('a second finger on the left changes nothing', () => {
    pad.down(1, 90, 600); pad.move(1, 130, 600);
    pad.down(2, 60, 400); pad.move(2, 10, 400); pad.up(2);
    expect(pad.read().x).toBe(1);
  });
});

describe('the buttons', () => {
  test('jump while steering, held for as long as the finger is down', () => {
    pad.down(1, 90, 600); pad.move(1, 130, 600);
    pad.down(2, at.jump.x, at.jump.y);
    expect(pad.read()).toEqual({ x: 1, z: 0, jump: true, step: false });
    expect(pad.read().jump).toBe(true);
    pad.up(2);
    expect(pad.read()).toEqual({ x: 1, z: 0, jump: false, step: false });
  });

  test('a quick tap between two ticks counts once', () => {
    pad.down(2, at.jump.x, at.jump.y); pad.up(2);
    expect([pad.read().jump, pad.read().jump]).toEqual([true, false]);
    pad.down(3, at.stop.x, at.stop.y); pad.up(3);
    expect([pad.read().step, pad.read().step]).toEqual([true, false]);
  });

  test('missing jump a little still jumps, but stopping costs somebody, so it must be pressed itself', () => {
    pad.down(2, at.jump.x - at.jump.r * 1.4, at.jump.y);
    expect(pad.read()).toMatchObject({ jump: true, step: false });
    pad.up(2);
    pad.read();
    pad.down(3, at.jump.x, (at.jump.y + at.stop.y) / 2);
    expect(pad.read().step).toBe(false);
    pad.up(3);
    pad.down(4, at.jump.x, at.jump.y); pad.read();
    pad.move(4, at.stop.x, at.stop.y);          // sliding from one to the other does not press it
    expect(pad.read().step).toBe(false);
  });
});

describe('letting go', () => {
  test('clear forgets everything, and a late move or lift does no harm', () => {
    pad.down(1, 90, 600); pad.move(1, 130, 600); pad.down(2, at.jump.x, at.jump.y);
    pad.clear();
    expect(pad.read()).toEqual(still);
    pad.move(1, 10, 600); pad.up(1); pad.up(2);
    expect(pad.read()).toEqual(still);
  });

  test('a level starting again drops the buttons but keeps a thumb that is still on the stick', () => {
    pad.down(1, 90, 600); pad.move(1, 130, 600); pad.down(2, at.jump.x, at.jump.y);
    pad.letGoOfButtons();
    expect(pad.read()).toEqual({ x: 1, z: 0, jump: false, step: false });
  });
});

describe('the layout', () => {
  test.each([[320, 568], [375, 812], [812, 375], [568, 320], [1024, 768]])('fits a %i by %i screen', (w, h) => {
    const { jump, stop } = layoutFor(w, h, { right: 20, bottom: 34 });
    for (const b of [jump, stop]) {
      expect(b.r * 2).toBeGreaterThanOrEqual(64);
      expect(b.x + b.r).toBeLessThanOrEqual(w - 20);
      expect(b.y + b.r).toBeLessThanOrEqual(h - 34);
      expect(b.x - b.r).toBeGreaterThan(w / 2);
      expect(b.y - b.r).toBeGreaterThan(70);
    }
    expect(Math.hypot(jump.x - stop.x, jump.y - stop.y)).toBeGreaterThan(jump.r + stop.r + 8);
  });
});
