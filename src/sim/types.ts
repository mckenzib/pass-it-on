export interface Vec3 { x: number; y: number; z: number }
export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
/** Held state. z -1 is away from the camera. The sim finds the rising edges itself. */
export interface Input { x: -1 | 0 | 1; z: -1 | 0 | 1; jump: boolean; step: boolean }

export type BodyKind = 'stay' | 'float' | 'spike' | 'shot' | 'burnt';
/** A body is a solid 0.94 wide and 1 tall; y is its base. `on` is the id of the button it sits on, the ferry it rides, or the side of a scale (`id.a` or `id.b`). */
export interface Body extends Vec3 { gen: number; kind: BodyKind; age: number; dropFrom: number; on: string | null;
  /** Speed along the ground while it glides over ice. */
  glide: { vx: number; vz: number } | null;
  /** Speed up or down while it falls. */
  fall: number | null }

/** A platform that slides out by `by` and back once every `period` ticks. With only y, it is a lift. */
export interface Ferry { id: string; box: Box; by: Vec3; period: number }
/** Fires along x every `every` ticks, starting at `after`. Its balls fly flat and vanish after `range`. */
export interface Cannon extends Vec3 { dir: 1 | -1; every: number; after?: number; speed: number; range: number }

/** Pushes along x at `push` a second, for `on` ticks in every `on + off`. With `off` 0 it never stops. */
export interface Wind { box: Box; push: number; on: number; off: number; after?: number }
/** A flame from (x, y, z), going up or along x, lit for `on` ticks in every `on + off`. With `off` 0 it never goes out. */
export interface Jet { x: number; y: number; z: number; way: 'up' | 1 | -1; reach: number; on: number; off: number; after?: number }
/** Lava that floods an area: from the bottom of the box up to its top and back, every `period` ticks. */
export interface Tide { box: Box; period: number; after?: number }
/** Air that lifts sleepers from the bottom of the box up to its top and back, every `period` ticks. Its bottom is the ground there, or where bodies float. */
export interface Draft { box: Box; period: number; after?: number }
/** Strikes whoever is highest inside the box, every `every` ticks. It can go to and fro by `by` every `period`. */
export interface Storm { box: Box; every: number; after?: number; by?: Vec3; period?: number }
/** Two platforms on one rope. The side with more people sinks by `step` for each one more, up to `most`, and the other rises as far. */
export interface Scale { id: string; a: Box; b: Box; step: number; most: number }
export type World = 'water' | 'ice' | 'sky' | 'lava';

export interface Level {
  id: number; name: string; time: 'morning' | 'afternoon' | 'sunset' | 'night' | 'storm'; 
  /** The fewest who must stay behind to get from each spot to the next. */
  needs: number[];
  lands: (Box & { side: string; cap: string; ice?: boolean })[]; walls: (Box & { color: string })[]; spikes: Box[];
  buttons: ({ id: string } & Vec3)[]; gates: (Box & { button: string })[];
  spots: Vec3[]; beacon: Vec3; tips: { spot: number; before: string; after: string }[]; trees: [number, number, number, number][];
  ferries?: Ferry[]; cannons?: Cannon[]; winds?: Wind[]; jets?: Jet[]; tides?: Tide[]; drafts?: Draft[]; storms?: Storm[]; scales?: Scale[];
  /** Thin ice: breaks soon after anyone stands on it, and grows back. */
  floes?: Box[];
  world?: World;
}

export type GameEvent = { type: 'jump' | 'land' | 'stay' | 'lost' | 'born' | 'checkpoint' | 'button' | 'gate' | 'refused' | 'won' | 'out' | 'fire' | 'crack' | 'break' | 'gust' | 'burn' | 'flame' | 'tide' | 'rumble' | 'strike' } & Vec3;

export interface Player extends Vec3 { vx: number; vy: number; vz: number; from: number; grounded: boolean }

/** All that is needed to carry on from a checkpoint. */
export interface Place { spot: number; gen: number; tick: number; kept: Body[] }

export interface State {
  level: Level; tick: number;
  /** How many have stayed behind so far, in all. This is the score: fewer is better. */
  gen: number;
  /** When `gen` gets this far, nobody is left in this family. Every checkpoint brings a new one. */
  family: number;
  spot: number; usedHere: number;
  /** The bodies as they were at the last checkpoint. */
  kept: Body[];
  player: Player | null;
  flight: { from: Vec3; to: Vec3; t: number } | null;
  bodies: Body[];
  gateOpen: Record<string, number>;
  balls: (Vec3 & { vx: number; left: number })[];
  /** The ferry carrying the person, kept through a jump until they land somewhere else. */
  riding: string | null;
  /** Ticks since each piece of thin ice was first stood on; 0 is whole. */
  floes: number[];
  /** How far each scale's `b` side is above level. Its `a` side is as far below. */
  tilt: Record<string, number>;
  standingOn: number | null;
  /** Standing on slippery ice. */
  onIce: boolean;
  status: 'play' | 'won' | 'lost';
  // Private bookkeeping for the rules.
  coyote: number;        // ticks left in which a jump still works after leaving the ground
  jumpBuf: number;       // ticks left in which a pressed jump is remembered
  jumpHeld: boolean;     // last tick's jump, to find the rising edge
  stepHeld: boolean;     // last tick's step, to find the rising edge
  onBody: boolean;       // the person is standing on a body
  pressed: Record<string, boolean>; // which buttons are held down
}
