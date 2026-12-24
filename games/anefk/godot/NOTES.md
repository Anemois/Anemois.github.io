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
**Order 3 (the molt is not a shortcut, nobody gets lost): built, both halves hold.** Orders 1 and 2 are not reviewed yet; 4 is open. A molt is
now what one saves up for: it costs a third to half of what its gain would cost in creatures. See `demo=molt1` to `molt6`: 15 s, then buy.

- First moon (min, mean of four fresh seeds) with a hand that only plays golden light. Before on 90210 31337 271828 8086, now on 2 424 9090 77.

| | dearest | cheapest | best income | sees molts | long / rich / mixed | long, rich + molts |
| --- | --- | --- | --- | --- | --- | --- |
| before | 341 | **410** | 324 | **195** | 246 / 246 / 245 | 197, 225 |
| now | 336 | 255 | 319 | **260** | 238 / 244 / 220 | 223, 247 |

- Single runs 213 to 370: one of 36 is over 6 h. The molt saver is 7% behind the slowest plan, on two other sets of seeds 4 and 8%.
- Lazy ways: any tile at random 291, molting only when nothing else is left 272, one long species per place 269, one rich 351, what the tip says 232.
- **The price of it: buying whatever is cheapest is only 5 to 16% slower than a plan now** (was 67%), and with a hand that never stops "any
  tile at random" is level with the plans (189 to 176-187). If the shop asks too little, look here first.
- The longest wait with nothing to buy went from 1.6 to 3.8 min, when every species stands before a molt. New limit 4.5.
- Order 2 still holds: news every 3.0 min, only watching 6.9. The Kelp opens at 15.1 to 16.5 min, for "all rich" at 13.
- Limits loosened in `test/run.gd`: a click now and then 72% (70), the hand 2.7x (2.6), something new every 12 min in the first hour (10), the
  Kelp for a hand that never stops 14 to 20 (17 to 24), plans apart 25% (12). Gone: "careless takes 1.25 times a plan".
- Played in the web build: molts of Glim, Frill, Star and Ray, a return after 8 h, a new game. Not seen: the hint for those who keep spending
  while a molt waits (once a game, after 4 min). Never tested: sound by ear, a finger, 60 frames, a hidden tab.
- Old saves keep their leaders; in tide 2 a moon that was full may not be any more (it asks for 1.5 times the light).
- For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

## The game now
Hold to gather motes, let go to catch them: more in one catch pay more each. Everything earned makes the light reach deeper, which opens the
next species and place. All places earn all the time; only the one in view is drawn.
**Molts.** At level 10, 25, 50 ... a species stops growing until it molts. While light gathers its skins pale and glow, at 100% they shiver;
then one after another slips out. The tile says how long the light takes, the tip whether to save or buy first.

**Who leads.** The species with two thirds of the hatching in its place (a molt counts as one) leads the water there and in the places
below; near half and half nobody does. A lead adds up to half to all light there, changes the motes, and lays:

| | long catches | rich catches |
| --- | --- | --- |
| the Pool | Frills sow trails of spawn; egg ribbons | Glims turn motes to amber, worth three; heaps |
| the Kelp | Jellies string motes up; curtains of light | Stars make motes that burst twice; constellations |
| the Dark | Ribbons: the catch leaps on; knots | Rays raise giants, worth eight; a few big purses |

**What wakes in the Pool** (`rules/stirs.gd`), and again every 3 to 5 minutes: anemones at 1.2 m (hold over a full one), rain at 3.4 (tap
the drops), a fallen star at 4.7 (draw along it), the moon at 6 (circle it), a Jelly at 7.1 (stay near).
Wonders: Eddy, Shoal, Spark. Golden light every three minutes, then one golden catch. The tide: a full moon, pearls, ten buds (`rules/reef.gd`).
Prepared pools (localhost, `--query "demo=..."`): see the top of `demo.gd`; `wake1` to `wake5`, `gold1` to `gold3`, `golden`, `molt1` to
`molt6`, `moon` (press 4), `kelp`, `dark`, `reef`, and `demo=away&gone=480&lead=1` (minutes; leader 0 to 5, -1 nobody).

## Traps
- `test/run.gd -- buyers 1 2 3 4` compares the buyers on those seeds (2 min; add `always` or `tune`), `-- catches` plays catches, `-- away 41
  42` (100 s) the returns, `-- news` the first 20 minutes, `-- stirs` what wakes. All: 8 minutes; `kit.py` gives up at 10.
- Pacing is chaotic: 5% more of anything can hand the molt saver a lead by accident. Look at four seeds.
- Rebalance two species with `rate`, never with `price`: the lead follows from prices, so old saves would wake with another leader.
- `creatures.molt()` comes before `match_to()`. `Looks.info` packs how tight a skin is into the spare digits of the molt channel.
- A held button never buys a molt (`Tile.wait != REPEAT_AFTER`): a script that calls `main.buy()` has to set `wait` first.
- `Balance.LEAD_CATCH` is a typical catch's worth in each water: measure it again when motes change (`-- catches`).
- Creatures eat all the time: whatever a verb makes has to grow again (`Motes.nibble`), or it is gone after a minute.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which stops at every moment
  the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow, the season, the leads and the young in it, `each()` doesn't. What interrupts golden light (dive, tide, reef,
  coming back) must call `gold.stop()`.
- Woken motes (`Motes.WOKEN`, `ties`) stay out of `most()`, or lazy hands lose motes. A stir must end itself (`over`), or nothing else ever
  comes up. `Stirs.wait` counts only time somebody is there.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. Only a place's `surface` reads the screen, the most
  expensive thing there is. The moon's size is in `pool/water.gdshader` and `shore.gdshader`.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. The slow renderer stretches time. For a real absence add to `Date.now()`
  in an init script.

## Learned from the web
- [Forager's developer](https://gamedeveloper.com/design/when-grinding-is-fun-i-forager-i-s-compelling-approach-to-idle-game-design): something new just as one tires, and it changes what you do. Hence five gestures, not five bonuses.
- [First hour of games](https://microsoft.com/en-us/research/wp-content/uploads/2016/02/First20Hour20-20CHIPlay20201420-20preprint2.pdf): a hint of the depth to come holds longer than a wow. Hence the stray Jelly.
- [Cookie Clicker, the maths](https://erikdemaine.org/papers/CookieClicker_JCDCGGG2017/paper.pdf): good play is a buying phase, then a waiting phase. Hence a molt dear enough that everybody ends up waiting for it.
- [An optimizer's bug report](https://bitbucket.org/Riimu/cookie-clicker-optimizer/issues/11/misleading-efficiency-and-highlighting): players distrust a highlighted "best buy". Hence plain words on how fast a molt pays itself back, and no coloured right answer.
