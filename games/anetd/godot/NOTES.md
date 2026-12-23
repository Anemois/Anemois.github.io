# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 4 (2026-12-23) worked on order 4. Orders 1 to 3 still pass their tests. **There is no open order left.**

- **Order 4: done, but only bots have judged the balance.**
  - Away: a closed page or a sleeping tab pays gold (an hour is 6 waves' worth, four hours 12, at most 18). After 15
    minutes three ships wait too: each brings the winds of the next 5 waves and a cargo. Pointing at one shows its first
    route on the field and marks the towers that would miss it. Taking one is the decision. They also come after every
    airship, and then the game goes on until the player looks.
  - The rise: from wave 18 the harbour may rise. Towers and gold stay below; one of three pennants (standing rules, eight
    in all) is kept. The new run starts at half the wave with a full purse, and nothing comes before Start.
- **Measured with the careful bot:** first rise after 10 minutes; back at the old wave in about 4 (Loose anchors 5); an
  hour away is worth about 3.5 minutes of play.
- **Weak:**
  - No test compares the courses. Calm and Trade may both be the safe pick: look whether you ever take the storm.
  - Close ranks is mild. Loose anchors works, but nothing shows that it is worth taking.
  - Only the first rise is balanced, and after eight rises there are no pennants left, so no further one.
  - Fresh sails and Old anchors may be chores (move every wave, never move): judge by playing.
- **Older doubts that stay:** up to wave 9 a sensible layout wins in all 8 winds. Levels 2 and 3 of the upgrades are
  proven by tests tuned together with the rules; judge Whirl 2, Whirl 3 and Flurry 2 by playing.
- Not tried by anyone: the sounds (now also horn and rise), touch, phones, Safari, Firefox, a real graphics card, a tab
  that is really hidden (the page's clock was moved instead).
- Idea for later: heights that differ in more than colour, for example a sky with two routes.

## The game now

One map, endless waves, 20 lives a wave. Four towers (Needler, Bellows, Storm lantern, Mortar) with two paths of three
levels; plain, swift and plated balloons, and an airship every 10th wave. The wind follows from the wave number unless a
ship's course replaces it; waves 1 and 2 are calm. Towers move for free: in a fight that is a plan for the next wind. A
lost wave restarts with your gold plus a loan that grows. Every rise brings a pennant, a brighter lamp (all hits harder)
and another sky.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `arms.gd` is what each tower does, `bonds.gd` what towers do together, `outlook.gd`
what each reaches in this wind and the next, `courses.gd` the ships, `away.gd` the pay for time away, `ascent.gd` the
rise, `pennants.gd` the standing rules, `view/deeds.gd` all that is shown before it happens. Numbers are in `tuning.gd`,
or at the top of the subject's own file.

A new tower: an entry in `tuning.gd` (and `TOWER_ORDER`), a function in `arms.gd`, a drawing in `view/atlas.gd`, a
branch in `view/towers_view.gd`. A new pennant: an entry in `pennants.gd`, and for damage or speed a line in `apply`.

## Traps

- On localhost only and without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave,
  `show=fence` a small scene for one upgrade (`SCENES` in `demo.gd`), `ships=1`, `away=60`, `rise=1` (wave 18
  or later) and `pennants=headwind,lone` the rest. Balloons need about 10 s to get there.
- `play.mjs` can't hold a drag for a picture: import `launch, openGame` from it and use `page.mouse` yourself.
- To test being away with a real save, shift `Date.now` in the page. The browser stores a save 2 to 3 s late.
- A reach that drifts downwind moves along with the route and cancels the wind: keep `drift` small.
- A balloon's way is not pace times time: use `route.ahead(d, pace * seconds)` and `Ascent.hurry`.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`, and `battle.moves_for()` for the wind a moved tower is meant for.
- A break can last 25 s or nearly for ever: test `break_time > Tuning.BREAK_TIME`, not `tries > 0`.
- Whatever changes towers or winds must raise `battle.changes`: `late()` and `fences()` are cached.
- Damage is flat but layers harden, so "tears a layer" must be multiplied by `hp_max`.
- `return x if a else [] as Array[Dictionary]` gives an untyped array and fails only while running.
- `demo.gd` is the bot, and balances the game in the tests. Its luck swings by several losses, so compare several
  (`Bot.taste`) and check a tuned number on seeds not used to choose it.
- `kit.py` only shows errors: for the reports run Godot with `test/run.gd` in a terminal (`script -qc`), with
  `-- thorough` for both winds or `-- sky` for ships and rises alone. A build takes 2 minutes: run it in the background.

## Learned from the web

- Into the Breach shows every consequence on the board before it happens: hence the previews, also for ships.
  https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- Players leave The Perfect Tower II over "boring and grindy, a repetitive upgrade loop": hence a rise gives a rule.
  https://vaporlens.app/app/1197260/the_perfect_tower_ii/stats/analysis
- Reward the best run, not the sum of all: resetting at the same point gives nothing.
  https://gamedeveloper.com/design/the-math-of-idle-games-part-iii
