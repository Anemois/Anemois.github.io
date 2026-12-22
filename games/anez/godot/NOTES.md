# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 1 (2026-12-22) started before `PLAN.md` existed, and built a whole small run alone: orders 1 and 3, part of 4.

- **Order 1, horde and gun: mostly done.** Barricades visibly send the horde another way (tested, and seen in the
  browser), and a shot knocks a hole in the crowd. Not proven: "300 on screen run smoothly". The limit is 250 alive, play
  reaches about 140, and there is only a slow software renderer here. A rules step takes about 0.8 ms with 250 alive, so
  the picture is the open question. Nobody has seen it at full speed or heard it yet.
- **Order 2, a friend in it: not started, and the next thing to do.** See the list below.
- **Order 3, day and night: the loop is there** (three nights, bus, win or lose, Again). Not proven: that a good day wins the
  night. The test bot never builds and still wins about half its runs. A bot that builds should do clearly better.
- **Order 4, noise: only the firecracker.** Gunfire does not draw them yet.
- Also weak: the run to the bus is short and easy, and night 3 could come in bigger surges.

For order 2: `World.new(n)` and `step({id: Order})` already take several players, and planks are shared. Still to do:
`main.gd` follows `players[0]` everywhere (needs "my id"); hit-stop pauses the simulation, so it must become something only
the picture does; pausing can't stop the world for friends; a snapshot is the horde arrays plus `events`; downed and
revive instead of dying at once; more bodies for more players; the card should wake the relay and say friends can join.

## The game now

One rainy block as a toy diorama: ink-blue dark, amber lamps, pale heads, one yellow raincoat, text like a stencilled
emergency notice. By day (45 s) you place barricades, and glowing chevrons on the asphalt show the way tonight's horde
will take. At night (92 s) 120, 220, then 350 come in four surges from 1, 2, then 3 entrances. Shotgun, shove,
firecracker lure, exploding barrels, and a generator that keeps the lamps on. After night 3, reach the bus.

- `sim/` is all the rules, with no nodes. `view/` only reads the world and its `events`. `main.gd` has input and the 30 Hz loop.
- For pictures and tests: `?dev=day1`, `night1` to `night3` or `bus`, plus `&bot` (plays itself), `&calm` (can't die) and
  `&numbers` (or F3: fps, step time, bodies).
- Best result in `user://anez.json`, `version` 1. It survives a reload (tried in the browser).

## Traps

- MultiMesh in Compatibility: with custom data but no colours, the instance colour is garbage. Turn both on (20 floats a
  body).
- Our own light needs values well above 1 by day, because colours are made linear.
- The click that starts or resumes the game must be released before it counts (`let_go` in `main.gd`).
- Houses are cut off where their walls stand on the ground (`street.gdshader`, by the lamp map's alpha), so a roof never
  hides the street behind it. A new solid thing that could hide bodies needs the same.
- In the headless browser about 40 s of waiting is only 15 to 20 s of a night.
- `dev/site/smoke.mjs` failed at line 42 before the new card too: it checks the card before it has slid open. With a
  short wait after each click it passes.

## Learned from the web

Nothing yet.
