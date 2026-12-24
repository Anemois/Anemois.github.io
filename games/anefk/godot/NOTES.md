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
**Order 4 (a second tide with another shopping list): built, every line holds with the 3 pearls a first tide leaves.** Orders 1 to 3
are built too and not reviewed yet (3: the molt saver is 7% behind the slowest plan; more in the commit before).
The first bud of each arm now changes a rule of buying. Look with `demo=second&arm=0|1|2` (eight minutes in) or `demo=start&arm=0|1|2`.

| half an hour into tide 2 | the lantern (Undertow) | the brood (Budding) | the current (Open floor) |
| --- | --- | --- | --- |
| what is new | every mote caught makes Frills cheaper, Glims go hungry | the biggest kind comes in litters | Jellies first, x8; they fill the Pool from below |
| leads / there is most of | Frills / 120 to 144 Frills | Glims / 830 to 1556 Glims | Jellies in the Kelp, nobody in the Pool |

- Before, on every seed: the same 102 Glims, 73 Frills and 43 Jellies whatever was planted, lists 96 to 99% alike.
- Now, on ten seeds, seven of them only looked at afterwards: another leader or biggest species for every pair on every seed; lists 10 to 61%
  alike; the slowest arm takes 1.08 to 1.18 times the best (asked: 1.5). For who looks in the moon comes after 145 to 171 min, for who stays 66 to 78.
- Lazy way: the first tide's list costs 19 to 45% more time in the lantern and the brood, over 60% in the current (closest: the lantern's in the brood, 16%).
- **With 4 pearls (the second bud too) the arms are further apart** (seeds 271828 606 1999): the slowest takes 1.49 (looks in) and 1.42 times (stays) the best,
  just inside; the lantern falls behind for a weak hand (138 min, the brood 93). Look there first.
- Tide 2 asks for 4.3 times the light it did, or it would be too short. Somebody in the middle of tide 2 sees the moon move away.
- Not good yet: the brood's first minute looks like any tide (litters start at 45 Glims). In the current both tiles of the Pool say "Molt!" from
  the start, and the Dark opens after about 7 minutes, maybe too soon.
- Never tested: sound by ear, a finger, 60 frames, a hidden tab. Old doubt: buying whatever is cheapest is only 5 to 16% slower than a plan in tide 1.
- Played in the web build: planting and letting the water in for the brood and the current, all three arms after eight minutes, a return after 3 h in each.
- For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

## The game now
Hold to gather motes, let go to catch them: more in one catch pay more each. All light earned opens the next species and place. All places earn.
**Molts.** At level 10, 25, 50 ... a species stops growing until it molts. While light gathers its skins pale and glow, at 100% they shiver;
then one after another slips out. The tile says how long the light takes, the tip whether to save or buy first.

**Who leads.** The species with two thirds of the hatching in its place (a molt counts as one) leads the water there and in the places
below; near half and half nobody does. A lead adds up to half to all light there, changes the motes, and lays:

| | long catches | rich catches |
| --- | --- | --- |
| the Pool | Frills sow trails of spawn; egg ribbons | Glims turn motes to amber, worth three; heaps |
| the Kelp | Jellies string motes up; curtains of light | Stars make motes that burst twice; constellations |
| the Dark | Ribbons: the catch leaps on; knots | Rays raise giants, worth eight; a few big purses |

**What wakes in the Pool** (`rules/stirs.gd`), every 3 to 5 minutes: anemones at 1.2 m (hold), rain at 3.4 (tap the drops), a fallen star at 4.7
(draw along it), the moon at 6 (circle it), a Jelly at 7.1 (stay near). Wonders: Eddy, Shoal, Spark. Golden light every three minutes, then one golden catch. The tide: a full moon, pearls, ten buds (`rules/reef.gd`);
the first bud of an arm decides what one buys, the later ones go along with it.
Prepared pools (localhost, `--query "demo=..."`): see the top of `demo.gd`; `wake1` to `wake5`, `gold1` to `gold3`, `golden`, `molt1` to
`molt6`, `moon` (press 4), `low`, `second`, `start`, `kelp`, `dark`, `reef`, and `demo=away&gone=480&lead=1` (minutes; leader 0 to 5, -1 nobody).

## Traps
- `test/run.gd -- buyers 1 2 3 4` compares the buyers on those seeds (2 min; add `always` or `tune`), `-- catches` plays catches, `-- away 41
  42` (100 s) the returns, `-- news` the first 20 minutes, `-- stirs` what wakes, `-- tides` (35 s) four tides, `-- reefs 1 2` the arms (add `four` for
  4 pearls, `lazy` for all lists). All: 6 minutes; `kit.py` gives up at 10.
- `tides()` "the lantern build lives from the hand" passes at its limit: `SHINE_*`, `SEASON_*` or `HUNGRY` can flip it. Run `-- tides` first.
- Price, molts and leads go by `grown(i)`, never `levels[i]`: what the current carried up counts as hatched. Steer a list with price, not
  with light: a cheaper species is bought just as much and speeds the tide up far less.
- Pacing is chaotic: 5% more of anything can hand the molt saver a lead by accident. Look at four seeds. Rebalance two species with `rate`,
  never with `price`: the lead follows from prices. `creatures.molt()` comes before `match_to()`.
- A held button never buys a molt (`Tile.wait != REPEAT_AFTER`): a script that calls `main.buy()` has to set `wait` first.
- `Balance.LEAD_CATCH` is a typical catch's worth in each water: measure it again when motes change (`-- catches`).
- Creatures eat all the time: whatever a verb makes has to grow again (`Motes.nibble`), or it is gone after a minute.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which stops at every moment
  the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow, the season, the leads and the young in it, `each()` doesn't. What interrupts golden light (dive, tide, reef,
  coming back) must call `gold.stop()`.
- Woken motes (`Motes.WOKEN`, `ties`) stay out of `most()`, or lazy hands lose motes. A stir must end itself (`over`), or nothing else comes up.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. Only a place's `surface` reads the screen, the most
  expensive thing there is. The moon's size is in `pool/water.gdshader` and `shore.gdshader`.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. For a real absence add to `Date.now()` in the page.

## Learned from the web
- [Forager's developer](https://gamedeveloper.com/design/when-grinding-is-fun-i-forager-i-s-compelling-approach-to-idle-game-design): something new just as one tires, and it changes what you do. Hence five gestures, not five bonuses.
- [Cookie Clicker, the maths](https://erikdemaine.org/papers/CookieClicker_JCDCGGG2017/paper.pdf): good play is a buying phase, then a waiting phase. Hence a molt dear enough that everybody ends up waiting for it.
- [Realm Grinder](https://www.killtenrats.com/category/flash-games/page/3/): factions for clickers, for many small buildings, for few big ones. Hence hand, litters, Jellies.
- [Slay the Spire's patterns](https://saschb2b.github.io/game-mechanics/games/slay-the-spire/patterns): what changes a build changes a rule and has a price. Hence the hungry Glims.
- [An optimizer's bug report](https://bitbucket.org/Riimu/cookie-clicker-optimizer/issues/11/misleading-efficiency-and-highlighting): players distrust a highlighted "best buy". Hence plain words on how fast a molt pays itself back, and no coloured right answer.
