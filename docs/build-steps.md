# Pass It On Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Grow the one-level Pass It On test into a standalone eight-level browser game.

**Architecture:** A pure, deterministic simulation (`src/sim`) knows nothing about drawing, sound or the page. It takes one `Input` per 1/60 s tick and returns events. Rendering, audio and UI read its state. Levels are data files, and each is proven finishable by a scripted solution run in the tests.

**Tech Stack:** TypeScript ~5.8, Vite ^6.2 (as in the arcade lobby), Vitest, WebGL 2. No game libraries.

**Spec:** `docs/design.md` (approved December 12, 2026). **Prototype:** `docs/prototype.html`, the source for feel and look.

**Project folder:** `~/Code/pass-it-on`, a new local Git repository. Nothing is pushed or published.

## Global Constraints

- Standalone: do not touch `~/Code/arcade`. `vite.config.ts` uses `base: './'`, and the game must run inside an iframe.
- No runtime dependencies. No accounts, no network requests, no data collection.
- Keep the prototype's numbers: speed 6.5, gravity 28, jump 11, sea −1.2, player 0.8 × 0.95 × 0.8, body 0.94 × 1 × 0.94, `STEP_UP` 0.9, `KEEP_CLEAR` 1.7, ledge reach 0.25.
- Keep the four fairness rules: jump up through bodies; a step is never too high to reach; a pale block previews the step; no body where the next person appears.
- Keyboard: arrows or WASD, space, X (also E), P, M, R. Never bind Shift: repeated taps trigger Sticky Keys on Windows.
- `src/sim` must not use `Math.random`, `Date`, or the DOM.
- Family size = fewest bodies needed + 3. Score = family left. Time is shown but not scored.
- Current Chrome, Safari, Firefox and Edge, on computers and phones.

## Review Focus

1. Focus is lost while a key is held (common in an iframe): the game pauses and the key does not stay stuck. *(Task 2)*
2. Saved data is blocked or corrupt (private windows, some iframes): the game still plays, starting with level 1 open. *(Task 4)*
3. X is held down or mashed while the flame is flying: only one body is left per press. *(Task 1)*
4. A moving platform carries a body into a wall or a person: nobody is pushed inside something solid. *(Task 8)*
5. A thumb slides off a button, or the phone rotates mid-play: no control stays pressed. *(Task 10)*

## Files

| File | Responsibility |
|---|---|
| `src/sim/types.ts` | Level, state, input and event types |
| `src/sim/physics.ts` | Moving a box through solids |
| `src/sim/game.ts` | Game rules, one tick at a time |
| `src/sim/movers.ts` | Lifts and ferries (Tasks 6, 8) |
| `src/sim/cannons.ts` | Cannons and balls (Task 7) |
| `src/levels/01-first-steps.ts` … `08-the-beacon.ts`, `index.ts` | Level data |
| `src/render/engine.ts`, `people.ts`, `world.ts`, `looks.ts` | WebGL engine, characters, scenery, times of day |
| `src/audio.ts`, `src/input.ts`, `src/touch.ts`, `src/progress.ts` | Sound, keyboard, touch, saving |
| `src/ui/screens.ts`, `src/ui/map.ts`, `src/main.ts` | Panels and HUD, level map, game loop |
| `tests/pilot.ts`, `tests/solutions.ts` | Scripted player and one solution per level |

---

### Task 1: Project and game rules

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `src/sim/{types,physics,game}.ts`, `docs/` (spec, this plan, prototype). Test `tests/{physics,game}.test.ts`.

**Interfaces (produces):**

```ts
export interface Vec3 { x: number; y: number; z: number }
export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
export interface Input { x: -1|0|1; z: -1|0|1; jump: boolean; step: boolean }   // held state; z −1 is away from the camera
export type BodyKind = 'stay' | 'float' | 'spike' | 'shot';
export interface Body extends Vec3 { gen: number; kind: BodyKind; age: number; dropFrom: number; on: string | null }
export interface Level {
  id: number; name: string; time: 'morning'|'afternoon'|'sunset'|'night'; minBodies: number; target: number;
  lands: (Box & { side: string; cap: string })[]; walls: (Box & { color: string })[]; spikes: Box[];
  buttons: ({ id: string } & Vec3)[]; gates: (Box & { button: string })[];
  spots: Vec3[]; beacon: Vec3; tips: { spot: number; before: string; after: string }[]; trees: [number, number, number, number][];
}
export type GameEvent = { type: 'jump'|'land'|'stay'|'lost'|'born'|'checkpoint'|'button'|'gate'|'refused'|'won'|'out' } & Vec3;
export interface Player extends Vec3 { vx: number; vy: number; vz: number; from: number; grounded: boolean }
export interface State { level: Level; tick: number; gen: number; family: number; spot: number; usedHere: number; player: Player | null;
  flight: { from: Vec3; to: Vec3; t: number } | null; bodies: Body[]; gateOpen: Record<string, number>; status: 'play'|'won'|'lost' }
export function createGame(level: Level): State;                 // family = minBodies + 3
export function step(s: State, input: Input): GameEvent[];        // advances exactly one tick
export function stepHeight(s: State): number;                     // where X would leave a body now
```

