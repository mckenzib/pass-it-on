# Pass It On: plan for the full game

*December 12, 2026. Waiting for Ben's approval. Nothing here is built yet.*

## What it is

You have a family of little block people and one flame. Whenever one of them falls or stops, the body stays behind for the next one to climb on, float on or hide behind. Get the flame to the beacon with as many of the family left as you can.

## Why make it

Ben wants something unique and fun to play on the web, beyond the simple games he already has. The test level showed the idea is cute, fun and quick to understand. It also showed that the game must never trap a player unfairly.

**It works if:**
- A new player gets the idea within a minute, without reading instructions.
- People replay a level to save one more of the family.
- When you get stuck, you can see why, and it feels like your choice rather than the game's fault.

**It has failed if** it needs a lot of explaining (as One More Quarter did), makes you replay long stretches, or turns fiddly about exact placement.

## What you'd play

**Twelve long levels in three worlds** (changed after Ben's first play-test on 2026-12-12: eight short levels felt too short and too easy). Each level is a journey at least as long as the first test course, with several different obstacles and a checkpoint after each.

| World | Levels | Look | Obstacles |
|---|---|---|---|
| Water | 1 to 4 | As it is now: sea, islands, morning to afternoon | Gaps, ledges, spikes, buttons and gates, tall walls, ferries, lifts, cannons |
| Ice | 5 to 8 | Snow, pine trees and a cold sky, morning to afternoon | Slippery ice (a body left while sliding glides on), thin ice that breaks, blizzards that a body shelters you from |
| Lava | 9 to 12 | To be designed | To be designed |

Water levels: 1 First Steps, 2 Pins and Needles, 3 Hold the Door, 4 The Big Wall. Levels 3 and 4 mix in the most.

Ice levels: 5 Slip and Slide, 6 Thin Ice, 7 Windbreak, 8 The Frozen Peak.

**Family size:** each level has its own, usually nine to twelve. It starts as the fewest bodies the level needs, plus three spare, and gets adjusted after play-testing.

**Score:** how many of the family are left. Each level shows your best and a target to beat. Time is shown but doesn't affect the score.

**Losing:** you restart that level only, right away. New family members appear at the last checkpoint reached.

**Level map:** a chain of small islands. Finishing one lights its beacon and opens the next. You can replay any level you've opened.

**Ending:** all twelve beacons light up and the whole family celebrates.

## Rules that stay from the test

- You can jump up through bodies and land on top.
- A step never ends up too high for the next one to reach.
- A pale block shows where your step will go.
- You can't leave a body where the next one appears.

## Controls

- **Keyboard:** arrow keys or WASD to move, space to jump, X to become a step. P pauses, M mutes, R restarts the level.
- **Touch:** a thumb stick on the left, and Jump and Stop buttons on the right, with a pause button that leads to starting over, the map and sound. Works with the phone held either way.

## Look and sound

Keep the test's look: glossy toy blocks, soft shadows, bright sea and sky. Each world has its own look, and the last lava level is the finale. Sound effects stay, with simple background music added. Anyone whose device asks for less motion gets a calmer version.

## Ways to build it

1. **Grow the test into a proper project (my pick).** Keep its graphics and movement, but split the code into parts and store each level as its own file. It keeps the feel you already like, loads fast, and makes levels easy to add. The cost is some tidying up before anything new appears.
2. **Keep adding to the single test file.** Quickest to start, but eight levels in one file would get messy, and fixing one could easily break another.
3. **Rebuild on Three.js, a ready-made 3D library.** Better if we later want detailed imported characters or scenery. This game doesn't need them, and we'd have to recreate the look and feel we already have.

## How it's made (my calls)

- **Standalone:** its own project folder, separate from the arcade. It builds into plain web files that can be hosted anywhere.
- **Arcade later:** it will also work inside a frame, so adding it to the arcade should only mean adding a cabinet that points to its address. That isn't part of this plan.
- **Tools:** TypeScript and Vite, the same as the arcade lobby. No game libraries.
- **Saving:** progress and best scores stay in the player's own browser. No accounts, and no data is collected.
- **Game rules kept separate from drawing,** so a script can play levels without a screen.
- **Automatic checks:** every level has a recorded solution that must still finish after each change, so no level can become impossible unnoticed. The trap Ben found in the test gets its own check.
- **Devices:** current Chrome, Safari, Firefox and Edge, on computers and phones. It should run smoothly on an ordinary recent phone, lowering picture sharpness if needed.

## Order of work

1. **Set up and move over.** The test level plays the same in the new project.
2. **Levels 1 to 4**, the map, scoring and quick restarts. **Ben plays it here**, before any new ideas are added.
3. **The ice world, then the lava world**, each planned with Ben first.
4. **Touch controls**, music, times of day and the ending.
5. **Final play-through** on a computer and a phone, with difficulty adjusted.

## Not included

Online leaderboards, a level editor, multiplayer, Paper Thin, publishing the game, and any change to the arcade. Each can be decided later.

## Left to the builder

Exact level layouts, target scores, the music, and the look of the map, within everything above.
