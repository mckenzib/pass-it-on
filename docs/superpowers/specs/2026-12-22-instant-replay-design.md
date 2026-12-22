# Instant replay: design

*December 22, 2026. Approved by Ben in conversation. First of four additions; see "What comes after".*

## Why

Every fall in this game helps the next person. A replay lets players see that: their whole family's effort, building up into one picture. It is also the groundwork for challenge links.

## What you'd see

After the beacon is lit, the result panel has a **Watch your run** button (or press V).

```
        Passed on!
  13 stayed behind, in 2:04.
     Right on target.
 [ Press space for the next level ]
 [ Watch your run ]
```

1. **The run, sped up,** in the order it happened. Each person draws a glowing trail in their own color.
2. **The final leap** (the last second and a half) at normal speed.
3. **The wide shot:** the camera pulls back to show the whole level, every trail, and everyone who stayed.

Then the result panel comes back.

## Rules

- **Length:** 18 to 38 seconds, at about four times real speed. Very long runs play faster. (Slowed from 15 to 30 seconds after Ben tried it.) Never slower than it was played.
- **Waiting is trimmed:** standing still, and the flame flying back to the start, go by ten times faster than the rest.
- **Every attempt is shown,** because they all count toward the score. When a family runs out, their bodies fade away. The trails they drew since their last checkpoint turn faint; the route that worked stays bright.
- **It covers exactly what the score covers.** Restarting wipes it. Leaving and carrying on from a checkpoint keeps it, even after closing the page. Tries abandoned by leaving count in neither.
- **Skip** at any time with space, Escape or a tap, back to the result.
- **Sound:** the level's music keeps playing. Only stops, falls, checkpoints and the win are heard, never more than about ten a second.
- **Less motion:** if the device asks for it, the camera stays on the wide shot throughout.
- **If a run can't be replayed** (it was begun before this feature, or the level changed since), the button isn't there. Nothing else changes.

## Not included

Saving or sharing replays, video files, replaying older runs from the map, rewinding or changing speed.

## Ways to build it

1. **Record the buttons pressed and play the run through the game's own rules again (chosen).** Small: a few hundred key changes for a run on target. Everything moves exactly as it did. The longest level takes under 0.05 s to work through on Ben's Mac. The cost is that a run only fits the level it was played on, so each run is checked before the button appears.
2. **Record where everyone was, many times a second.** Survives rule changes, but it is far bigger and would need its own drawing for gates, lifts and flames.
3. **Play every generation at once, as ghosts.** Rejected: bodies would be climbed before they arrived, and lifts and flames could not match everyone.

## The builder's calls

- The recording is saved with the carry-on place, so the two can never disagree.
- A saved body that was still gliding or falling must keep moving after a reload, as it does without one. Today it freezes; the replay would then disagree with the game. This gets fixed.
- Nothing is sent anywhere. The recording stays in the player's browser.

## What comes after, agreed with Ben

1. **Challenge links.** A friend races your ghost family. Fewest left behind wins; time breaks ties. The run travels in the link, with no server. Different browsers may round some sums differently, so the ghosts must be tested across browsers.
2. **Sky world and harder fire, together.** The order becomes water, ice, sky (9 to 12), fire (13 to 16). Each world is harder than the last: sky about 10 to 13 people a level, fire about 14 to 20, reusing sky's tricks. The Volcano stays last, so the ending stays. Finished fire levels stay finished.
3. **Daily island,** opened by beating the game: one short level a day, the same for everyone, put together from hand-made sections and checked before it goes in.
