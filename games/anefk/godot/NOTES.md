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

- **Orders 1, 2 and 3: done. Order 4 (golden light): done** on 2026-12-23. **No order is open now.**
- `test/run.gd` plays three people who are always there and shop equally well, but use the hand differently:

  | hand | Kelp | Dark | full moon | the hand adds at each depth |
  | --- | --- | --- | --- | --- |
  | never | 21 min | 1 h 39 | 4 h 01 | nothing |
  | now and then: 15 s of gold every 3 min | 15 min | 1 h 05 | 2 h 27 | 41%, 90%, 98% |
  | always | 12 min | 48 min | 1 h 42 | 76%, 158%, 227% |

- First tide 4 h 02 for a player who looks in now and then (it was 4 h 43), 1 h 55 for one who never leaves. Later
  tides take 2 h to 4 h 03, and 56 min to 1 h 41.
- Doubts: "now and then" is a simulated player who gathers 14 to 25 motes for the golden catch; a distracted one gets
  less. In the first minutes the golden catch pays about as much as the beads, later more.
- Never tested: any sound by ear, a finger, and the speed of the beads and the goldfin at 60 frames a second.
- From before: the tree fills after six or seven tides and there is nothing after it; Current is the slowest build.
- For Anemois at the merge: `dev/site/smoke.mjs` still clicks the old card's `.af-chart` at its end and needs new lines.

## The game now

Hold to gather motes, let go to catch them: more in one catch pay more each. Everything earned makes the light reach
deeper, which opens the next species and place. All places earn all the time; only the one in view is drawn.

The Pool has Glim, Frill and the Eddy (brings motes together); the Kelp has Jelly, Star and the Shoal (gathers motes,
also away); the Dark has Ribbon, Ray and the Spark (sweeping wakes extra motes).

**Golden light** comes about every three minutes and waits. The touch pays 40%, then it plays: the Pool's drop bursts
into skipping beads to gather, the Kelp's goldfin wants to be kept in the light, the Dark's star scatters into a figure
to draw in one stroke. It can't be failed. Then the lantern is golden for **one** catch of 8 or more motes: wide reach,
four times the pay. Up to six such charges wait, as sparks around the pointer and the light at the top left.

**The tide.** From the Dark on a moon waxes above the ladder. Click it (or 4, T) for the reef. When it is full, holding
the button sends the water out: all goes but pearls and reef. At low tide pearls are planted and taken back for free.
The reef has ten buds in three arms: by hand, the creatures, the water (`rules/reef.gd`).

Prepared pools (localhost only, `--query "demo=..."`): `1`, `opening`, `2`, `3` (press 2 or 3), `pool`, `kelp`, `dark`,
`gold1`, `gold2`, `gold3` (golden lights at each depth), `away`, `moon` (full, press 4), `low`, `second`, `reef`.

## Traps

- Pacing is touchy: after any change in `rules/balance.gd` run `kit.py check`, then `test/run.gd -- tune` to see it all
  without failing. The Kelp's 70% and the visitor's Dark (1 h 25) sit at the edge of what the tests allow, and later
  tides jump by 20 minutes on tiny changes, because the visitor comes in blocks of time.
- Browsers stop a hidden tab: never count time with `delta`, only with the clock. Pay over time in `Pool.flow`, which
  stops at every moment the income changes. `pass_time` may return only `{split}`: ask `report.has("seconds")`.
- `rate()` has the Afterglow and the season in it, `rate_of()` and `each()` don't. Golden light is paid in seconds of
  `rate()`, so it gets both. A test that changes `planted` must set `pearls` too, loose ones raise all light.
- The gestures' logic is in `rules/gold/` (tests play it), the drawing in `scene/gold/`. New ones stay inside
  `Gesture.room_in`. Whatever interrupts the play (dive, tide, reef, away panel) must call `gold.stop()`.
- `Hand.waits` holds the golden catch back while a gesture plays. The buoy never spends a charge: that paid too much.
- New things to tap belong in `World.press`, before the hand. With Undertow every tap catches something.
- A new layer of the picture must join both lists, `World.empty` and `World.flood`. The sand reads no screen.
- The moon's size and face are in `pool/water.gdshader` and `shore.gdshader`: change both or it jumps.
- Only a place's `surface` reads the screen, the most expensive thing there is. What hardly changes is painted once
  (`scene/still.gd`). `Specks` needs `canvas_item_set_custom_rect`. `fwidth` of a `fract()` draws seams.
- `play.mjs` can't hold the mouse: import `launch, openGame` from it. The slow renderer stretches time (steps are capped
  at 0.1 s): hold the tide's button for 15 s, wait 25 s for a gesture to end alone.

## Learned from the web

- [Golden cookies](https://cookieclicker.wiki.gg/wiki/Dragonflight) are deep because effects combine: hence the play,
  then the golden catch. They vanish after 13 s, and [add-ons click them for people](https://addons.mozilla.org/en-US/firefox/addon/golden-bonus-cookies-autoclick/reviews/?score=5): hence ours waits.
- [Catching fish](https://practiceflip.substack.com/p/exploring-fish-catching-mechanics): input must matter and one
  mechanic gets stale. Hence a gesture per depth, short and without failure.
- [Gnorp Apologue, reviews](https://vaporlens.app/app/1473350/the_gnorp_apologue): builds are loved, unexplained
  mechanics are not. Hence one plain sentence per bud and per gesture.
