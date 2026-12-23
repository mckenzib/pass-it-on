# Daily island: build plan

**Goal:** one new short island a day, the same for everyone, opened by beating the game.
**Spec:** [the design](../specs/2026-12-22-daily-island-design.md)

## How it fits together

- `src/daily/sections.ts`: the box. A `Section` has a key, a world, the `needs` it comes in, and `build(z, need)`, which lays it out from z backwards. Every section starts and ends on ground at height 0, so any section can follow any other.
- `src/daily/island.ts`: `dayNumber(date)`, `pickFor(day)`, `assemble(parts, mirrored)`, `islandFor(day)`. No randomness beyond a hash of the day number.
- `tests/daily-solutions.ts`: a scripted way through each section, for each need.
- Saving: `Progress.daily = { day, best, gens, done, resume }`, apart from the sixteen levels.

## Rules to hold

- Targets by weekday, Monday first: 4, 5, 6, 6, 7, 8, 9. Never the same world two days running.
- A scripted player finishes every island for three years on target, and again starting 0.4 s late.
- Every version of every section goes through the slow search for a way across alone. A mirrored island needs no search of its own, because the rules treat left and right alike: a test replays each run with left and right swapped.
- A day never changes once it is near: a section added later has a `from` day.

## Tasks

1. The date, the picker and the assembler, tests first.
2. Twelve sections with ways through: posts, doorkeeper, spikes; runway, thaw, ice gate; air, scales, storm; fire walls, flood, stones.
3. Three years of islands, late starts, mirrors, and the slow search.
4. Saving, tests first: today's best, the count, its own saved place, and finishing after midnight.
5. The island on the map, the card, the win screen, sharing.
6. Look at it in the game and at phone size, with `?day=N` for playing any day on this Mac.
7. **Stop for Ben to play a week.** Then the other sections, a fresh review, and live once he says so.
