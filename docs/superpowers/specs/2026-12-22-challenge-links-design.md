# Challenge links: design

*December 22, 2026. Approved by Ben, then moved to last, after the new levels and the daily island: rebuilding the fire levels would have broken links already sent.*

## Why

The best way for this game to spread is one person sending it to another. A challenge makes that personal: "I left 9 behind. Can you do better?" The friend sees how it was done, and tries to beat it.

**It works if** a friend who has never played can tap the link and be racing within a few seconds. **It has failed if** links break in messages, or the ghosts get in the way of playing.

## What you'd see

**Sending.** The result panel gets a second button, **Challenge a friend** (or press C). On a phone it opens the usual share sheet. On a computer it copies the link and says "Link copied". The message reads:

> I left 9 behind on Windbreak. Can you leave fewer? (link)

**Opening the link.**

```
         A challenge!
   Windbreak: they left 9 behind.
        Can you leave fewer?
   [ Press space to take it on ]
         [ Not now ]
```

**Playing.** It is the normal level. Your friend's family runs alongside as see-through ghosts, starting when you start. You can't touch them and they can't help or block you. The top of the screen shows `Them: 4` beside your own count.

**Finishing.**

```
          You beat them!
   7 stayed behind. They left 9.
   [ Send yours back ]  [ Try again ]
   [ Watch your run ]   [ Map ]
```

## Rules

- **Fewest left behind wins.** If that ties, the quicker time wins. If both tie, it's a draw.
- **The ghosts keep to the same clock.** Lifts, cannons and flames are where they were for your friend. Pausing pauses the ghosts too. Gates and thin ice answer only to you, so a ghost may pass through a gate that is shut for you.
- **Ghosts stay out of the way.** They are faint, make no sound, and fade further when close to you. Their fallen stay as faint outlines. Families that ran out fade away, as in the replay.
- **If they finish first,** the ghost waits at the beacon.
- **Any level can be a challenge,** even one the friend hasn't opened yet. Finishing it counts for their own scores only if they had already opened that level, so a link never skips them ahead.
- **A challenge never touches a saved place.** A level left part way is still there afterwards. The challenge itself isn't saved: reloading starts it again.
- **Restarting** starts both families again.
- **If the link is damaged, or the level has changed since,** it says so plainly and offers the level or the map. It never shows nonsense.
- **No faked scores:** the score shown comes from playing the run through the game's rules, not from a number in the link.

## Privacy

No accounts, no server and no names. The link holds the level and the buttons pressed, nothing about the person. That part sits after a `#`, which browsers do not send to the website.

## What was measured

| | Length of the run in the link |
|---|---|
| Runs on target, all 12 levels | 220 to 510 characters |
| Five minutes of constant fidgeting on the keys | about 3,200 characters |

- **Limit:** a run over 6,000 characters gets no challenge button, as some apps cut long links.
- **Browsers disagree.** Chrome's and Safari's engines gave different answers for two sums the game uses (`Math.hypot` and `Math.cos`). A run from an iPhone could drift in Chrome. A plain square root gave identical answers in both.

## Ways to build it

1. **Send the buttons pressed, and make every browser do the same sums (my pick).** Short links, true ghosts, and scores that can't be faked. The two sums are replaced inside the game's rules with ones that come out the same everywhere. The change to movement is far too small to feel, but every level is checked again afterwards.
2. **Send where everyone was.** Browser differences stop mattering, but links are many times longer, and a score could be faked.
3. **Keep runs on a server and send a short code.** The neatest links, but it means running and paying for a server, and looking after other people's data.

## The builder's calls

- The link carries a fingerprint of the level, so old links are recognized when a level changes. Links to today's fire levels will stop working when those are rebuilt; that is expected.
- A run begun before the sums change can't be replayed or sent. Play and progress carry on as normal.
- "What's new" gets a line about challenges.
- The two browser engines are compared by script on every level before this goes live, and Firefox is tried if it is available.

## Not included

Names, group challenges, leaderboards, a list of past challenges, turning ghosts off, or challenging with an older run (only the one just finished).
