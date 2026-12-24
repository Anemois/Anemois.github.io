# AneFK (Godot remake)

An AFK game: it plays itself, grows while you are away, and is worth coming back to.
## Anemois's wishes (from the first AneFK)

- Clicking stays rewarding for the whole game, through a few big click upgrades. No long upgrade lists to scroll.
- Early helpers never become useless: at milestones a helper "ascends" for a big buff.
- Prestige opens a skill tree: start in the centre, better nodes at the edges, easy to extend.
- Slow, steady pacing. The first version was finished in about an hour, which was too fast.
- Golden orbs that are juicy to click by hand, and seekers that collect ordinary orbs only.
- Buy x10, x100 and max. A clean screen without a cluttered top bar.

## For the director

**Order 2 (minutes 3 to 20 never sag): built. A player who only watches still waits 6.5 minutes once.** Order 1 was
built the run before and is not reviewed yet. Orders 3 and 4 are open. Five things now wake in the Pool as the light
reaches deeper, each a wish first ("Something stirs at 3.4 m") and each another gesture. See them with `demo=wake1` to 5.

- Longest wait for something new from minute 3 to the Kelp, now and then catching: before 8.9 to 10.6 min on ten seeds,
  now 2.6 to 2.9 on ten (2, 505, 7001, 46368 and 123456 never tuned with). Kelp at 17.5 to 18.4 min. First golden
  light, first leads and the first level of an upgrade count as new, nothing else (`-- news`).
- Weak hand (skill 0.4, ignores half): 3.0 to 3.1 min, Kelp at 21. **Only watching: 6.5 min** between Jelly and Kelp.
  The check lets those two go to 3.45 and 7 min, looser than your line.
- After 160 to 170 s without news the next one comes up before its depth: judge the feel, not only the number.
- Lazy line, a bot in real motes: answering pays 1.7 to 2.5 times a good hand's usual catch when nobody leads, 1.26 to
  1.7 under the Frills. Ignoring never costs, but **holding still beside the Jelly already brings 1.7**: too easy.
- The golden lantern counts "2 of 8" and says "let go"; an empty catch gets a dull ring, a glint and now and then words;
  the tip stands beside the shelf on the stones (at a full pool it covers the lower corner).
- Played in the web build by a scripted hand: star, moon, golden lantern, empty catch, tip. Not: letting go of gold early.
- Order 1's check jumped to 86% for the Stars on 14 returns; on 53 it is 60%, so it now plays four seeds, same limits. The
  suite was run in two parts this time, not in one go. "Hatch what wriggles, catch the rest" is right in 72 to 77%.
- **The five pay little next to golden light**: answering all of them opens the Kelp at 16.8 instead of 17.1 min.
- The hand's share in the Pool reads +44% instead of +92 (limit 40): the golden catch at 17.1 min now falls after the Kelp.
- Never tested: any sound by ear, a finger, 60 frames a second on a real screen, a really hidden tab.
- For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

## The game now

Hold to gather motes, let go to catch them: more in one catch pay more each. Everything earned makes the light reach
deeper, which opens the next species and place. All places earn all the time; only the one in view is drawn.

**Who leads.** The species with two thirds of the light spent in its place leads the water there and in the places
below; near half and half nobody does. A lead adds up to a third to all light there, changes the motes, and lays:

| | long catches | rich catches |
| --- | --- | --- |
| the Pool | Frills sow trails of spawn; egg ribbons | Glims turn motes to amber, worth three; heaps |
| the Kelp | Jellies string motes up; curtains of light | Stars make motes that burst twice; constellations |
| the Dark | Ribbons: the catch leaps on; knots | Rays raise giants, worth eight; a few big purses |

**What wakes in the Pool** (`rules/stirs.gd`), and again every 3 to 5 minutes: anemones at 1.2 m (hold over a full one),
rain at 3.4 (tap the drops), a fallen star at 4.7 (draw along it), the moon at 6 (circle it), a Jelly at 7.1 (stay near).

Wonders: Eddy, Shoal, Spark. Golden light every three minutes, a gesture per depth, then one golden catch. The tide: a
full moon, pearls, ten buds in three arms (`rules/reef.gd`).
Prepared pools (localhost, `--query "demo=..."`): see the top of `demo.gd`; `wake1` to `wake5`, `gold1` to `gold3`, `golden`,
`moon` (press 4), `kelp`, `dark`, `reef`, and `demo=away&gone=480&lead=1` (minutes; leader 0 to 5, -1 nobody).

## Traps

- `test/run.gd -- buyers` compares the buyers, `-- catches` plays catches, `-- away 41 42` (100 s) the returns on those
  seeds, `-- news` the first 20 minutes, `-- stirs` what wakes; `-- tune` prints all without failing. All: 6 minutes.
- Pacing is touchy. The Kelp's 70%, the plans' 3 h ("all long" sits right on it) and the 12 minutes are at the edge.
- `Balance.LEAD_CATCH` is a typical catch's worth in each water: measure it again when motes change (`-- catches`).
- Creatures eat all the time: whatever a verb makes has to grow again (`Motes.nibble`), or it is gone after a minute.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which
  stops at every moment the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow, the season, the leads and the young in it, `each()` doesn't. What interrupts golden light
  (dive, tide, reef, coming back) must call `gold.stop()`.
- Woken motes (`Motes.WOKEN`, `ties`) stay out of `most()`, or lazy hands lose motes. A stir must end itself (`over`), or
  nothing else ever comes up. `Stirs.wait` counts only time somebody is there.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. Only a place's `surface` reads the
  screen, the most expensive thing there is. The moon's size is in `pool/water.gdshader` and `shore.gdshader`.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. The slow renderer stretches time. For a real
  absence let the page add to `Date.now()` in an init script.

## Learned from the web

- [Forager's developer](https://gamedeveloper.com/design/when-grinding-is-fun-i-forager-i-s-compelling-approach-to-idle-game-design): something new just as one tires, and it changes what you do. Hence five gestures, not five bonuses.
- [First hour of games](https://microsoft.com/en-us/research/wp-content/uploads/2016/02/First20Hour20-20CHIPlay20201420-20preprint2.pdf): a hint of the depth to come holds longer than a wow. Hence the stray Jelly.
