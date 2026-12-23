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

**Order 1 (what you buy changes the water): done, but for one half of a line.** Orders 2, 3 and 4 are open. Minutes to
the first moon for a player who looks in now and then, the mean of six seeds nobody tuned with:

| buyer | before | now | now, leads switched off |
| --- | --- | --- | --- |
| dearest / cheapest / best income for its price | 145 / 162 / 238 | 313 / 355 / 249 | 336 / 362 / 396 |
| plans "all long" / "all rich" | 234 / 222 | 183 / 198 | 373 / 390 |
| best income, but saves for the next molt | 81 | 148 | 283 |

- Two pictures from the same light: yes, for all three demos, bought by real clicks and looked at a minute later.
- No plan at least a quarter later: the closest is 1.26 times the slower plan (it was 0.62). The two plans are 8% apart.
- **3 to 6 hours whichever way they buy: partly.** Plans take 2 h 55 to 3 h 28, "cheapest" up to 6 h 09. Whoever saves
  for molts needs only 2 h 28 and gets leaders without wanting them. The fastest and the slowest buyer are 2.4 times
  apart: molts are still the strongest thing in the shop.
- One more always shows: one young light for each creature beyond the drawn ones, up to 420 of a species.
- Limits I moved: "something new every ten minutes" for a player who never leaves is now 12 between the Dark and the
  moon (11.8, was 9.6). The lantern and the brood are compared in tide 3, in tide 4 one golden catch in a season
  decided it.
- Never tested: any sound by ear, a finger, 60 frames a second on a real screen. In software it is as fast as before.
- For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

## The game now

Hold to gather motes, let go to catch them: more in one catch pay more each. Everything earned makes the light reach
deeper, which opens the next species and place. All places earn all the time; only the one in view is drawn.

**Who leads.** The species with two thirds of the light spent in its place leads the water there and in the places
below; near half and half nobody does. A lead adds up to a third to all light there, and changes the motes:

| | long catches | rich catches |
| --- | --- | --- |
| the Pool | Frills sow trails of spawn | Glims turn motes to amber, worth three |
| the Kelp | Jellies string motes up, all of a string comes | Stars make motes that burst twice |
| the Dark | Ribbons: the catch leaps on from mote to mote | Rays raise giants, worth eight, slow to reel in |

The beam above the two tiles shows the balance and what the buy under the pointer would do; a buy that costs more light
than it brings says so on its tile. Wonders: Eddy, Shoal, Spark. Golden light every three minutes, a gesture per depth,
then one golden catch. The tide: a full moon, pearls, ten buds in three arms (`rules/reef.gd`).

Prepared pools (localhost only, `--query "demo=..."`): `1`, `opening`, `2`, `3`, `pool`, `kelp`, `dark` (nobody leads,
the light in hand decides), `gold1` to `gold3`, `away`, `moon` (press 4), `low`, `second`, `reef`.

## Traps

- `test/run.gd -- buyers` (15 s) compares the buyers, add `keeper` for one who never leaves; `-- catches` (15 s) plays
  catches in every water; `-- tune` prints all without failing. Check on other seeds than the ones in `buying()`.
- Pacing is touchy. The Kelp's 70%, the plans' 3 h and the 12 minutes sit at the edge of what the tests allow.
- `Balance.LEAD_CATCH` says what a typical catch is worth in each water, so that all pay about the same. Change how motes
  behave and you must measure it again with `-- catches`.
- Creatures eat all the time: whatever a verb makes has to grow again (`Motes.nibble`), or it is gone after a minute.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which
  stops at every moment the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow, the season and the leads in it, `each()` doesn't. Golden light is paid in seconds of it.
- Whatever interrupts golden light (dive, tide, reef, away panel) must call `gold.stop()`.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. Only a place's `surface` reads the
  screen, the most expensive thing there is. The moon's size is in `pool/water.gdshader` and `shore.gdshader`.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. The slow renderer stretches time (steps are capped
  at 0.1 s): a minute of waiting is about half a minute in the water.

## Learned from the web

- [Gnorp Apologue's developer](https://gamedeveloper.com/design/interview-the-gnorp-apologue): an upgrade changes what its
  unit does and asks to be combined. Hence six verbs, not six bonuses.
- [Chillquarium's reviews](https://vaporlens.app/app/2276930/chillquarium): loved for watching, left because early fish
  become obsolete and nothing is to decide. Hence young ones for each buy, and leads that work in the places below.
