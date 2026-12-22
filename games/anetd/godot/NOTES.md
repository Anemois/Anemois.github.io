# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 2 (2026-12-23) worked on order 2.

- **Order 1, a wave that feels great: still holds.** One Needler won wave 1 in under half a minute in the web build.
- **Order 2, wind that matters: done, with one doubt.**
  - The air is a river: thin and fast where it runs with the wind, wide and slow against it. A wind moves the killing
    ground, the whole trip takes as long as in calm air.
  - Towers can be dragged for free. In a fight that is a plan for the next wind, and all planned towers sail when the
    wave is won. Towers that will miss the next route carry a small mark, and the wind panel counts them.
  - A lost wave says why ("3 of 3 towers hardly touched them in this wind") and gives 10 s to act.
  - Proof, `the_wind_decides()` in the tests: five towers win wave 8 in a northerly, lose it in a southerly, and win that
    too after two of them moved, for the same gold.
  - Losses before wave 21, three careful bots together: 17 without moves, 4 with them (`moving_helps()`).
  - **The doubt:** up to wave 9 a sensible layout wins in all 8 winds. Wind starts to decide around wave 12 (waves 6
    to 18: 104 of 120 wind and wave pairs won, 7 of 15 layouts lose in some wind). Kind to newcomers, perhaps too late.
- **Order 3, upgrades: mostly there, open.** The second level of Beacon, Whirl and Ember rain is only a bigger number.
- **Order 4: open.** Waves roll on while the page is open. No ascension, nothing for time away.
- Balance moved: gentler waves before 8, bigger ones after, faster balloons sooner, 4 more gold a wave, a bigger loan
  after a loss. The careful bot that never moves a tower now loses once each at 12, 14 and 19, and reaches 23 after 18
  minutes. A newcomer bot (random spots, no moves) is at 11 after 5 to 9 minutes, and can lose wave 5 up to four times.
- Westerly and easterly winds look less dramatic than northerly and southerly, because the route mostly runs to the right.
- No person has played it, nobody has heard the sounds. Not tried: real phones, Safari, Firefox, a real graphics card.
- Idea of my own: something to do by hand in a long wave, such as a gust the player aims, on a slow cooldown.

## The game now

One map, endless waves, 20 lives a wave. Four towers (Needler, Bellows, Storm lantern, Mortar) with two paths of three
levels; plain, swift and plated balloons, and an airship every 10th wave. The wind follows from the wave number, so a
restarted wave has the same one; waves 1 and 2 are calm. A lost wave restarts with your gold plus a loan that grows, so
nobody stays stuck.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `rules/outlook.gd` knows what each tower reaches in this wind and the next. Every
number is in `rules/tuning.gd`, except the route's own in `rules/route.gd`.

A new tower: an entry in `tuning.gd` (and `TOWER_ORDER`), a function in `battle.gd`, a drawing in `view/atlas.gd`, a
branch in `view/towers_view.gd`.

## Traps

- Later waves, on localhost only and without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"`.
- `play.mjs` can't hold a drag for a picture: import `launch, openGame, perform` from it and use `page.mouse` yourself.
- A reach that drifts downwind moves along with the route and cancels the wind. That is why Needler and Bellows drift
  little now: raising `drift` brings "any wind is fine" back.
- A balloon's way is not pace times time any more: use `route.ahead(d, pace * seconds)`.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`. Tests set a wind with `battle.forecast[wave]` before `enter_wave`.
- `battle.late()` is cached: whatever changes towers or winds must raise `battle.changes`.
- `demo.gd` is the bot, and balances the game in the tests. Its luck swings by several losses, so compare several
  (`Bot.taste` makes different careful ones) and check a tuned number on seeds not used to choose it.
- `test/run.gd` prints the bots' reports, but `kit.py` only shows errors: run Godot with that script to read them. The
  tests take about 40 s and a build about 60 s.

## Learned from the web

- Into the Breach shows every consequence on the board before it happens, and drops ideas that can't be shown: hence the
  lit stretches and marks. https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- Bloons TD 6 made its tower mover cheaper to use over time because players used it too little, and ignores the tower's
  own footprint: hence free moves and small nudges. https://www.bloonswiki.com/Support_Chinook_(BTD6)
- Defender's Quest wants thinking, not reflexes, so everything works while paused.
  https://gamedeveloper.com/design/optimizing-tower-defense-for-focus-and-thinking---defender-s-quest
