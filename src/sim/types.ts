export interface Vec3 { x: number; y: number; z: number }
export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
/** Held state. z -1 is away from the camera. The sim finds the rising edges itself. */
export interface Input { x: -1 | 0 | 1; z: -1 | 0 | 1; jump: boolean; step: boolean }

export type BodyKind = 'stay' | 'float' | 'spike' | 'shot';
/** A body is a solid 0.94 wide and 1 tall; y is its base. `on` is the id of the button it sits on or the ferry it rides. */
export interface Body extends Vec3 { gen: number; kind: BodyKind; age: number; dropFrom: number; on: string | null }

/** A platform that slides out by `by` and back once every `period` ticks. With only y, it is a lift. */
export interface Ferry { id: string; box: Box; by: Vec3; period: number }
/** Fires along x every `every` ticks, starting at `after`. Its balls fly flat and vanish after `range`. */
export interface Cannon extends Vec3 { dir: 1 | -1; every: number; after?: number; speed: number; range: number }

export interface Level {
  id: number; name: string; time: 'morning' | 'afternoon' | 'sunset' | 'night'; minBodies: number; target: number;
  lands: (Box & { side: string; cap: string })[]; walls: (Box & { color: string })[]; spikes: Box[];
  buttons: ({ id: string } & Vec3)[]; gates: (Box & { button: string })[];
  spots: Vec3[]; beacon: Vec3; tips: { spot: number; before: string; after: string }[]; trees: [number, number, number, number][];
  ferries?: Ferry[]; cannons?: Cannon[];
}

export type GameEvent = { type: 'jump' | 'land' | 'stay' | 'lost' | 'born' | 'checkpoint' | 'button' | 'gate' | 'refused' | 'won' | 'out' | 'fire' } & Vec3;

export interface Player extends Vec3 { vx: number; vy: number; vz: number; from: number; grounded: boolean }

export interface State {
  level: Level; tick: number; gen: number; family: number; spot: number; usedHere: number;
  player: Player | null;
  flight: { from: Vec3; to: Vec3; t: number } | null;
  bodies: Body[];
  gateOpen: Record<string, number>;
  balls: (Vec3 & { vx: number; left: number })[];
  /** The ferry carrying the person, kept through a jump until they land somewhere else. */
  riding: string | null;
  status: 'play' | 'won' | 'lost';
  // Private bookkeeping for the rules.
  coyote: number;        // ticks left in which a jump still works after leaving the ground
  jumpBuf: number;       // ticks left in which a pressed jump is remembered
  jumpHeld: boolean;     // last tick's jump, to find the rising edge
  stepHeld: boolean;     // last tick's step, to find the rising edge
  onBody: boolean;       // the person is standing on a body
  pressed: Record<string, boolean>; // which buttons are held down
}
