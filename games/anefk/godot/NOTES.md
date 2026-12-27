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
**Order 1 (volume): done** on 12-25: a slider in the place of the mute button, 25 for whoever has none saved; there the loudest moment peaks at -21 dB (`test/loudness.gd`), and the new sounds stay below -28.
**Order 2 (the creatures need each other): done**, in a run that was cut off three times and continued by hand. The flat "all light +x%" is gone. The water you choose now decides how you play:
- **still, "works by itself"**: Jellies up, Frills down. Bells in the Pool fill and open one after the other; fed Frills lay eggs. After an absence they hang full until the first touch.
- **ringing, "waits for your hand"**: Stars up, Glims down. Bells and fat Frills wait until a catch touches them, and the chime leaps to the next full bell. Small ones are full after 12 s and hold little, large ones after 90 s and hold much.
- **wild, "look up when it stirs"**: Ribbons down. Every 75 s a Jelly bolts through with three Ribbons behind it. It flees to your lantern, so you draw its lightning trail, and letting go on it catches all of it.
- Look: `demo=hollow` (touch the hollow), `still`, `hands`, `wild`, `hunt`, `stillaway&gone=480`.

| minutes to the moon, seeds 31, 5150, 555, 7777 (not tuned with) | still | ringing | wild |
| --- | --- | --- | --- |
| looks in now and then | 209 | 224 | 219 |
| never leaves, always catching | 91 | **79** | 88 |
| looks in, never uses the hand | **218** | 302 | 246 |

