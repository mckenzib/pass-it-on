# Pass It On: plan for the full game

*First written December 12, 2026. Updated December 22, 2026. All sixteen levels, the ending and the music are built.*

## What it is

You have a family of little block people and one flame. Whenever one of them falls or stops, the body stays behind for the next one to climb on, float on or hide behind. Get the flame to the beacon with as few staying behind as you can.

## Why make it

Ben wants something unique and fun to play on the web, beyond the simple games he already has. The test level showed the idea is cute, fun and quick to understand. It also showed that the game must never trap a player unfairly.

**It works if:**
- A new player gets the idea within a minute, without reading instructions.
- People replay a level to leave one fewer behind.
- When you get stuck, you can see why, and it feels like your choice rather than the game's fault.

**It has failed if** it needs a lot of explaining (as One More Quarter did), makes you replay long stretches, or turns fiddly about exact placement.

## What you'd play

**Sixteen long levels in four worlds** (changed after Ben's first play-test on 2026-12-12: eight short levels felt too short and too easy). Each level is a journey at least as long as the first test course, with several different obstacles and a checkpoint after each.

| World | Levels | Look | Obstacles |
|---|---|---|---|
| Water | 1 to 4 | As it is now: sea, islands, morning to afternoon | Gaps, ledges, spikes, buttons and gates, tall walls, ferries, lifts, cannons |
| Ice | 5 to 8 | Snow, pine trees and a cold sky, morning to afternoon | Slippery ice (a body left while sliding glides on), thin ice that breaks, blizzards that a body shelters you from |
| Sky | 9 to 12 | Islands above a sea of cloud, bright morning to dusk with the first stars | Rising air that lifts sleepers, lightning that strikes whoever is highest, scales that tip while someone awake is aboard, wisps that fade |
| Lava | 13 to 16 | Dark rock and volcanoes in a sea of lava, afternoon to night | Walls of fire that a body plugs, flame throwers that a body shields you from, vents that come and go, roads that flood with lava, rock that crumbles, and the sky's tricks in hotter places |

Water levels: 1 First Steps, 2 Pins and Needles, 3 Hold the Door, 4 The Big Wall. Levels 3 and 4 mix in the most.

Ice levels: 5 Slip and Slide, 6 Thin Ice, 7 Windbreak, 8 The Frozen Peak.

Sky levels: 9 Updraft, 10 Thunderhead, 11 In the Balance, 12 Above the Clouds.

Lava levels: 13 Hot Feet, 14 Crumble, 15 High Tide, 16 The Volcano. Made harder on 2026-12-14 and again on 2026-12-22, after Ben found them easier than the ice. The Volcano then got an eighth section, the summit, needing six people, because Ben wanted the end of the game to be its hardest part.

**How it gets harder:** by asking for more planning, not faster reactions. People needed: water 6, 7, 9, 9; ice 7, 8, 10, 10; sky 10, 11, 12, 13; lava 14, 15, 17, 20. Every sky and lava level can be finished starting 0.4 s late on every timed danger. The details are in `superpowers/specs/2026-12-22-sky-and-fire-design.md`.

**Family size:** every checkpoint brings a fresh family, so a level never has to be done in one go (changed on 2026-12-13 after Ben found starting over frustrating). Each family is the fewest bodies that stretch needs, plus two spare: three to six people.

**Score:** how many stayed behind over the whole level; fewer is better. Each level shows your best and a target to beat. Time is shown but doesn't affect the score. Meeting the target turns the beacon gold, on the map too. Beating it, which near-perfect timing allows on a few levels, adds a crown; the game says nothing about crowns until one is earned.

**Losing:** when a family runs out, a new one sets out from the last checkpoint right away.

**Saving:** the game saves itself at every checkpoint. After a reload, the title offers to carry on from there. It keeps one place, in the level last played.

**Replay:** after finishing a level, "Watch your run" (or V) plays the whole run in 18 to 43 seconds. Everyone leaves a trail in their own color, including the families that ran out, and it ends on a wide shot of the whole level. The details are in `superpowers/specs/2026-12-22-instant-replay-design.md`.

**What's new:** the first time someone who has played before opens a version with news, the title tells them once. After several updates it shows them together, newest first, three at most. New players never see it. Add news to the end of `src/news.ts`, and only for changes a player would notice.

**Level map:** a chain of small islands. Finishing one lights its beacon and opens the next. You can replay any level you've opened.

**Ending:** the lava cools, the beacons light one by one from the Volcano back to First Steps, and everyone who stayed behind wakes and leaps to a party. The last words give the player's own total: "94 stayed behind. Nobody was left behind." It can be skipped, and watched again from the last island on the map. Afterwards the family lives on the islands.

## Rules that stay from the test

- You can jump up through bodies and land on top.
- A step never ends up too high for the next one to reach.
- You can't leave a body where the next one appears.

## Controls

- **Keyboard:** arrow keys or WASD to move, space to jump, X to become a step. R goes back to the last checkpoint with a fresh family; those who already stayed behind still count. P pauses, M mutes. R on the pause screen starts the whole level over.
- **Touch:** a thumb stick on the left, and Jump and Stop buttons on the right, with a pause button that leads to going back to the checkpoint, starting over, the map and sound. Works with the phone held either way.

## Look and sound

Keep the test's look: glossy toy blocks, soft shadows, bright sea and sky. Each world has its own look, and the last lava level is the finale. Sound effects stay, with simple background music added: one tune, dressed differently for the map, each world and the ending. The music (♪ or N) and the game sounds (the speaker or M) have separate switches that never affect each other, and both are remembered. On a phone they are on the pause screen during a level. Anyone whose device asks for less motion gets a calmer version.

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

## What comes next

Agreed with Ben on 2026-12-22, in this order. Each is designed, built and played before the next.

1. **A sky world and harder fire, together:** live since 2026-12-22.
2. **A daily island,** opened by beating the game. Built with twenty-four sections. Ben played the first week and liked it.
3. **Challenge links:** race a friend's ghost family. Fewest left behind wins; time breaks ties. Built, for Ben to try.

## Not included

Online leaderboards, a level editor, multiplayer, Paper Thin, publishing the game, and any change to the arcade. Each can be decided later.

## Left to the builder

Exact level layouts, target scores, the music, and the look of the map, within everything above.
