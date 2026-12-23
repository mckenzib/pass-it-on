import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Keyboard } from '../src/input';

interface Mods { metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean; shiftKey?: boolean; repeat?: boolean }

let target: EventTarget;
let kb: Keyboard;
const on = { pause: vi.fn(), togglePause: vi.fn(), sounds: vi.fn(), music: vi.fn(), restart: vi.fn(), watch: vi.fn(), share: vi.fn(), confirm: vi.fn(), choose: vi.fn(), back: vi.fn() };

function fire(type: 'keydown' | 'keyup', code: string, mods: Mods = {}): Event {
  const e = Object.assign(new Event(type, { cancelable: true }), { code, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, repeat: false }, mods);
  target.dispatchEvent(e);
  return e;
}
const down = (code: string, mods?: Mods) => fire('keydown', code, mods);
const up = (code: string) => fire('keyup', code);

beforeEach(() => {
  target = new EventTarget();
  kb = new Keyboard();
  for (const f of Object.values(on)) f.mockClear();
  kb.attach(target, on);
});

describe('steering', () => {
  test('nothing held gives a still input', () => {
    expect(kb.read()).toEqual({ x: 0, z: 0, jump: false, step: false });
  });

  test('arrows and WASD both steer; up is away from the camera', () => {
    down('ArrowLeft'); down('ArrowUp');
    expect(kb.read()).toMatchObject({ x: -1, z: -1 });
    up('ArrowLeft'); up('ArrowUp');
    down('KeyD'); down('KeyS');
    expect(kb.read()).toMatchObject({ x: 1, z: 1 });
    up('KeyD'); up('KeyS');
    expect(kb.read()).toMatchObject({ x: 0, z: 0 });
  });

  test('opposite keys cancel, even across arrows and letters', () => {
    down('ArrowLeft'); down('ArrowRight');
    down('KeyW'); down('KeyS');
    expect(kb.read()).toMatchObject({ x: 0, z: 0 });
    up('ArrowRight');
    expect(kb.read()).toMatchObject({ x: -1, z: 0 });
    down('KeyD');
    expect(kb.read()).toMatchObject({ x: 0, z: 0 });
  });
});

describe('jump and step', () => {
  test('space is jump while held; X and E are step while held', () => {
    down('Space');
    expect(kb.read().jump).toBe(true);
    expect(kb.read().jump).toBe(true);
    up('Space');
    expect(kb.read().jump).toBe(false);
    down('KeyX');
    expect(kb.read().step).toBe(true);
    up('KeyX');
    down('KeyE');
    expect(kb.read().step).toBe(true);
  });

  test('a tap that goes down and up between two ticks still counts once', () => {
    down('Space'); up('Space');
    expect(kb.read().jump).toBe(true);
    expect(kb.read().jump).toBe(false);
    down('KeyX'); up('KeyX');
    expect(kb.read().step).toBe(true);
    expect(kb.read().step).toBe(false);
  });

  test('a held key repeating does not start another tap', () => {
    down('Space');
    kb.read();
    down('Space', { repeat: true });
    up('Space');
    expect(kb.read().jump).toBe(false);
  });
});

describe('keys that must do nothing', () => {
  test('Shift does nothing, alone or with arrows', () => {
    down('ShiftLeft'); down('ShiftRight', { shiftKey: true });
    expect(kb.read()).toEqual({ x: 0, z: 0, jump: false, step: false });
    expect(Object.values(on).every(f => f.mock.calls.length === 0)).toBe(true);
    down('ArrowRight', { shiftKey: true });
    expect(kb.read().x).toBe(1);
  });

  test('keys with Cmd, Ctrl or Alt are ignored and left to the browser', () => {
    for (const mods of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      const e = down('Space', mods);
      down('KeyR', mods); down('KeyP', mods); down('KeyM', mods); down('ArrowLeft', mods); down('KeyX', mods);
      expect(e.defaultPrevented).toBe(false);
    }
    expect(kb.read()).toEqual({ x: 0, z: 0, jump: false, step: false });
    expect(Object.values(on).every(f => f.mock.calls.length === 0)).toBe(true);
  });
});

describe('commands', () => {
  test('P pauses, M mutes, R restarts, space or Enter confirms', () => {
    down('KeyP'); down('KeyM'); down('KeyR'); down('Space'); down('Enter');
    expect(on.togglePause).toHaveBeenCalledTimes(1);
    expect(on.sounds).toHaveBeenCalledTimes(1);
    down('KeyN');
    expect(on.music).toHaveBeenCalledTimes(1);
    expect(on.restart).toHaveBeenCalledTimes(1);
    expect(on.confirm).toHaveBeenCalledTimes(2);
  });

  test('C shares, but not as part of copying something', () => {
    down('KeyC', { metaKey: true }); down('KeyC', { ctrlKey: true });
    expect(on.share).not.toHaveBeenCalled();
    down('KeyC');
    expect(on.share).toHaveBeenCalledTimes(1);
  });
  test('V watches the run, once per press', () => {
    down('KeyV'); down('KeyV', { repeat: true }); up('KeyV'); down('KeyV', { metaKey: true });
    expect(on.watch).toHaveBeenCalledTimes(1);
  });

  test('arrows and letters also step through the map, once per press, and Escape goes back', () => {
    down('ArrowRight'); down('ArrowRight', { repeat: true }); down('KeyW'); down('ArrowLeft'); down('KeyS');
    expect(on.choose.mock.calls).toEqual([[1], [1], [-1], [-1]]);
    down('Escape');
    expect(on.back).toHaveBeenCalledTimes(1);
  });

  test('holding a command key does not repeat it', () => {
    down('KeyP'); down('KeyP', { repeat: true }); down('KeyP', { repeat: true });
    expect(on.togglePause).toHaveBeenCalledTimes(1);
  });

  test('space and arrows do not scroll the page; letters are left alone', () => {
    expect(down('Space').defaultPrevented).toBe(true);
    expect(down('ArrowDown').defaultPrevented).toBe(true);
    expect(down('KeyF').defaultPrevented).toBe(false);
  });
});

describe('losing focus', () => {
  test('blur pauses and lets go of every key', () => {
    down('ArrowLeft'); down('Space'); down('KeyX');
    target.dispatchEvent(new Event('blur'));
    expect(on.pause).toHaveBeenCalledTimes(1);
    expect(on.togglePause).not.toHaveBeenCalled();       // a second blur must never un-pause
    expect(kb.read()).toEqual({ x: 0, z: 0, jump: false, step: false });
  });

  test('a key released while the window was away does not come back', () => {
    down('ArrowRight');
    target.dispatchEvent(new Event('blur'));
    up('ArrowRight');
    expect(kb.read().x).toBe(0);
  });

  test('clear forgets held keys and pending taps', () => {
    down('ArrowUp'); down('Space'); up('Space');
    kb.clear();
    expect(kb.read()).toEqual({ x: 0, z: 0, jump: false, step: false });
  });
});
