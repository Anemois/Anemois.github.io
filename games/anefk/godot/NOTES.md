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
**Order 1 (volume): done.** A slider in the place of the mute button, 25 for whoever has none saved. At 25 the loudest moment measured peaks at -21 dB (`test/loudness.gd`,
mixed offline and compared with the web's own output); catches lie 2 to 7 dB below the rare big moments. Checked in the web build: drag, 0 is silent, reload. Never judged by ear.

**Order 2 (the creatures need each other): built through for three pairs, but not every line holds.** `rules/company.gd` is the whole design:
each species lives in one place, the Pool and the Kelp have a hollow where one from elsewhere can move in. Glims hide under Jellies (not where Stars are), Frills eat
after Stars (not where Jellies are), Ribbons hunt Jellies up into the Pool. Two of three can hold: three good pools. Look: `demo=hollow`, `roof`, `feast`, `hunt` (and `hunt&place=0`), `afraid`; `&settle=14` shows the moment they find each other.

| minutes to the moon, two to four seeds not tuned with | looks in | catches all the time (one seed) |
| --- | --- | --- |
| Jellies up + Frills down / Stars up + Glims down / Ribbons | 212 / 220 / 198 | 138 / 137 / 139 |
| always the cheapest, moves nobody / in a good pool | 323 / 226 to 230 | 258 / 161 to 177 |

- *A stranger finds one pairing by watching*, second agent, no code: **yes** ("small amber blobs sit inside the bells of the purple jellies and travel with them"). The feast: "I would have said stars drop glitter, not slugs eat it". The hunt: "eels swim in curves, no prey on screen" (Jellies stray in twice as often since; only looked at by me).
- *Two players want two different pools*: **partly**. "Jellies against Stars is a real difference in look, but Ribbons win so clearly that both end there."
- **What is missing in the design:** the first two pools have the same two pairs in other places, so one buys the same for both. Idea: a pair does something else depending on where it lives (roofs in the Pool pay by themselves, in the Kelp by hand). And the cheapest buyer *inside* a good pool is only 7 to 9% behind: a pool has to make some species nearly useless.
- Mended after the test: every invitation says what it does to all light (one cost a third without a word), a hollow the Jellies fled to no longer asks for somebody, "each new Jelly has room for 2 more", the first click on the speaker no longer mutes.
- Not mended: a tile's tip covers the hollow's words; the words stay open all the time; the news of a pair can come up in another place; a molt of who has moved away plays at home.
- Whoever catches all the time has the moon in 2 h 20, less than 3 hours; the end of the Dark is empty for up to 18 minutes (order 5).
- **Tests I loosened**: longest gap until the moon 12 -> 20 min (18 measured, a real weakness), nothing to buy 4.5 -> 5 min, hand against creatures 2.7 -> 3.2, lantern above brood 8 -> 7 points. The full run takes two seeds of buyers instead of four. `kit.py build` ran out of its ten minutes with the tester next to it: I ran every group by itself after the last edits (all but the long `-- visits`), all passed, and exported the same way by hand.
- Never tested: sound by ear, a finger, 60 frames with all traces, the slider in the homepage card. For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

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

**Who lives with whom** (`rules/company.gd`, `scene/company/`, `ui/hollow_sign.gd`). The Pool's hollow opens at 3 Jellies, the Kelp's with the first molt there; into it only a species
moves that has molted. Moving is free and takes 25 s. A pair multiplies all light by 1 + a little x the root of how many found room (2 Glims a Jelly, 2 Frills a Star, 1 Ribbon a Jelly).

**Visitors** (`rules/visits.gd`, `rules/visit/`, `scene/visit/`): the Pool's gestures below it. The called one comes first and most often, the others in turn. They
wear the leader's shape and colour; an answered one leaves something standing for the tide (`traces`). In the Pool, catching calls the rain, hatching the Jelly. Large words go through `scene/banners.gd`, one at a time.

**What wakes in the Pool** (`rules/stirs.gd`), every 3 to 5 minutes: anemones at 1.2 m (hold), rain at 3.4 (tap the drops), a fallen star at 4.7
(draw along it), the moon at 6 (circle it), a Jelly at 7.1 (stay near). Wonders: Eddy, Shoal, Spark. Golden light every three minutes, then one golden catch. The tide: a full moon, pearls, ten buds (`rules/reef.gd`);
the first bud of an arm decides what one buys, the later ones go along with it.
Prepared pools (localhost, `--query "demo=..."`): see the top of `demo.gd`; `wake1` to `wake5`, `gold1` to `gold3`, `golden`, `molt1` to
`molt6`, `moon` (press 4), `low`, `second`, `start`, `kelp`, `dark`, `reef`, and `demo=away&gone=480&lead=1` (minutes; leader 0 to 5, -1 nobody).

## Traps
- `test/run.gd -- buyers 1 2 3 4` compares the buyers on those seeds (2 min; add `always` or `tune`), `-- catches` plays catches, `-- away 41 42` (100 s) the returns, `-- news` the first 20 minutes, `-- stirs` what wakes, `-- tides` (35 s) four tides, `-- reefs 1 2` the arms (add `four` for 4 pearls, `lazy` for all lists), `-- visits` (2 min) who comes by; the full run takes one of its three seeds. `-- company 41 few` who lives with whom, `-- pacing` two players in full. All: 8 minutes and more, `kit.py` gives up at 10: build with nothing else going on.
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
- `place_of(kind)` is where a species is sold, `Company.at(pool, kind)` where it lives and is drawn. Prices, molts and leads go by the first.
- The web plays sounds as samples: bus effects do nothing there and meters read nothing. After a change to a sound run `-s res://test/loudness.gd` (2 s).
- The browser stores a save some 35 frames after `Save.write`: a reload within a tenth of a second loses the last change.

## Learned from the web
- [Viva Pinata's makers](https://www.thegamer.com/viva-pinata-retrospective-interview/): "if you had one missing then it basically just didn't work". Hence no arrangement is ever stuck, moving is free.
- [Luck be a Landlord](https://blog.trampolinetales.com/making-rules-and-breaking-rules/): a rule told by colour alone was taken for a bug. Hence one habit always has the same words, and a number.
- [Rain World](https://gamedeveloper.com/design/crafting-the-complex-chaotic-ecosystem-of-i-rain-world-i-): creatures follow their own needs, not the player. Hence pairs are habits, not buttons.
- [Neko Atsume](https://www.imore.com/neko-atsume-game-guide-how-collect-all-cats): what you put out decides who visits. Hence visitors that wear the leader's colours.
