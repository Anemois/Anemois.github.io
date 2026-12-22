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

- **Order 1: done** on 2026-12-22. **Order 2 (one long arc): done** on 2026-12-23, as three places you dive between.
  Checked in the web build: a fresh pool, the first dive through the hole by click, buying there, going back up, a
  version 1 save that loads and stays, the card. `test/run.gd` prints every milestone for two simulated players:

  | player | the Kelp | the Dark | tide possible | longest time without a milestone before the tide |
  | --- | --- | --- | --- | --- |
  | looks in now and then | 18 min | 1 h 48 | 4 h 43 | 40 min, their own time away |
  | never leaves | 18 min | 1 h 03 | 1 h 57 | 9.2 min |

- The ten minutes hold only for the player who never leaves (the test asserts that one). For that player the tide comes
  after two hours, which may be short for "a few hours"; raising `TIDE_NEED` alone opens a gap right before it.
- After the tide only molts are left to want (11 in four hours): order 3 has to come next. `TIDE_NEED` in `balance.gd`
  is where it becomes possible. Nothing in the game mentions it yet.
- Order 4: the hand adds 2.4x what comes in by itself (1.6x before), because Eddy and Spark make long chains easy.
  Moondrops still go to the hand only. Shine and Echo still only add numbers.
- Seen while playing: the numbers of a catch are hard to read on the moon; a catch still counting up follows you
  through a dive; stars sit on top of fronds and each other's arms.
- Never tested: the sound by ear (levels, echoes and the dive are guesses), touch, a real graphics card. The software
  renderer gives 10 frames a second in the Pool and the Kelp, 14 in the Dark.
- For Anemois at the merge: `dev/site/smoke.mjs` ends by clicking the old AneFK's Constellation button (`.af-chart`),
  which is gone with the old card. That check needs new lines; workers may not edit `dev/`.

## The game now

Hold to gather motes, let go to catch them: more in one catch pay more each. Everything earned makes the light reach
deeper, which opens the next species and the next place. All places earn all the time; only the one in view is drawn.

| place | species | wonder (two levels, bought once each) |
| --- | --- | --- |
| The Pool: moon, rocks, a floor that opens during the first 18 minutes | Glim, Frill | Eddy: a whirl brings motes together |
| The Kelp: green and gold fronds in a current, a hole towards the Dark | Jelly, Star | Shoal: fish gather motes, paid by the clock, also away |
| The Dark: no floor, sinking snow, something huge passes now and then | Ribbon, Ray | Spark: sweeping the lantern wakes extra motes |

Dive with the ladder on the right, the hole, keys 1 to 3 or the wheel; dots on the ladder say where something can be
bought. Species molt at 10, 25 and every 25 after. Three hand upgrades, moondrops, hatchlings while away, save version 2.

Prepared pools (localhost only, `--query "demo=..."`): `1` early, `opening` the floor giving way, `2` the Kelp just
opened (press 2), `3` the Dark just opened (press 3), `pool`, `kelp`, `dark` late, `away`.

## Traps

- Pacing is touchy: one changed price moves everything after it. After any change in `rules/balance.gd` run
  `test/run.gd -- tune` (half a second). The prices came from an automatic search that is not in the repo.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock (`main.gd`).
- A new place extends `scene/place.gd` and is listed in `World.make`. Its `surface` is the one pass that reads the
  screen, the most expensive thing there is; `scene/ripples.gdshaderinc` holds the ripples all of them share.
- What hardly changes is painted once and kept (`scene/still.gd`). Repainting it every frame halves the frame rate.
- Godot culls things that only a vertex shader moves: `Specks` needs `canvas_item_set_custom_rect`.
- `fwidth` of a `fract()` draws dotted seams: take it from the value before `fract`.
- The `.gd.uid` files belong in git.

## Learned from the web

- [AbyssRium review](https://toucharcade.com/2016/08/26/abyssrium-review/): people love watching the world itself grow;
  fish that look alike and the same action over and over bore them. Hence places, not more fish, and the wonders.
- [What makes an idle game fun](https://reddit.zackpollard.pro/r/incremental_games/comments/1ko0i7y/what_makes_an_idleincremental_game_actually):
  always show that something new is coming; bigger numbers against the same problem feel dead; a prestige that only adds
  a few percent feels pointless (for order 3).
- [The math of idle games, part III](https://gamedeveloper.com/design/the-math-of-idle-games-part-iii): bumpy progress
  beats a smooth curve; big multipliers at round levels make the bursts.
- [ABZU's director](https://80.lv/articles/interview-with-the-creative-director-of-abzu/): murk, light and colour make
  the mood of a place, simple shapes keep it readable.
