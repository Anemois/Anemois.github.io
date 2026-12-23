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

**Order 1 (coming back is a small event in the water): built, with two soft spots.** Orders 2, 3 and 4 are open. Whoever
leads lays a clutch while you are gone. It waits in the water: catch it (light now) or let it hatch (young ones, a
little more light for this tide).

- Three pictures from one save (was: none): 10 min, 1 h and 8 h leave 1, 3 and 9 pieces on 2 to 4, 7 to 16 and 33 to
  67% of the water, another shape for each leader. We could tell them apart; no stranger has tried.
- No panel, one line under the light for 11 s, "calm" is gone: yes. Also seen in a real save, an hour and 3 hours later.
- **Lazy line: always catching is right in 51% of 232 returns** (seeds 41 to 44, five buyers, 5 min to 10 h away, light
  an hour later); three hours later in 44%. The wrong answer misses three quarters of what the right one brings. Uneven
  inside: under 15 min 80%, 40 to 90 min 27%. By leader 28 (Frills) to 69% (Stars), from 12 to 29 returns each.
- Longer never pays less, ignoring costs nothing: yes, each minute from 2 min to 48 h, for every leader.
- Soft spot 1: before the eggs ripen (19 min for Frills, about an hour for Rays) the second answer is only "let it ripen,
  none would hatch yet". A short absence asks nothing real.
- Soft spot 2: the lazy eye. "Hatch what wriggles, catch the rest" is right in 72 to 77%. That is meant to be learned,
  but it may become a habit. In the first minutes of a game both answers are tiny next to the light that came in.
- Young are not `free` creatures: a late Glim would be worth nothing and an early Ray 8% for five minutes.
- The checks were written together with the rules, so nobody saw them fail first; the old build had no choice to test.
- Never tested: any sound by ear, a finger, 60 frames a second on a real screen, a really hidden tab. In software it runs
  at 7 frames as before, at 5 to 6 with eight hours of Frills. `play.mjs --card` can't pass a demo on.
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

Wonders: Eddy, Shoal, Spark. Golden light every three minutes, a gesture per depth, then one golden catch. The tide: a
full moon, pearls, ten buds in three arms (`rules/reef.gd`).

Prepared pools (localhost only, `--query "demo=..."`): `1`, `opening`, `2`, `3`, `pool`, `kelp`, `dark`, `gold1` to
`gold3`, `moon` (press 4), `low`, `second`, `reef`, and `demo=away&gone=480&lead=1` (minutes; leader 0 to 5, -1 nobody).

## Traps

- `test/run.gd -- buyers` compares the buyers, `-- catches` plays catches, `-- away 41 42` (80 s) the returns on those
  seeds; `-- tune` prints all without failing. The whole suite takes 3 to 5 minutes.
- Pacing is touchy. The Kelp's 70%, the plans' 3 h ("all long" sits right on it) and the 12 minutes are at the edge.
- `Balance.LEAD_CATCH` is a typical catch's worth in each water: measure it again when motes change (`-- catches`).
- Creatures eat all the time: whatever a verb makes has to grow again (`Motes.nibble`), or it is gone after a minute.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which
  stops at every moment the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- To play a real absence, let the page add to `Date.now()` in an init script: Godot's clock follows it.
- `rate()` has the Afterglow, the season, the leads and the young in it, `each()` doesn't. What
  interrupts golden light (dive, tide, reef, coming back) must call `gold.stop()`.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. Only a place's `surface` reads the
  screen, the most expensive thing there is. The moon's size is in `pool/water.gdshader` and `shore.gdshader`.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. The slow renderer stretches time.

## Learned from the web

- [Homecoming games](https://boingboing.net/2015/12/15/homecoming-games.html): the place itself shows what went on without
  you, and that is the reward. Hence things that lie in the water instead of a panel.
- [Sid Meier](https://gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions): a
  choice needs a situation and enough information. Hence eggs that ripen, wriggle, and say what each answer brings.
- [Gnorp Apologue's developer](https://gamedeveloper.com/design/interview-the-gnorp-apologue): an upgrade changes what its
  unit does and asks to be combined. Hence six verbs, not six bonuses.
