# Challenge links: build plan

**Goal:** send a friend a link, and they race your ghost family on the same level.
**Spec:** [the design](../specs/2026-12-22-challenge-links-design.md)

## How it fits together

- `src/challenge.ts`, no drawing: `linkCode(level, run)`, `openCode(hash, levels)`, `Ghost` (their run, kept to the clock of mine), `judge(mine, theirs)`, `challengeText`.
- The link ends `#c=<level>.<run>.<shape of the level>.<checksum>`. The run is the recorder's text, deflated, in letters that are safe in a link. It ends in a letter or number, because some apps drop punctuation from the end of a link.
- The shape covers everything that affects play, and `RULES`, which goes up by one whenever the rules of movement change. A link kept in the tests fails if they change and `RULES` does not.
- `src/main.ts` holds the offer and the race. A race never touches the saved place, and counts for scores only on a level already open.

## Tasks

1. The code in the link, tests first: every level there and back, cut short, changed level, hostile lengths.
2. The ghost and the verdict, tests first.
3. The offer, the race, the counts and the result.
4. Ghosts drawn faintly, fading close by, without shadows or sound.
5. All quick tests, both browser engines compared on every level, a review, then the game itself at both sizes.

Already done with the sky world: sums that come out the same in every browser.
