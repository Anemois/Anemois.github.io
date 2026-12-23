# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 6 (2026-12-24) worked on order 1. **Its first line is met on unseen seeds, the other two nearly.** 2 to 4 are open.

- **Now:** each wind makes a **lull** and **rapids**. Swift ones hang still in the lull and race elsewhere. Plates open at
  any hit in the rapids, elsewhere mainly to a Long lance or Grand finale. Most waves have one leading kind. Both waves'
  balloons stand beside their winds, the weak stretch is lit on the pale river, one or two towers get a bold ring, and a
  drag says "wave 9, +40% against the swift ones". Bot and screen use the same judgement (`Outlook.gain`).
- **Lazy line, seeds 601, 602, 811 to 813 (tuned on 11 to 14):** of 86 lost winds the thoughtless drag wins 39 (45%), two
  chosen moves 72 (84%), one 59 (69%). Before, on 601 to 605: lazy 54 of 65 (83%). "Chosen" is now picked once by the
  judgement, not tried in advance. The margin is thin: softer numbers gave lazy 52% over eight seeds, 811 to 813 among them,
  so only 601 and 602 judge the final ones quite fresh (lazy 47%, chosen 82% of 34).
- **Moves a wave:** 1.44 to 2.00, 1.6 on average over eight games (was 2.0 to 2.3). A bot with only one a wave lost twice
  as often (28 to 14, on the softer numbers): not "usually enough" yet, above all in swift waves from 22 on.
- **Losses in a row:** at most 2 in 7 of those 8 games, 3 in one (seed 821, wave 23). Partly by a new rule, not by balance:
  from the third try on a wave is a quarter weaker each time. Say if you don't want that.
- **The three broken things are fixed:** a refused drop says why; for the first 5 s of a wave a moved tower still sails for
  that wave, and every drop says for which; no tower can stand under the tip or the bar any more.
- **Doubts:** the judgement ignores a Chain lantern's arcs, so its percentage there is too low. The bold ring can sit on a
  tower that does reach the river (an arrow, not a cross). Nobody has tested these signs. Plated waves are hard in
  calm air, which has no rapids. Ships were not balanced again; the rise only got a fuller purse (1.5, was 1.3).
- Not tried by anyone: the sounds, touch, phones, Safari, Firefox, a real graphics card, a tab that is really hidden.

## The game now

Endless waves, 20 lives each, and a river whose course the wind decides; waves 1 and 2 are calm. Four towers (Needler,
Bellows, Storm lantern, Mortar) with two paths of three levels; plain, swift and plated balloons, and an airship every
10th wave. Wind and leading kind follow from the wave number; a ship's course replaces only the wind. Towers move for free:
in a fight that is a plan for the next wave. A lost wave restarts with your gold plus a loan that grows. Every rise brings
a pennant, a brighter lamp (all hits harder) and another sky.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `arms.gd` is what each tower does, `bonds.gd` what towers do together, `route.gd` the
river with lull, rapids and a pace per kind, `waves.gd` who comes, `outlook.gd` what a place and a move are worth,
`courses.gd` the ships, `away.gd` the pay for time away, `ascent.gd` the rise, `pennants.gd` the standing rules,
`view/deeds.gd` and `view/advice.gd` what is shown before it happens. Numbers are in `tuning.gd` or atop their own file.
A new tower: `tuning.gd` (and `TOWER_ORDER`), `arms.gd`, `view/atlas.gd`, `view/towers_view.gd`, `OPENS` in `outlook.gd`.

## Traps

- **The judge** is `test/judge.gd` (whole games, layouts in 8 winds with the lazy line, margins; usage at its top), and
  `the_wind_decides` in `run.gd` its short form. One seed says little: lazy won 35% to 60% with the same rules.
- A save brings its own winds: set `battle.forecast` after `Save.unpack`, or all 8 winds are secretly the same one.
- On localhost, without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave, `show=fence`
  a scene for one upgrade (`SCENES` in `demo.gd`), `ships=1`, `away=60`, `rise=1`, `pennants=headwind,lone` the rest.
- `play.mjs` can't hold a drag: import `launch, openGame` and use `page.mouse`. To test being away, shift `Date.now`.
- A reach that drifts downwind moves along with the route and cancels the wind: keep `drift` small.
- A balloon's way is not pace times time: use `route.ahead(d, pace * seconds, b.ride)` and `Ascent.hurry`.
- Whatever pushes back can hold a kite in the lull for ever. `Outlook.turn_to` without a wave number sees only plain ones.
- To try numbers while a build runs: copy the project, `godot --headless --path X --import` once, and judge the copy.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`, and `battle.moves_for()` for the wave a move is meant for.
- A break can last 25 s or nearly for ever: test `break_time > Tuning.BREAK_TIME`, not `tries > 0`.
- Whatever changes towers or winds must raise `battle.changes`: `late()` and `fences()` are cached.
- The bot (`demo.gd`) swings by several losses: compare several. Used up: seeds to 105, 601 to 605, 811 to 825.
- `kit.py` only shows errors: for the reports run Godot with `test/run.gd` in a terminal (`script -qc`), with
  `-- thorough` for four winds or `-- sky` for ships and rises alone. A build takes 2 minutes: run it in the background.

## Learned from the web

- Into the Breach shows every consequence on the board before it happens: hence the previews, also for ships.
  https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- An enemy that one tower alone can beat is a tax, not a decision, and range outweighs damage (Defender's Quest): hence
  several answers to every kind, and rivers further apart than any reach.
  https://gamedeveloper.com/design/optimizing-tower-defense-for-focus-and-thinking---defender-s-quest
- Kingdom Rush announces who comes, and holds the fast instead of outgunning them: hence kites that hang still.
  https://www.gamedeveloper.com/design/kingdom-rush---the-wonderful-campaign-level-design
- Arknights draws the enemies' way as one bold line before they come: hence the next river as a band, not dots.
  https://arknights.fandom.com/wiki/Pathing