- [ ] **Step 1: Set up.** `npm create vite` is not needed; write the config by hand. Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`). Run `npm install` and `git init`.
- [ ] **Step 2: Write failing tests** using small levels defined in the test file:

```ts
test('jump peaks near 2.07', …)                     // peak height between 2.0 and 2.1 at 60 ticks a second, as in the prototype
test('you can jump up through a body and land on it', …)  // Ben's trap: bodies at y 0, 1.45 and 3; from the lowest, peak ≥ 2.9
test('a step is never left more than 0.9 above take-off', …) // press step at the top of a jump: body.y === 0.9
test('stepping above a button drops onto it and opens its gate', …)
test('drowning leaves a floating body', …)           // kind 'float', y === -1.3
test('spikes leave a body on the spikes', …)         // kind 'spike'
test('no step within 1.7 of the spot', …)            // 'refused' event, gen unchanged
test('holding step leaves one body per press', …)    // hold 300 ticks, including the flight: gen === 1
test('running out ends the level', …)                // gen === family → status 'lost'
test('same inputs give the same state', …)           // two 600-tick runs are deep-equal
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, modules missing.
- [ ] **Step 4: Implement** by porting `slide`, `ledge`, `below`, `stepY`, `leave`, `born` and `update` from the prototype, passing `State` instead of using globals. Flight lasts 42 ticks. Coyote time is 7 ticks and the jump buffer is 8.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. **Step 6:** Commit `feat: game rules for Pass It On`.

### Task 2: See it and play it

**Files:** Create `index.html`, `src/render/{engine,people,world}.ts`, `src/{audio,input,main}.ts`, `src/ui/screens.ts`, `src/levels/index.ts` (with the prototype level as level 0). Test `tests/input.test.ts`.

**Interfaces:** Consumes `State`, `step`, `GameEvent`. Produces:

```ts
export class Keyboard { read(): Input; clear(): void; attach(target: EventTarget, on: { pause(): void; mute(): void; restart(): void; confirm(): void }): void }
export function drawGame(s: State, clock: number): void;
export function play(e: GameEvent): void; export function setMuted(m: boolean): void;
export const screens: { title(): void; pause(): void; lost(): void; won(left: number, target: number, ticks: number): void; hide(): void; hud(s: State): void; hint(text: string): void };
```

- [ ] **Step 1: Failing tests:** held keys give the right `Input`; opposite keys cancel to 0; `blur` clears keys and calls `pause`; keys with Cmd, Ctrl or Alt are ignored; Shift does nothing.
- [ ] **Step 2:** Run, see FAIL. **Step 3:** Port the prototype's engine, people, scenery and sounds. Particles live in `world.ts`, driven by `GameEvent`s.
- [ ] **Step 4:** If WebGL 2 is missing, show "This game needs WebGL 2, and this browser does not have it turned on." If the context is lost, pause and reload the graphics when it returns.
- [ ] **Step 5:** `npm test && npm run build` pass. In the browser, the level plays from start to beacon and matches prototype screenshots, with no console errors, both directly and inside a test iframe.
- [ ] **Step 6:** Commit `feat: rendering, sound and keyboard`.

### Task 3: Levels 1 to 4

**Files:** Create `src/levels/01-first-steps.ts`, `02-pins-and-needles.ts`, `03-hold-the-door.ts`, `04-the-big-wall.ts`; `tests/{pilot,solutions}.ts`, `tests/levels.test.ts`. Remove level 0.

**Interfaces (produces):** `export const LEVELS: Level[]` in order.

```ts
export class Pilot { constructor(level: Level); readonly s: State;
  go(x: number, z: number, o?: { jumpAt?: (p: Player) => boolean; stepAt?: (p: Player) => boolean; maxTicks?: number }): this }  // throws if it times out
export const SOLUTIONS: Record<number, (p: Pilot) => void>;
```

