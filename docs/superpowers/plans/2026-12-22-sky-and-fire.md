# Sky world and harder fire: build plan

> Executed inline with superpowers:executing-plans, on branch `sky-and-fire`. **Spec:** `docs/superpowers/specs/2026-12-22-sky-and-fire-design.md`

**Goal:** four sky levels as 9 to 12, the fire levels moved to 13 to 16 and made harder.

**Rules for every task:** test first; no new dependencies; same sums in every browser (`src/sim` uses no `Math.hypot`, `sin` or `cos`); no section needs more than four; timed dangers pass when started 0.4 s late; water, ice and blizzards unchanged. Nothing is pushed without Ben's yes.

## Tasks

1. **Ground work.** `src/sim/sums.ts`: `length(x, y, z?)`, `wave(turns)` (0 at 0, 1 at half a turn). `World` gains `'sky'`. Fire levels become 13 to 16. Ending has 16 islands. Saves become `layout: 3`: fire scores move up four, keeping their distance from the target; `early: 13` keeps fire open for whoever had it open; `beaten` keeps the ending; a saved place in a fire level is dropped.
2. **Updrafts.** `Level.drafts: Draft[]` = `{ box, period, after? }`. In `src/sim/sky.ts`: `airLevel(s, d)` goes from `box.y0` up to `box.y1` and back; sleepers in the column float at that height, stacked if one lies over another, and carry whoever stands on them. The person is never lifted by the air itself.
3. **Lightning.** `Level.storms: Storm[]` = `{ box, every, after?, by?, period? }`. Strikes whoever is highest inside; a tie goes to the sleeper. `STRIKE_WARNING` 45 ticks. New event `strike`. Never strikes where the next person appears.
4. **Scales.** `Level.scales: Scale[]` = `{ id, a, b, step, most }`. `State.tilt[id]` is how far `b` is above level (`a` is as far below). While someone awake rides either side it goes toward `step` times the difference in people, at most `most`; otherwise it returns to level. Bodies kept at a checkpoint are stored as if level.
5. **Look and sound.** Cloud sea, four skies, drafts, storm clouds and bolts, scales with a wheel and rope, wisps; the tune dressed for the sky.
6. **Four levels**, each with a scripted solution, a late-start run and a search for ways through alone. Targets about 10, 11, 12, 13.
7. **Full checks**, then **stop for Ben to play.**
8. **Fire**, adjusted by what he found: 14, 15, 17, 20 at about.
9. **"What's new"**, full checks, phone size, fresh review, then ask to go live.

## Watch for

- A sleeper left half way up a draft, or on the edge of one.
- A checkpoint reached while a scale is tilted, then the family runs out, or the page is reloaded.
- Struck while riding a lift, a scale or a sleeper in a draft.
- Old saves: layout 1, layout 2, only level 8 finished, everything finished, part way through a fire level.
- A replay of a level with each new trick.
