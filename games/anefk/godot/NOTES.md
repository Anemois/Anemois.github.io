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

- Order 1 (a pool worth watching): **done**, one part differently: creatures eat and grow, but they hatch instead of
  splitting. Checked in the web build: a fresh player catches light and hatches a Glim within 15 s; a reload keeps
  the pool; a clock moved 5 h ahead brings the away panel with the right gains. The frame rate on a real graphics card is unknown.
- Order 4 (clicking stays worth it): half there. Hand and pool together earn about 2.5x the pool alone in the
  simulation, and moondrops only go to the hand. Shine (+10%) and Echo (+15%) still only add numbers.
- Order 2 (one long arc): the times are printed by `test/run.gd` (Glim 14 s, Frill 1 min, Jelly 7 min, Star 30 min,
  Ribbon 2 h 40, Ray 11 h 20). Six depths, not three. Still missing: anything new between about 3 h and 11 h.
- For Anemois at the merge: `dev/site/smoke.mjs` ends by clicking the old AneFK's Constellation button (`.af-chart`),
  which is gone with the old card. That check needs new lines; workers may not edit `dev/`.

## The game now

A tide pool at night seen from straight above, the moon reflected in it. Hold to gather motes, let go to catch them:
more in one catch pay more each. Six species (Glim, Frill, Jelly, Star, Ribbon, Ray), each a shader and a way of
moving. They molt at 25, 50, 100, 150... for a big multiplier. Light earned makes the pool deeper, which shows the next
species and moves the rocks back. Three hand upgrades (Reach, Shine, Echo), moondrops, sound made in code. Time is
counted by wall clock; while away, moondrops wash in and free creatures hatch (kept apart from bought levels, so they
raise no price). The save (version 1) already keeps light earned this tide apart from light earned ever.

All numbers are in `rules/balance.gd`. `--query "demo=1"` to `4` and `demo=away` open prepared pools, on localhost only.

## Problems

- Nobody has heard the sound yet: levels and the ambience loop are a guess.
- The headless browser draws 7 to 8 frames a second at 1280x720, mostly the water pass. Compare later runs with that.
- Late pools look crowded: creatures ignore each other and overlap. The moon hides what swims under it.
- The first two species fall from 29% of the income at 8 h to 5% at 20 h.
- Closing the page can lose the last seconds of catches and buys (the browser stores the save a moment later).
- The first half minute, before a few Glims swim, is a bit grey and empty.
- Touch goes through Godot's mouse emulation and is untested.

## Next ideas

1. Fill 3 h to 11 h: strong hand upgrades that change how a catch works, a helper that gathers motes only (the old
   seekers), species that help each other when they swim close.
2. The tide goes out: prestige for pearls and a small tree, whose nodes change how the pool behaves.
3. Creatures that keep their distance, school, and react to each other. Small ones that grow up over time.
4. Something each night to come back for, in the pool itself (a rare visitor, the moon's phase).
5. Export and import of the save.

## Traps

- Browsers stop a hidden tab: never count time with `delta`, only with the clock (`main.gd`).
- The floor, rocks and plants are drawn once and kept as pictures (`scene/still.gd`). Repainting them every frame while
  the pool deepens halves the frame rate.
- The `.gd.uid` files belong in git.

## Log

- 2026-12-22 23:07: first playable version, homepage card, tests with a simulated player.
