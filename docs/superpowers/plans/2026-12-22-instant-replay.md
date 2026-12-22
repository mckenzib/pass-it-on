# Instant Replay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (Ben prefers everything built inline). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After finishing a level, the player can watch their whole run sped up, with trails, ending on a wide shot.

**Architecture:** `src/run.ts` records inputs as a compact string per family and plays them back through the unchanged `step()`. `src/replay.ts` turns a run into a film: which tick to show on each frame, and the trails. `src/render/replay.ts` draws it, and `main.ts` gains a `replay` mode.

**Tech Stack:** TypeScript 5.8, Vite 6, Vitest 3, WebGL 2. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-22-instant-replay-design.md`

## Global Constraints

- No runtime dependencies. `src/sim` stays free of drawing, storage and the clock.
- No level layout, target or score changes.
- Replay length 15 to 30 seconds; idle ticks go ten times faster; the last 90 ticks play one per frame.
- The button says exactly `Watch your run`; the key is V.
- Storage may be blocked, damaged or from an older version: never throw.
- Work on branch `instant-replay`. Never push without Ben's yes.
- Never commit private details: before pushing, the diff must have no match for an email address or a home folder path.

## Review Focus

- A run left at a checkpoint, reloaded, and finished: the replay covers both sittings. (Task 2)
- A family that runs out before any checkpoint: replay and score still agree. (Task 1)
- A save made before this feature: loads, plays, and simply has no button. (Tasks 1 and 2)
- An hour-long run with dozens of lost families: still 30 seconds, and the trails stay cheap to draw. (Task 3)
- V, R, Escape, a tap, or leaving the tab during a replay: never a stuck screen, and the score is saved once. (Task 5)

---

### Task 1: Record a run and play it back

**Files:** Create `src/run.ts`. Test `tests/run.test.ts`.

**Interfaces:**
- Consumes: `createGame`, `carryOn`, `placeOf`, `step` from `src/sim/game.ts`.
- Produces:
  - `type Run = string[]`: one string of key states per part. A new part starts wherever the game calls `carryOn`.
  - `class Recorder { constructor(run?: Run | null); add(input: Input): void; nextPart(): void; get run(): Run | null }`. `new Recorder()` starts a fresh run; `new Recorder(null)` stays `null` for good (the start is unknown).
  - `unpack(part: string): Input[] | null`, null if damaged.
  - `playRun(level: Level, run: Run, seen?: (s: State, events: GameEvent[], part: number) => void): State | null`. Null if damaged. Between parts it does `s = carryOn({ level, ...placeOf(s) })`.

Format: one character per key state, `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghij[(x + 1) + 3 * (z + 1) + 9 * jump + 18 * step]`, followed by a decimal count when it repeats: `N12O` is twelve ticks of N, then one of O.

- [ ] **Step 1: Write the failing tests**

```ts
const still: Input = { x: 0, z: 0, jump: false, step: false };
test('key states pack small and come back the same', () => {
  const r = new Recorder(), all: Input[] = [];
  for (const x of [-1, 0, 1] as const) for (const z of [-1, 0, 1] as const) for (const jump of [false, true]) for (const step of [false, true]) for (let n = 0; n < 1 + (all.length % 13); n++) all.push({ x, z, jump, step });
  all.forEach(i => r.add(i));
  expect(unpack(r.run![0])).toEqual(all);
  const quiet = new Recorder(); for (let i = 0; i < 600; i++) quiet.add(still);
  expect(quiet.run).toEqual(['E600']);
});
test.each(['7', 'N0', '!', 'N12?', 'N99999999999'])('damaged keys %s are refused', part => { expect(unpack(part)).toBeNull(); });
test('an unknown start stays unknown', () => { const r = new Recorder(null); r.add(still); r.nextPart(); expect(r.run).toBeNull(); });
test.each(LEVELS.map(l => [l.name, l] as const))('%s plays back to the same finish', (_, l) => {
  const p = new Pilot(l), r = new Recorder(); SOLUTIONS[l.id](p); p.inputs.forEach(i => r.add(i));
  expect(playRun(l, r.run!)).toEqual(p.s);
});
test('a family that runs out before a checkpoint is played back too', () => {
  // First Steps: hold z -1 until everyone has walked into the sea, carryOn, then the usual solution.
  // Record both parts with one Recorder, calling nextPart() at the carryOn.
  expect(playRun(l, r.run!)).toMatchObject({ status: 'won', gen: familySize(l, 0) + targetFor(l), tick: s.tick });
});
```
For the last test the solution must run on the carried-on state: `const p = new Pilot(l); Object.assign(p.s, carryOn(lost)); SOLUTIONS[1](p);`.

- [ ] **Step 2:** Run `npx vitest run tests/run.test.ts`. Expected: FAIL, cannot find `../src/run`.
- [ ] **Step 3: Implement `src/run.ts`** to the interfaces above. `add` extends the last character's count rather than storing every tick. `unpack` refuses a count of 0 and any part over 1,000,000 ticks.
- [ ] **Step 4:** Run it again. Expected: PASS.
- [ ] **Step 5: Commit** `feat: record a run and play it back`

### Task 2: Keep the recording with the saved place

**Files:** Modify `src/progress.ts`, `src/main.ts`. Test `tests/progress.test.ts`, `tests/run.test.ts`.

**Interfaces:**
- Consumes: `Run`, `Recorder`, `unpack`, `playRun`.
- Produces: `Resume` gains `run?: Run`. In `main.ts`, `let recorder: Recorder`.

- [ ] **Step 1: Write the failing tests**
  - In `progress.test.ts`: a resume with `run: ['E600', 'B3']` saves and loads unchanged; a resume with no run loads with `run` undefined; `run: ['!']`, `run: 'E6'` and `run: [5]` load with the place kept and `run` undefined.
  - In `progress.test.ts`: a kept body with `glide: { vx: 3, vz: -1 }, fall: 2` loads with the same values; `glide: { vx: 'x' }` or `fall: 'x'` loads as null.
  - In `run.test.ts`: for Hold the Door, play the solution to its second checkpoint; put `placeOf(s)` and the run through `saveResume` and `loadProgress`; continue with `carryOn` and `new Recorder(loaded.run)` plus `nextPart()`; lose one family there; carry on. Then `playRun` gives the same `gen`, `tick`, `spot` and `bodies` as the live game.
- [ ] **Step 2:** Run `npx vitest run tests/progress.test.ts tests/run.test.ts`. Expected: the new tests FAIL (run and glide are dropped).
- [ ] **Step 3: Implement in `progress.ts`.** `resumeFrom` keeps `run` only if it is an array whose every item `unpack`s. `bodyFrom` keeps finite `glide` and `fall`. A saved place from before `layout: 2` in a fire level drops its run along with its bodies.
- [ ] **Step 4: Implement in `main.ts`.**
  - `start()`: a new game gets `new Recorder()`; carrying on gets `new Recorder(place.run ?? null)` then `nextPart()`.
  - `tick()`: read the controls once into `input`; if `game.status === 'play'` before the step, `recorder.add(input)`; then `step(game, input)`.
  - Both `saveResume` calls with a place add `run: recorder.run ?? undefined`. Copy the array, so later ticks cannot change what was saved.
  - The `carryOn` after a family runs out calls `recorder.nextPart()`.
- [ ] **Step 5:** Run `npm run test:quick && npm run build`. Expected: all pass, build clean.
- [ ] **Step 6: Commit** `feat: keep the recording with the saved place`

### Task 3: Turn a run into a film

**Files:** Create `src/replay.ts`. Test `tests/replay.test.ts`.

**Interfaces:**
- Consumes: `playRun`, `unpack`, `Run`.
- Produces:
  - `interface Trail { gen: number; faint: boolean; points: Vec3[]; ticks: number[] }`: `ticks[i]` is when `points[i]` was reached, counted from 1 over all steps played.
  - `interface Film { level: Level; run: Run; trails: Trail[]; upTo: number[]; where: Vec3[]; action: number }`: `upTo[f]` is how many steps have been played by frame `f`; `where[f]` is what the camera follows; the wide shot starts at frame `action`.
  - `filmOf(level: Level, run: Run | null, gen: number, tick: number): Film | null`: null unless the run plays back to a win with that same `gen` and `tick`.
  - `class Projector { constructor(film: Film); state: State; frame: number; gone: { body: Body; at: number }[]; next(): GameEvent[]; get done(): boolean }`: `next()` moves one frame on and returns the events of every step it played.

Pace: a step is idle if nobody is on foot, or the person moved under 0.02 since the step before. Idle steps weigh 0.1, others 1. The last 90 steps get one frame each. The steps before them share `clamp(weight / 6, 600, 1440)` frames in proportion to weight, but never more frames than there are steps. The wide shot adds 240 frames, holding the last step. That gives at most 1770 frames (29.5 s).

Trails: a new trail starts whenever a person appears, including after `carryOn`. Add a point every 0.4 of distance, and always the last position. Trails begun since the last checkpoint are faint if their part ended with the family running out. If there are over 6000 points in all, keep every nth point of each trail (and its last) so the total is at most 6000 plus one per trail.

- [ ] **Step 1: Write the failing tests**

```ts
test.each(LEVELS.map(l => [l.name, l] as const))('%s makes a film of 15 to 30 seconds', (_, l) => {
  const { run, s } = solved(l), film = filmOf(l, run, s.gen, s.tick)!;      // solved() runs the Pilot and records it
  expect(film.upTo.length).toBeGreaterThanOrEqual(900); expect(film.upTo.length).toBeLessThanOrEqual(1800);
  expect(film.upTo.every((n, i) => i === 0 || n >= film.upTo[i - 1])).toBe(true);
  expect(film.trails.every(t => !t.faint)).toBe(true);
  expect(film.trails.map(t => t.gen)).toEqual(Array.from({ length: s.gen + 1 }, (_, i) => i));
});
```
  - The last 90 steps take one frame each: `film.upTo[film.action - 1] - film.upTo[film.action - 91] === 90`.
  - `Projector` run to `done` ends with `state` equal to the live finish, and has returned exactly one `won` event.
  - With a family lost before the first checkpoint, exactly that family's trails are faint, and `gone` holds each of their bodies once.
  - A family lost after a checkpoint leaves trails from before that checkpoint bright.
  - 60 lost families in First Steps (repeat the Task 1 loss) still gives at most 1770 frames and at most 6000 points plus one per trail.
  - `filmOf` is null for: a null run, a damaged run, a run cut short, the wrong `gen`, and a run played on another level.
- [ ] **Step 2:** Run `npx vitest run tests/replay.test.ts`. Expected: FAIL, cannot find `../src/replay`.
- [ ] **Step 3: Implement `src/replay.ts`.** `where` is the person, or the last place one was, averaged over the 20 frames either side so the camera glides.
- [ ] **Step 4:** Run it again. Expected: PASS.
- [ ] **Step 5: Commit** `feat: turn a run into a short film`

### Task 4: Draw it

**Files:** Create `src/render/replay.ts`. Modify `src/render/world.ts`, `src/render/people.ts`.

**Interfaces:**
- Consumes: `Film`, `Projector`; `person`, `glow`, `render`, `aim`, `tickView`, `drawBits`, `colourOf`, `calm`, `stepBack`.
- Produces:
  - `drawReplay(p: Projector, clock: number): void`.
  - `Pose` gains `alpha?: number` (passed to every `put` in `person`).
  - `world.ts` exports `scenery`, `bodies`, `player`, `lookOf` for it. `aim(eye, at, k = 0.09)` takes an optional speed.

- [ ] **Step 1: Implement.**
  - **Following:** eye `(x * 0.6, y + 8, z + 13)`, looking at `(x * 0.7, y + 1, z - 5)`, with `aim` speed 0.2, all times `stepBack(1.28)`.
  - **Wide shot:** from the side, framing first spot to beacon. Work out the distance from the camera's field of view and the page's shape so both ends fit, upright phones included. Ease there over 90 frames. Haze drops to a quarter so the far end stays clear.
  - **Less motion (`calm`):** the wide shot from the first frame.
  - **Trails:** a `glow` at each point reached so far, size 0.35, in the person's color; alpha 0.75, or 0.14 if faint. A family's trails are bright until it runs out, then ease to faint over 40 frames.
  - **Gone bodies:** fade from alpha 1 to 0 over 40 frames.
- [ ] **Step 2:** Run `npm run test:quick && npm run build`. Expected: all pass, build clean. (What it looks like is checked in Task 5, once it can be opened.)
- [ ] **Step 3: Commit** `feat: draw the replay`

### Task 5: The button, the mode and the sounds

**Files:** Modify `src/main.ts`, `src/ui/screens.ts`, `src/input.ts`, `index.html` if the panel needs styling. Test `tests/input.test.ts`.

**Interfaces:**
- Consumes: `filmOf`, `Projector`, `drawReplay`.
- Produces: `Mode` gains `'replay'`; `Do` gains `'watch'`; `KeyboardCommands` gains `watch(): void` (V); `screens.won(...)` takes a final `watch: boolean`.

- [ ] **Step 1: Write the failing test** in `input.test.ts`: pressing `KeyV` calls `watch` once, and not on repeat or with Cmd held.
- [ ] **Step 2:** Run `npx vitest run tests/input.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - On reaching the result, `film = filmOf(game.level, recorder.run, game.gen, game.tick)`; the button shows only if there is a film. Unlike the other extra buttons, it also shows on a computer.
  - `watch` works only in `result` with a film: `resetView()`, new `Projector`, `enter('replay')`.
  - Each tick in `replay`: `next()`, then `tickView`. Of its events only `stay`, `lost`, `checkpoint` and `won` make a sound, at most one every 6 frames, but `won` always.
  - Done, space, Enter, Escape or a tap on the view: `resetView()`, `enter('result')`, show the same panel. R and P do nothing.
  - The heads-up display and touch pads are hidden. The skip line reads `Press space to skip`, through `screens.words([], …)`. The level's own music plays on.
  - Nothing in `replay` touches `progress`.
- [ ] **Step 4:** Run `npm run test:quick && npm run build`. Expected: all pass, build clean.
- [ ] **Step 5: Look at it** in the built-in browser, driving the real game with recorded solutions:
  - First Steps, Windbreak and The Volcano, on a computer-sized and an upright phone-sized page. Take a screenshot mid-run and at the wide shot. Both ends of the level are in the wide shot, and trails are easy to follow.
  - One run with two lost families: bodies fade, trails go faint.
  - Leave at a checkpoint, reload, finish: the replay covers both sittings.
  - V, space, Escape, a tap, and R during a replay. No console errors.
  - The Volcano's wide shot stays at 50 frames a second or better on this Mac.
- [ ] **Step 6: Commit** `feat: watch your run after finishing a level`

### Task 6: Finish

- [ ] **Step 1:** Add the replay to `docs/design.md` (after "Saving") and the agreed next steps to "Order of work".
- [ ] **Step 2:** Run `npm test`. Expected: every tracked test passes.
- [ ] **Step 3:** One fresh whole-branch review; fix what matters, test first.
- [ ] **Step 4:** Commit, let Ben try it on this Mac, and ask before pushing.