| Level | Layout | `minBodies` |
|---|---|---|
| 1 | 8.5 gap over water, then a 2.9 ledge | 2 |
| 2 | 8.5-long spike bed, then a 14-long bed with one safe island | 3 |
| 3 | Button and gate, then two buttons for two gates, one button on a 2.9 ledge | 4 |
| 4 | 5.2 wall, checkpoint, then a 10-wide gap high above the sea | 3 |

- [ ] **Step 1: Failing tests**, run for every entry in `LEVELS`:

```ts
test.each(LEVELS)('$name can be finished', l => { …; expect(p.s.status).toBe('won'); expect(p.s.family - p.s.gen).toBeGreaterThanOrEqual(l.target) })
test.each(LEVELS)('$name needs its bodies', …)   // walking and jumping straight at the beacon does not win
test.each(LEVELS)('$name is well formed', …)     // 1–2 spots, all on land; gates name real buttons; family is 5–8
```

- [ ] **Step 2:** Run, see FAIL. **Step 3:** Build levels and solutions until they pass. `target` is what the scripted solution leaves.
- [ ] **Step 4:** Add a sloppy-climb test for level 4: 50 seeded runs with step timing varied by up to ±10 ticks and position by ±1.5. All finish the wall within the family size.
- [ ] **Step 5:** Run, see PASS. Commit `feat: levels 1 to 4`.

### Task 4: Map, saving and quick restarts

**Files:** Create `src/progress.ts`, `src/ui/map.ts`; modify `src/main.ts`, `src/ui/screens.ts`. Test `tests/progress.test.ts`.

**Interfaces (produces):**

```ts
export interface Progress { best: Record<number, number>; muted: boolean }
export function loadProgress(store: Storage | null): Progress;                    // key 'pass-it-on-v1'
export function saveResult(p: Progress, level: number, left: number, store: Storage | null): Progress;  // keeps the higher score
export function saveMuted(p: Progress, muted: boolean, store: Storage | null): Progress;
export function isOpen(p: Progress, level: number): boolean;                      // level 1, or the one before is finished
```

- [ ] **Step 1: Failing tests:** best only goes up; finishing level 1 opens level 2; broken JSON, wrong types, and a store that throws on read or write all fall back to a fresh start without an error.
- [ ] **Step 2:** Run, see FAIL. Implement. Run, see PASS.
- [ ] **Step 3: Map:** one small island per level with its name, best score, target and a beacon that is lit once finished. Arrows or a click choose; space starts; locked islands are greyed and say "Finish the one before first."
- [ ] **Step 4: Flow:** title → map → level → result → next level. R or losing restarts that level within half a second. Escape returns to the map.
- [ ] **Step 5:** Check the flow in the browser, then commit `feat: level map and progress`.

### Task 5: Ben plays levels 1 to 4

- [ ] **Step 1:** `npm test && npm run build` pass. Open the game for Ben and say how to play.
- [ ] **Step 2: STOP.** Wait for Ben's feedback. Apply it, and update level data, before starting Task 6.

### Task 6: Linked lifts and level 5, Heavy Company

**Files:** Create `src/sim/movers.ts`, `src/levels/05-heavy-company.ts`; modify `types.ts`, `game.ts`, `world.ts`. Test `tests/movers.test.ts`.

**Interfaces (produces):** `Level.lifts?: { id: string; a: Box; b: Box; travel: number }[]`; `State.offsets: Record<string, Vec3>` (keys `<id>.a`, `<id>.b`); `moveAll(s: State): void`, called first in `step`.

Rule: load is the number of bodies and people resting on a side. Side `a` heads for `clamp(loadB − loadA, −2, 2) / 2 × travel` and `b` for the opposite, at 2.5 units per second. X pressed up to 3 above a platform drops the body onto it, and it then travels with it (`Body.on`).

- [ ] **Step 1: Failing tests:** one body on `a` lowers `a` and raises `b` by half of `travel`; equal loads level out; a standing player and a body both ride without slipping; a body dropped from 2 above lands on the platform.
- [ ] **Step 2:** FAIL → implement → PASS. **Step 3:** Build level 5 (`minBodies` 4: raise one side to a 4-high ledge, then balance a pair to cross) with its solution. Level tests PASS.
- [ ] **Step 4:** Check in the browser. Commit `feat: linked lifts and level 5`.

### Task 7: Cannons and level 6, Cannon Cove

**Files:** Create `src/sim/cannons.ts`, `src/levels/06-cannon-cove.ts`; modify `types.ts`, `game.ts`, `world.ts`. Test `tests/cannons.test.ts`.

**Interfaces (produces):** `Level.cannons?: (Vec3 & { dir: 'x+'|'x-'|'z+'|'z-'; every: number; speed: number; range: number })[]`; `State.balls: (Vec3 & { vx: number; vz: number; left: number })[]`; `moveBalls(s: State): void`.

