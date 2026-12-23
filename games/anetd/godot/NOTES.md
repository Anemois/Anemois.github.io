# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 5 (2026-12-23) worked on order 1 of the new list. **Done by both lines, on unseen seeds.** 2 to 4 are open.

- **Why one layout beat every wind:** the route swung 110 px, a reach is 200 to 300 px across, so a tower in the middle
  touched it in all winds; and both ends stood still, so a seat before the harbour was good for ever.
- **What changed:** eight winds, eight rivers (`RIVERS` in `route.gd`) further apart than a tower reaches. No building
  near the harbour. Mortars no longer drift after the river, embers and arcs reach less far and hit harder. Only then
  the scale: layers harden by 13% a wave instead of 12.5%, waves last a little longer, a break 6 s. The next river is a
  pale band, towers that will miss it wear a broken ring, and a drag says "next 1.9 s, was 0.0 s".
- **20 layouts from whole games, seeds 401 to 405, waves 6 to 24:** 18 lose in two or more winds (yours: 2 of 18 lost in
  any). Moving one or two towers wins 71 of the 74 lost winds.
- **Strongest paths, five fresh seeds (301 to 305), until wave 25:** never moving 65 losses in 25.3 minutes, moving 11
  losses in 18.7, with 2 moves a wave. The old build, on seeds 101 to 105: 3 losses against 0.
- **Doubts:**
  - Some waves are walls: on seed 304 wave 19 beat the moving bot 6 times, the other 11 times. Thrilling or tiresome?
  - Late layouts often lose in 5 to 7 of 8 winds: look whether moving still feels like a choice, not a duty.
  - Long lance 2 sees the whole sky and shrugs at the wind: 24 losses on two seeds without moves, 19 with.
  - "Won after a move" tries the best places of the four idlest towers. A person finds them less surely.
  - There are still 16 to 18 towers by wave 23. Fewer and heavier ones could make each move matter more.
- **Not looked at again:** ships and the rise were balanced on the old route. Their tests pass, no more than that.
- Not tried by anyone: the sounds, touch, phones, Safari, Firefox, a real graphics card, a tab that is really hidden.

## The game now

Endless waves, 20 lives each, and a river whose course the wind decides; waves 1 and 2 are calm. Four towers (Needler,
Bellows, Storm lantern, Mortar) with two paths of three levels; plain, swift and plated balloons, and an airship every
10th wave. The wind follows from the wave number unless a ship's course replaces it. Towers move for free: in a fight
that is a plan for the next wind. A lost wave restarts with your gold plus a loan that grows. Every rise brings a
pennant, a brighter lamp (all hits harder) and another sky.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `arms.gd` is what each tower does, `bonds.gd` what towers do together, `outlook.gd`
what each reaches in this wind and the next, `courses.gd` the ships, `away.gd` the pay for time away, `ascent.gd` the
rise, `pennants.gd` the standing rules, `view/deeds.gd` all that is shown before it happens. Numbers are in `tuning.gd`,
or at the top of the subject's own file.
A new tower: an entry in `tuning.gd` (and `TOWER_ORDER`), a function in `arms.gd`, a drawing in `view/atlas.gd`, a
branch in `view/towers_view.gd`. A new pennant: an entry in `pennants.gd`, and for damage or speed a line in `apply`.

## Traps

- **The judge of the wind** is `test/judge.gd` (whole games, layouts in 8 winds, margins, spots; usage at its top), and
  `the_wind_decides` in `run.gd` is its short form. A game takes 5 to 15 s; two at once fill the machine.
- A save brings its own winds: set `battle.forecast` after `Save.unpack`, or all 8 winds are secretly the same one.
- Health alone moves all winds together. First look at best / worst in `judge.gd -- margin`, then at the scale.
- On localhost only and without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave,
  `show=fence` a small scene for one upgrade (`SCENES` in `demo.gd`), `ships=1`, `away=60`, `rise=1` (wave 18
  or later) and `pennants=headwind,lone` the rest. Balloons need about 10 s to get there.
- `play.mjs` can't hold a drag: import `launch, openGame` from it and use `page.mouse`. To test being away with a real
  save, shift `Date.now` in the page. The browser stores a save 2 to 3 s late.
- A reach that drifts downwind moves along with the route and cancels the wind: keep `drift` small.
- A balloon's way is not pace times time: use `route.ahead(d, pace * seconds)` and `Ascent.hurry`.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`, and `battle.moves_for()` for the wind a moved tower is meant for.
- A break can last 25 s or nearly for ever: test `break_time > Tuning.BREAK_TIME`, not `tries > 0`.
- Whatever changes towers or winds must raise `battle.changes`: `late()` and `fences()` are cached.
- `return x if a else [] as Array[Dictionary]` gives an untyped array and fails only while running.
- The bot (`demo.gd`) swings by several losses: compare several, and check on seeds not used for tuning.
- `kit.py` only shows errors: for the reports run Godot with `test/run.gd` in a terminal (`script -qc`), with
  `-- thorough` for four winds or `-- sky` for ships and rises alone. A build takes 2 minutes: run it in the background.

## Learned from the web

- Into the Breach shows every consequence on the board before it happens: hence the previews, also for ships.
  https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- Range outweighs damage and rate of fire (Defender's Quest): hence rivers further apart than any reach.
  https://gamedeveloper.com/design/optimizing-tower-defense-for-focus-and-thinking---defender-s-quest
- Arknights draws the enemies' way as one bold line before they come: hence the next river as a band, not dots.
  https://arknights.fandom.com/wiki/Pathing
