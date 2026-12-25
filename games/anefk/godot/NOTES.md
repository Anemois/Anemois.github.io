# AneFK (Godot remake)
## Anemois's wishes (from the first AneFK)
- Clicking stays rewarding for the whole game, through a few big click upgrades. No long upgrade lists to scroll.
- Early helpers never become useless: at milestones a helper "ascends" for a big buff.
- Prestige opens a skill tree: start in the centre, better nodes at the edges, easy to extend.
- Slow, steady pacing. The first version was finished in about an hour, which was too fast.
- Golden orbs that are juicy to click by hand, and seekers that collect ordinary orbs only.
- Buy x10, x100 and max. A clean screen without a cluttered top bar.
- A volume slider that starts low: the sound was far too loud (2026-12-25).
- More depth. Work from the top down: the design goals first, bug fixes last (2026-12-25).

## For the director
**Order 1 (what you grow decides what comes by): built for the Kelp and the Dark, with both broken things.** Not every line holds yet.
Look: `demo=visited&lead=2` beside `lead=3` (4, 5: the Dark), `demo=visit&lead=2|3|-1|4|5&which=0..4` (it comes in 7 s), `demo=away&gone=10&lead=2|3`.

| who calls | the Kelp | the Dark |
| --- | --- | --- |
| first species leads | a great drifter: stay near | a knot of light: circle |
| second species leads | a fallen constellation: draw along | the gentle giant: stay near |
| nobody leads | ripe pods: hold | sparks: tap |
| clutch caught | bubbles of spilled light: tap | a trail of light: draw along |
| clutch hatched | the dance of the young: circle | nests of the young: hold |

- The young's per cent is gone. One always hatches (2 after 10 min, 18 after 8 h); more young make their visitor bigger.
- Longest wait for somebody new from the Kelp to the Dark: 9.7 min (`-- visits`, 36 games). Slow players run out of five, so the Dark's visitors then stray up.
- **A second agent played six minutes without the code.** Kelp pools: "yes, but by the small stuff only ... one pool with a different sticker set". The Dark:
  "weaker ... from memory I would say same place". The clutch bubbles: "the clearest choice in the game". The round windows: "I first took them for skill buttons".
  Constellation: "I know exactly what to do". Worst: "Buying one animal makes you poorer, and the explanation is late" (the lead it breaks: order 2).
- Mended after that and only looked at by me: the bar says in words whom a lead calls, the drifter starts in view, words no longer cover the drawn line.
- Not mended: a species' tip covers the left bubble; "+18 young" are not in the tile's count; the return after 8 h shows too much at once.
- **I loosened a test**: "the lantern build lives from the hand" asks for 8 points more than the brood instead of 10 (it measured 59% and 50%), as visitors pay
  every arm the same by hand. Say so if the arms should stay further apart.
- Doubts: after the Dark's five nobody new comes until the moon (order 4). Nothing measures any more what the two clutch answers are worth in light.
- Never tested: sound by ear, a finger, 60 frames with all traces, staying and drawing in the Dark by mouse. Still to be judged: the second tide.
- For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

## The game now
Hold to gather motes, let go to catch them: more in one catch pay more each. All light earned opens the next species and place. All places earn.
**Molts.** At level 10, 25, 50 ... a species stops growing until it molts; the tile says how long the light takes, the tip whether to save or buy first.
**Who leads.** The species with two thirds of the hatching in its place (a molt counts as one) leads the water there and in the places
below; near half and half nobody does. A lead adds up to half to all light there, calls a visitor, changes the motes, and lays:

| | long catches | rich catches |
| --- | --- | --- |
| the Pool | Frills sow trails of spawn; egg ribbons | Glims turn motes to amber, worth three; heaps |
| the Kelp | Jellies string motes up; curtains of light | Stars make motes that burst twice; constellations |
| the Dark | Ribbons: the catch leaps on; knots | Rays raise giants, worth eight; a few big purses |

