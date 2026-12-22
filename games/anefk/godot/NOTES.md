# AneFK (Godot remake)

An AFK game: it plays itself, grows while you are away, and is worth coming back to. That must stay true.

## Anemois's wishes (from the first AneFK)

- Clicking stays rewarding for the whole game, through a few big click upgrades. No long upgrade lists to scroll.
- Early helpers never become useless: at milestones a helper "ascends" for a big buff.
- Prestige opens a skill tree: start in the centre, better nodes at the edges, easy to extend.
- Slow, steady pacing. The first version was finished in about an hour, which was too fast.
- Golden orbs that are juicy to click by hand, and seekers that collect ordinary orbs only.
- Buy x10, x100 and max. A clean screen without a cluttered top bar.

## For the director

- **Order 1: done** 2026-12-22. **Order 2: done** 2026-12-23. **Order 3 (the tide): done** on 2026-12-23: the moon as
  the promise, a tree of ten buds, an event in three acts (hold and ebb, low tide, flood).
- `test/run.gd` plays four tides with three builds and prints everything. When the tide goes out at each full moon:

  | build | first | second | third | fourth | light caught by hand early in tide 4 |
  | --- | --- | --- | --- | --- | --- |
  | lantern, looks in now and then | 4 h 43 | 2 h 00 | 2 h 00 | 2 h 43 | 70% |
  | brood, looks in now and then | 4 h 43 | 2 h 40 | 2 h 40 | 2 h 01 | 50% |
  | current, looks in now and then | 4 h 43 | 2 h 00 | 3 h 20 | 4 h 03 | 59% |
  | the same three, never leave | 1 h 57 | 1 h 02 to 1 h 10 | 54 min to 1 h 29 | 1 h 02 to 1 h 40 | 70 to 80% |

- Doubts: for a player who never leaves the builds differ in what happens, hardly in the hand's share. Current is the
  slowest build. The tree costs 19 pearls, a full moon brings 3, so it fills after six or seven tides, and there is
  nothing after it (only four were simulated).
- Never tested: any sound by ear, touch, and the feel of the 1.8 s hold and 5 s event at more than 5 frames a second.
- A pool with everything planted is crowded, and the numbers of a catch are hard to read on the moon.
- For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

## The game now

Hold to gather motes, let go to catch them: more in one catch pay more each. Everything earned makes the light reach
deeper, which opens the next species and the next place. All places earn all the time; only the one in view is drawn.

The Pool has Glim, Frill and the Eddy (brings motes together); the Kelp has Jelly, Star and the Shoal (gathers motes,
also away); the Dark has Ribbon, Ray and the Spark (sweeping wakes extra motes).

**The tide.** From the Dark on a moon waxes above the ladder. Click it (or 4, T) for the reef. When it is full, holding
the button sends the water out: light, creatures, upgrades and wonders go, pearls and the reef stay. At low tide pearls
are planted and taken back for free. Each next moon needs far more light (`TIDE_GROWTH`). Loose pearls give 10% each.

| arm | 1 pearl | 2 pearls | 3 pearls |
| --- | --- | --- | --- |
| lantern | Undertow: the catch runs outward | Afterglow: a catch makes creatures shine | Buoy: gathers alone, tap it |
| brood | Budding: creatures split alone | Swarm: one species has its season | Old shells: last tide's molters give double |
| current | Open floor: starts in the Kelp | Loose wonders: all at every depth | The Guest: sweep along its lamps |

Prepared pools (localhost only, `--query "demo=..."`): `1`, `opening`, `2` (press 2), `3` (press 3), `pool`, `kelp`,
`dark`, `away`, `moon` (full, press 4), `low` (low tide), `second` (some minutes into it), `reef` (all planted).

## Traps

- Pacing is touchy: after any change in `rules/balance.gd` run `kit.py check`, then `test/run.gd -- tune` to see it all
  without failing. All tests take half a minute, nearly all of it the simulated tides.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which
  stops at every moment the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow and the season in it, `rate_of()` and `each()` don't. Golden light paid in seconds of
  `rate()` gets both boosts. A test that changes `planted` must set `pearls` too, loose ones raise all light.
- New things to tap belong in `World.press`, before the hand. With Undertow every tap catches something.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. The sand reads no screen.
- The moon's size and face are in `pool/water.gdshader` and `shore.gdshader`: change both or it jumps.
- Only a place's `surface` reads the screen, the most expensive thing there is. What hardly changes is painted once
  (`scene/still.gd`). `Specks` needs `canvas_item_set_custom_rect`. `fwidth` of a `fract()` draws seams.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it and use `page.mouse`. Hold the tide's button for
  15 s there, the slow renderer needs it. The `.gd.uid` files belong in git.

## Learned from the web

- [Prestige, for and against](https://reddit.birdcat.cafe/r/incremental_games/comments/1itf1er/do_you_prefer_games_with_or_without_prestige):
  good when it makes sense in the world and adds mechanics, bad when short resets for tiny gains are the best play.
- [Free respecs between runs](https://reddit.birdcat.cafe/r/incremental_games/comments/1kruvz0/im_considering_allowing_free_respecs_between_runs):
  they let players try builds and spend everything. Hence replanting for free.
- [Gnorp Apologue, reviews](https://vaporlens.app/app/1473350/the_gnorp_apologue): builds are loved; useless talents,
  scarce points and unexplained mechanics are not. Hence one plain sentence per bud and no weak one.
- [The math of idle games, part III](https://gamedeveloper.com/design/the-math-of-idle-games-part-iii): pearls from
  this tide's light alone, with a small exponent, keep every tide worth playing.
