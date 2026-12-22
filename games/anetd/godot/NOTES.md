# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 1 (2026-12-22) started before `PLAN.md` was there, and built the whole loop from nothing.

- **Order 1, a wave that feels great: done, I think.** In the web build a tower placed at the start won wave 1 in under
  25 seconds. Every pop has cloth scraps, a coin that flies to the counter and a sound. Doubt: nobody has heard the
  sounds, only their levels were checked.
- **Order 2, wind that matters: begun, not done.** The wind bends the route and moves every reach except the lantern's.
  At first that decided nothing, because long reaches covered the route from anywhere. All ranges are now 65% of what
  they were. Bots buying the same towers at the same moments, losses before wave 23, nine seeds: random spots went from
  3.3 to 10.4 on average, good spots from 3 to 5. Honest limits: that is one careful bot, one of the nine still beat it,
  and before wave 20 the difference is small (5.0 against 3). It measures placement, not wind: the "same layout wins in
  one wind and loses in another" test does not exist yet. Do that next. Shrinking further is no answer: at 50% the
  careful bot got stuck on wave 22.
- **Order 3, upgrades: mostly there.** Most levels change what a tower does. A Whirl clumps balloons for lightning, cold
  makes pops spread, a Beacon electrifies darts. Weak ones: the second level of Beacon, Whirl and Ember rain is only a
  bigger number.
- **Order 4: waves roll on by themselves**, but only while the page is open. No ascension, nothing for time away.
- Balance: the careful bot clears waves 1 to 18 at the first try, reaches 23 after 16 minutes and 28 after 24. A swift
  rush comes every 5th wave (19, 24), and 19 is where it first loses. After 28 nothing is tested. No person has played it.
- Speed on a real graphics card is unknown. The headless browser draws 6 to 12 fps in software; scripts take 1 to 2 ms
  a frame, 3 to 8 ms at wave 38 with 26 full towers.
- Not tried: real phones, Safari, Firefox, windows taller than 16:9.
- Idea of my own: something to do by hand in a long wave, such as a gust the player aims, on a slow cooldown.

## The game now

One map, endless waves, 20 lives a wave. Four towers (Needler, Bellows, Storm lantern, Mortar) with two paths of three
levels; plain, swift and plated balloons, and an airship every 10th wave. The wind follows from the wave number, so a
restarted wave has the same one; waves 1 and 2 are calm. A lost wave restarts with your gold, and the harbour lends some
more each time, so nobody stays stuck.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. Every number is in `rules/tuning.gd`.

A new tower: an entry in `tuning.gd` (and `TOWER_ORDER`), a function in `battle.gd`, a drawing in `view/atlas.gd`, a
branch in `view/towers_view.gd`.

## Traps

- Later waves, on localhost only and without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"`.
- `demo.gd` is the bot. It also balances the game in the tests, so a change to it moves the numbers above.
- One bot run says little: luck moves it by several losses. Compare several seeds, up to wave 23 or so (`placement()` in
  the tests), and check a tuned number on seeds that were not used to choose it.
- The save is written at a wave's start and at each purchase, so a reload goes back to the start of the wave.
- `test/run.gd` prints how both bots did, but `kit.py` only shows errors: run Godot with that script to read it.

## Learned from the web

Nothing yet.