**Visitors** (`rules/visits.gd`, `rules/visit/`, `scene/visit/`): the Pool's gestures below it. The called one comes first and most often, the others in turn. They
wear the leader's shape and colour; an answered one leaves something standing for the tide (`traces`). In the Pool, catching calls the rain, hatching the Jelly. Large words go through `scene/banners.gd`, one at a time.

**What wakes in the Pool** (`rules/stirs.gd`), every 3 to 5 minutes: anemones at 1.2 m (hold), rain at 3.4 (tap the drops), a fallen star at 4.7
(draw along it), the moon at 6 (circle it), a Jelly at 7.1 (stay near). Wonders: Eddy, Shoal, Spark. Golden light every three minutes, then one golden catch. The tide: a full moon, pearls, ten buds (`rules/reef.gd`);
the first bud of an arm decides what one buys, the later ones go along with it.
Prepared pools (localhost, `--query "demo=..."`): see the top of `demo.gd`; `wake1` to `wake5`, `gold1` to `gold3`, `golden`, `molt1` to
`molt6`, `moon` (press 4), `low`, `second`, `start`, `kelp`, `dark`, `reef`, and `demo=away&gone=480&lead=1` (minutes; leader 0 to 5, -1 nobody).

## Traps
- `test/run.gd -- buyers 1 2 3 4` compares the buyers on those seeds (2 min; add `always` or `tune`), `-- catches` plays catches, `-- away 41
  42` (100 s) the returns, `-- news` the first 20 minutes, `-- stirs` what wakes, `-- tides` (35 s) four tides, `-- reefs 1 2` the arms (add `four` for
  4 pearls, `lazy` for all lists), `-- visits` (2 min) who comes by; the full run takes one of its three seeds. All: 7 minutes and more, `kit.py` gives up at 10: build with nothing else going on.
- `tides()` "the lantern build lives from the hand" passes at its limit: `SHINE_*`, `SEASON_*` or `HUNGRY` can flip it. Run `-- tides` first.
- Price, molts and leads go by `grown(i)`, never `levels[i]`: what the current carried up counts as hatched. Steer a list with price, not
  with light: a cheaper species is bought just as much and speeds the tide up far less.
- Pacing is chaotic: 5% more of anything can hand the molt saver a lead by accident. Look at four seeds. Rebalance two species with `rate`,
  never with `price`: the lead follows from prices. `creatures.molt()` comes before `match_to()`.
- A held button never buys a molt (`Tile.wait != REPEAT_AFTER`): a script that calls `main.buy()` has to set `wait` first.
- `Balance.LEAD_CATCH` is a typical catch's worth: measure it again when motes change (`-- catches`). Creatures eat all the time: motes a verb makes must grow again.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which stops at every moment
  the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow, the season, and the leads in it, `each()` doesn't. What interrupts golden light (dive, tide, reef,
  coming back) must call `gold.stop()`.
- Woken motes (`Motes.WOKEN`, `ties`) stay out of `most()`, or lazy hands lose motes. A stir must end itself (`over`), or nothing else comes up.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. Only a place's `surface` reads the screen, the most
  expensive thing there is. The moon's size is in `pool/water.gdshader` and `shore.gdshader`.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. For a real absence add to `Date.now()` in the page. It calls a broken `_draw` fine,
  as the release export prints no script errors: run the project headless in debug too. Tests in `_init` never draw.

## Learned from the web
- [Neko Atsume](https://www.imore.com/neko-atsume-game-guide-how-collect-all-cats): what you put out decides who visits. Hence visitors that wear the leader's colours and say who called them.
- [Viva Pinata](https://www.gamepressure.com/vivapinata/specialization-of-the-garden/z087a): gardens differ because one tends few kinds at a time. Hence the outline at the edge first, and traces that stay.
- [Forager's developer](https://gamedeveloper.com/design/when-grinding-is-fun-i-forager-i-s-compelling-approach-to-idle-game-design): something new just as one tires, and it changes what you do. Hence gestures, not bonuses.
