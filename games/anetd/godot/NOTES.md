# AneTD (Godot remake)

It must stay a tower defence game.

## Anemois's wishes (from the first AneTD)

- Balloon-style enemies on a path, and towers placed anywhere, not on fixed pads.
- Click a tower to upgrade it along a choice of paths.
- It runs on its own: every wave is a level, clearing one moves on, dying restarts that wave. Gold comes from kills.
- An ascension (prestige) layer.
- A clean, minimal style.

## For the director

Run 3 (2026-12-23) worked on order 3.

- **Orders 1 and 2 still hold.** One Needler won wave 1 in the web build, `the_wind_decides()` and `moving_helps()` pass.
- **Order 3, upgrades: done, with doubts about how sharp some paths are.** Every level brings a rule of its own.
  - Long lance flies across the whole sky, then pulls balloons back. Flurry winds up in a crowd, then fires a ring.
  - Cold front's frost spreads by pops, then freezes. Whirl shares wounds, then flings all it held back up the route.
  - Chain makes arcs between lanterns that strike what crosses, then fork. Beacon shares gifts (cold, fire, armour
    breaking), then turns a beam that doubles damage. Grand finale walks downwind, then rolls up the route. Ember rain
    rides the current, then grows with pops.
  - The panel says where each level wants to be. Pointing at a path shows it on the field before you pay, and an arc
    snaps on while you drag a lantern.
  - Proof: `choices()` in the tests plays each path at levels 2 and 3 in six places and with six partners. The advised one
    beats the median of the others by a quarter or more, and the two paths of a tower want different things.
  - **How far to trust that:** the rules, the advice and the test were all tuned until they agreed. "Better than the
    median" is not "best": Whirl 2 does better in a mixed group than with a lance alone, Whirl 3 better at wide air than
    behind the guns, Flurry 2 slightly better on a long line than at wide air. Judge these three by playing.
- **Balance:** layers harden 12.5% a wave (was 11.5%), as the new rules made it easier. It is still a bit easier: three
  careful bots lose 11 times before wave 21 without moves and 3 with them (was 17 and 4). The careful bot reaches 23
  after 16 minutes, the newcomer bot after 23. Bots buy mostly first levels, so levels 2 and 3 are the least proven.
- **Order 4: open**, and the next one. No ascension, nothing for time away.
- The doubt from run 2 stays: up to wave 9 a sensible layout wins in all 8 winds, the wind decides from about 12.
- No person has played it and nobody has heard the sounds, six new ones included. Not tried: touch, phones, Safari,
  Firefox, a real graphics card.
- Idea: a Beacon whose towers may sail in the middle of a wave, for something to do by hand in a long one.

## The game now

One map, endless waves, 20 lives a wave. Four towers (Needler, Bellows, Storm lantern, Mortar) with two paths of three
levels; plain, swift and plated balloons, and an airship every 10th wave. The wind follows from the wave number, so a
restarted wave has the same one; waves 1 and 2 are calm. Towers move for free: in a fight that is a plan for the next
wind. A lost wave restarts with your gold plus a loan that grows, so nobody stays stuck.

`main.gd` joins rules, view, sound and input. `rules/` has no nodes: `battle.gd` runs in fixed steps and lists events,
which the view and the sound read. `rules/arms.gd` is what each tower does, `rules/bonds.gd` what towers do together
(arcs, gifts), `rules/outlook.gd` what each reaches in this wind and the next, `view/deeds.gd` draws all that is shown
before it happens. Every number is in `rules/tuning.gd`, except the route's own in `rules/route.gd`.

A new tower: an entry in `tuning.gd` (and `TOWER_ORDER`), a function in `arms.gd`, a drawing in `view/atlas.gd`, a
branch in `view/towers_view.gd`.

## Traps

- On localhost only and without touching the save: `--query "wave=14&gold=2000&demo=1&speed=2"` starts a later wave, and
  `show=fence` (see `SCENES` in `demo.gd`) a small scene for one upgrade. Balloons need about 10 s to get there.
- `play.mjs` can't hold a drag for a picture: import `launch, openGame` from it and use `page.mouse` yourself.
- A reach that drifts downwind moves along with the route and cancels the wind: keep `drift` small.
- A balloon's way is not pace times time: use `route.ahead(d, pace * seconds)`.
- Ask `battle.wind_of(wave)`, not `Wind.vector(wave)`. Tests set a wind with `battle.forecast[wave]` before `enter_wave`.
- Whatever changes towers or winds must raise `battle.changes`: `late()` and `fences()` are cached.
- Damage is flat but layers harden, so "tears a layer" must be multiplied by `hp_max`.
- A `_draw` runs once before the first `update()`, when `battle` is still null.
- `demo.gd` is the bot, and balances the game in the tests. Its luck swings by several losses, so compare several
  (`Bot.taste`) and check a tuned number on seeds not used to choose it.
- `kit.py` only shows errors: to read the reports, run Godot with `test/run.gd` in a terminal (`script -qc`), with
  `-- thorough` to measure both winds. The tests take about 100 s and a build 2 minutes: run it in the background.

## Learned from the web

- Into the Breach shows every consequence on the board before it happens: hence the previews, lit stretches and marks.
  https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
- Bloons TD 6 made its tower mover cheaper because players used it too little: hence free moves.
  https://www.bloonswiki.com/Support_Chinook_(BTD6)
- A developer found that three of twelve upgrades made no difference to how far a run got: hence `choices()`.
  https://developer.apple.com/forums/thread/842872
- Kingdom Rush cut its abilities to two a tower so that each feels unique, and players there miss explanations in the
  game: hence the line that says where. https://steamcommunity.com/app/2849080/discussions/0/4515506448135835257
