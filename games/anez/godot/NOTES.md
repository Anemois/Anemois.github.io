# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 2 (2026-12-23) worked on orders 1 and 2.

- **Order 1, horde and gun: done, except alone.** With 310 alive the browser build needs 2.5 ms per rules step and 1.2 ms for
  the rest of the scripts, 40 draw calls. Two bots together saw 298 at once on night 3. Alone the most is about 143, although
  the last surge is bigger now: with 420 bodies the solo bot won 0 of 5 runs, with 350 it wins 3 of 5. Your call.
- **Order 2, a friend in it: done, up to four.** Played over the real relay in the browser: host and guests have the same
  bodies in the same places (99 % within 0.1 m, worst 0.7 m), with 21 to 27 KB/s per guest at 300 alive. A guest leaving
  does nothing to the others, and when the host leaves every guest plays on alone in their copy of the night.
- **How to play it with two:** `--tabs 2` can't pass on the random room code, so use
  `node games/anez/godot/test/friends.mjs "wait 5; both night" --host "dev=night2&bot&calm" --guest "bot"` (steps and options
  are at its top; `--guests 3` for four players, `--size 480x270` is much quicker here).
- **Probably too easy together.** Two bots won 4 of 4 runs and never went down. Each extra player adds 60 % more bodies.
- **Order 3 is still not proven:** nobody has shown that a good day wins the night. The bot never builds.
- **Order 4:** still only the firecracker. Gunfire doesn't draw them.
- **Never tried for real:** 60 fps on a real graphics card, a real internet line, the Render relay (blocked here), hearing it.
- Also weak: the run to the bus is short and easy. A guest gets no hit-stop for a multi-kill, because the kills come a moment
  after the shot.

## The game now

One rainy block as a toy diorama: ink-blue dark, amber lamps, pale heads, raincoats, text like a stencilled emergency
notice. By day (45 s) you place barricades, and glowing chevrons on the asphalt show the way tonight's horde will take. At
night (92 s) 120, 220, then 350 come in four surges from 1, 2, then 3 entrances. Shotgun, shove, firecracker lure,
exploding barrels, and a generator that keeps the lamps on. After night 3, reach the bus.

With friends: the host is on the street at once and friends drop in whenever they like, by code or link. Coats and callouts
in yellow, red, blue, green. Who falls bleeds out in 28 s (then 19, then 14) unless a friend holds E for 2.6 s; the dead come
back at dawn. All must be ready to start a night early.

- `sim/` is all the rules, with no nodes. `view/` only reads the world and its `events`. `net/`: `host.gd` and `mirror.gd` (a
  guest's copy of the World, so `view/` draws it like any other) know no sockets, `wire.gd` packs, `relay.gd` is the line,
  `page.gd` what only the browser can do. `main.gd` ties them together (its friends part could move out, it is long).
- For pictures and tests: `?dev=day1`, `night1` to `night3` or `bus`, plus `&bot`, `&calm` (can't die), `&crowd=300`, `&numbers`
  (or F3), `&host`, `room=CODE`, `&down=1` (knocks that player down; not with `calm`).
- Best result in `user://anez.json`, `version` 1.

## Traps

- Raise `Wire.VERSION` whenever the wire format or the rules change.
- A guest's body on the host moves only when an order arrives (up to three a step). That is why the guest's own reckoning
  comes out the same: don't make it "repeat the last order".
- The relay closes on binary frames, so snapshots are base64 text.
- On the web a `WebSocketPeer` opens between two polls: comparing the state before and after `poll()` misses it.
- Compare what `JavaScriptBridge.eval` returns as strings; `== true` failed.
- A hidden tab stops the engine, which would freeze everybody's game. `page.gd` keeps it going with a worker that is asked for
  one tick at a time; a plain interval piled up and killed the page.
- `Marshalls` and `JSON.parse_string` print errors on bad input, and `kit.py` counts them: use `Wire.to_bytes`, `Wire.to_json`.
- MultiMesh in Compatibility: with custom data but no colours, the instance colour is garbage. Turn both on.
- Our own light needs values well above 1 by day, because colours are made linear.
- Houses are cut off where their walls stand on the ground (`street.gdshader`, by the lamp map's alpha). A new solid thing that
  could hide bodies needs the same.
- In the headless browser about 40 s of waiting is only 15 to 20 s of a night.

## Learned from the web

- Few bits per body, positions rounded to centimetres, drawn between two snapshots: https://gafferongames.com/post/snapshot_compression/
- Helping a friend must nearly always be worth its cost, and nobody should want to split up (Left 4 Dead):
  https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf
- Players of Yet Another Zombie Defense love it with friends, and complain of repetition within half an hour and of solo:
  https://vaporlens.app/app/270550/yet_another_zombie_defense