- *Second agent, no code, twenty minutes, before the last five fixes*: "Holding near one drew lines to its neighbours. Letting go rang 5 bells in a chain: best moment of the whole game." "A giant jelly bolts through with three of them behind it: wow." "Still versus hands is a real choice, neither wins for everyone." Understood only by watching: Glims in the bells, Frills after what Stars drop. Only by reading: the eggs.
- *Mended after it*, seen by me in pictures and played by script, **not by a new stranger**: the hollow offers all three waters at once instead of one lodger at a time, whoever can't move yet follows alone; the return waits for the first touch, with a large sum and one question; the hunt's hint comes in time and its trail flickers; overlaps; a tile that says -3.1 says why in its tip.
- **Missed:** always the cheapest *inside* a good water is only 11 to 17% behind (the plan's line, with nobody moved, holds: 325 against 263 for the thinker). Species are favoured only weakly: bells gather a share of all light, because late on the light of Glims and Jellies alone is worth nothing.
- **Whoever never leaves has the moon after 80 to 90 minutes**, far under 3 hours. It was 75 before, not new, and not tackled. Tests: no limit loosened, but players changed. The keeper of `pacing()` now lives in the still water; in the wild one its longest gap was 22 min (limit 20), in the ringing one the hand's share is over its limit. "Reads the tip" is judged on four seeds.
- The tester never understood the three small icons above the bar in the Kelp and the Dark, nor "Somebody new". Creatures still swim behind the words at the top left. Never tested: sound by ear, a finger, 60 frames in motion. For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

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

**Who lives with whom** (`rules/company.gd`, `rules/company/`, `scene/company/`, `ui/hollow_sign.gd`). The Pool's hollow opens at 3 Jellies, the Kelp's with the first molt there. One picks a whole water
(`pool.wanted`, `Company.choose`); `arrange()` moves whoever can, for free, in 25 s. `move_in()` is the rule below it, and the simulated players use that one.

**Visitors** (`rules/visits.gd`, `rules/visit/`, `scene/visit/`): the Pool's gestures below it. The called one comes first and most often, the others in turn. They
wear the leader's shape and colour; an answered one leaves something standing for the tide (`traces`). In the Pool, catching calls the rain, hatching the Jelly. Large words go through `scene/banners.gd`, one at a time.

**What wakes in the Pool** (`rules/stirs.gd`), every 3 to 5 minutes: anemones at 1.2 m (hold), rain at 3.4 (tap the drops), a fallen star at 4.7
(draw along it), the moon at 6 (circle it), a Jelly at 7.1 (stay near). Wonders: Eddy, Shoal, Spark. Golden light every three minutes, then one golden catch. The tide: a full moon, pearls, ten buds (`rules/reef.gd`);
the first bud of an arm decides what one buys, the later ones go along with it.
Prepared pools (localhost, `--query "demo=..."`): see the top of `demo.gd`; `wake1` to `wake5`, `gold1` to `gold3`, `golden`, `molt1` to
`molt6`, `moon` (press 4), `still` (`&place=1`: eggs), `hands` (`&place=0`: fat Frills), `wild`, `hunt`, `stillaway`, `low`, `second`, `start`, `kelp`, `dark`, `reef`, and `demo=away&gone=480&lead=1` (minutes; leader 0 to 5, -1 nobody).

## Traps
- `test/run.gd -- buyers 1 2 3 4` compares the buyers on those seeds (2 min; add `always` or `tune`), `-- catches` plays catches, `-- away 41 42` (100 s) the returns, `-- news` the first 20 minutes, `-- stirs` what wakes, `-- tides` (35 s) four tides, `-- reefs 1 2` the arms (add `four` for 4 pearls, `lazy` for all lists), `-- visits` (2 min) who comes by; the full run takes one of its three seeds. `-- pacing` two players in full. All: 8 minutes and more, `kit.py` gives up at 10: build with nothing else going on.
- `tides()` "the lantern build lives from the hand" passes at its limit: `SHINE_*`, `SEASON_*` or `HUNGRY` can flip it. Run `-- tides` first.
- Price, molts and leads go by `grown(i)`, never `levels[i]`: what the current carried up counts as hatched. Steer a list with price, not with light: a cheaper species is bought just as much and speeds the tide up far less.
- Pacing is chaotic: 5% more of anything can hand the molt saver a lead by accident. Look at four seeds. Rebalance two species with `rate`, never with `price`: the lead follows from prices. `creatures.molt()` comes before `match_to()`.
- A held button never buys a molt (`Tile.wait != REPEAT_AFTER`): a script that calls `main.buy()` has to set `wait` first.
- `Balance.LEAD_CATCH` is a typical catch's worth: measure it again when motes change (`-- catches`). Creatures eat all the time: motes a verb makes must grow again.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which stops at every moment the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow, the season, and the leads in it, `each()` doesn't. What interrupts golden light (dive, tide, reef, coming back) must call `gold.stop()`.
- Woken motes (`Motes.WOKEN`, `ties`) stay out of `most()`, or lazy hands lose motes. A stir must end itself (`over`), or nothing else comes up.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. Only a place's `surface` reads the screen, the most expensive thing there is. The moon's size is in `pool/water.gdshader` and `shore.gdshader`.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. For a real absence add to `Date.now()` in the page. It calls a broken `_draw` fine, as the release export prints no script errors: run the project headless in debug too. Tests in `_init` never draw.
- An enum named like a class breaks parsing, and Godot then logs errors for minutes: `--import` first, and stop at "Parse Error". A fresh clone needs `--import` twice before any `-s` script.
- Results of the players shift with the number of seeds in one call. `-- company 31 5150 good` compares the three waters (2.5 min), `rules` only the rules (3 s).
- `place_of(kind)` is where a species is sold, `Company.at(pool, kind)` where it lives and is drawn. Prices, molts and leads go by the first.
- The web plays sounds as samples: bus effects do nothing there and meters read nothing. After a change to a sound run `-s res://test/loudness.gd` (2 s).
- The browser stores a save some 35 frames after `Save.write`: a reload within a tenth of a second loses the last change.

## Learned from the web
- [Viva Pinata's makers](https://www.thegamer.com/viva-pinata-retrospective-interview/): "if you had one missing then it basically just didn't work". Hence no arrangement is ever stuck, moving is free.
- [(the) Gnorp Apologue](https://gamedeveloper.com/design/interview-the-gnorp-apologue): an upgrade changes what something does and is never a must. Hence waters that behave differently, each in its own unit, and no percentage to rank them by.
- [Luck be a Landlord](https://blog.trampolinetales.com/making-rules-and-breaking-rules/): a rule told by colour alone was taken for a bug. Hence one habit always has the same words, and a number.
- [Rain World](https://gamedeveloper.com/design/crafting-the-complex-chaotic-ecosystem-of-i-rain-world-i-): creatures follow their own needs, not the player. Hence pairs are habits, not buttons.
- [Neko Atsume](https://www.imore.com/neko-atsume-game-guide-how-collect-all-cats): what you put out decides who visits. Hence visitors that wear the leader's colours.