- [ ] **Step 1: Failing tests:** a ball (radius 0.3) flies flat and vanishes at `range`; a body or wall stops it; hitting a person leaves a `'shot'` body where they stood; no shot can hit anyone within 1.7 of the current spot.
- [ ] **Step 2:** FAIL → implement → PASS. **Step 3:** Build level 6 (`minBodies` 4: a lane down which balls come too fast to walk through, then two crossing lanes) with its solution. Level tests PASS.
- [ ] **Step 4:** Check that balls are easy to see and the muzzle glows 24 ticks before firing. Commit `feat: cannons and level 6`.

### Task 8: Ferries and level 7, The Ferry

**Files:** Modify `movers.ts`, `types.ts`, `world.ts`; create `src/levels/07-the-ferry.ts`. Test `tests/movers.test.ts`.

**Interfaces (produces):** `Level.ferries?: { id: string; box: Box; by: Vec3; period: number }[]`. Offset is `by × (1 − cos(2π·tick/period)) / 2`.

- [ ] **Step 1: Failing tests:** riders travel with a ferry; a body sticking out stops at a solid wall and stays there while the ferry goes on; a person squeezed against a wall slides off and never overlaps anything solid, checked on every tick of 3 full periods.
- [ ] **Step 2:** FAIL → implement → PASS. **Step 3:** Build level 7 (`minBodies` 4: cross on a ferry, then make a body ride one as a moving step to a high ledge) with its solution. Level tests PASS.
- [ ] **Step 4:** Check in the browser. Commit `feat: ferries and level 7`.

### Task 9: Level 8, The Beacon, and the ending

**Files:** Create `src/levels/08-the-beacon.ts`; modify `src/ui/{screens,map}.ts`, `src/render/world.ts`.

- [ ] **Step 1:** Build level 8 (`minBodies` 5) using water, spikes, a button, a lift, a cannon and a ferry, with one checkpoint. Its solution and all level tests PASS.
- [ ] **Step 2:** Ending after level 8: all eight beacons light in turn, the family celebrates, and the screen shows the total family left out of the total target.
- [ ] **Step 3:** Check in the browser. Commit `feat: final level and ending`.

### Task 10: Touch controls

**Files:** Create `src/touch.ts`; modify `index.html`, `src/main.ts`. Test `tests/touch.test.ts`.

**Interfaces (produces):** `export class TouchPad { read(): Input; down(id: number, x: number, y: number, w: number, h: number): void; move(…same): void; up(id: number): void; clear(): void }`

- [ ] **Step 1: Failing tests:** a drag on the left 45% steers in 8 directions past 14 px; Jump and Step work while steering; a finger that slides off a button releases it; `clear()` on rotate, blur or pointer cancel releases everything.
- [ ] **Step 2:** FAIL → implement → PASS. Buttons are at least 64 px, keep clear of the phone's edges, and show only after a touch. Hints say "Step" instead of "X" on touch.
- [ ] **Step 3:** Check at 375 × 812 and 812 × 375. Commit `feat: touch controls`.

### Task 11: Times of day, music and smoothness

**Files:** Create `src/render/looks.ts`; modify `engine.ts`, `world.ts`, `audio.ts`. Test `tests/looks.test.ts`.

- [ ] **Step 1:** Levels 1–2 morning, 3–4 afternoon, 5–6 sunset, 7–8 night. At night the flame lights nearby blocks. Test: every `Level.time` has a look, and levels use the right one.
- [ ] **Step 2:** One quiet looping tune made in code, with a slower version at night. It stops on pause and obeys mute.
- [ ] **Step 3:** Reduced motion turns off camera sway, bobbing and shake. Nothing needed for play is hidden.
- [ ] **Step 4:** If frames average over 20 ms for 2 seconds, lower shadow size from 2048 to 1024, then drawing scale to 1. Never switch back within a level. Test this as a pure function `nextQuality(current: 0|1|2, averageMs: number): 0|1|2`.
- [ ] **Step 5:** Tests PASS. Commit `feat: times of day, music and quality`.

### Task 12: Final play-through

- [ ] **Step 1:** `npm test && npm run build` pass. Play the built version from title to ending, directly and inside an iframe.
- [ ] **Step 2:** Check in Chrome and Safari on this Mac and in an iPhone simulator. State plainly which browsers and real devices were not checked.
- [ ] **Step 3:** Write a short `README.md`: how to run, build, and add a level. Commit `docs: how to run and add levels`.
- [ ] **Step 4:** Hand over to Ben for difficulty feedback. Publishing and adding an arcade cabinet are separate decisions.
