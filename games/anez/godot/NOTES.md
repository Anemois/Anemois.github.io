# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 3 (2026-12-23) worked on order 3, day and night: **done**, by its "Done when". The game has a sentence now: keep the lights on.

- **The proof** (`test/days.gd`: same luck, same night, same bot at night, only the day differs), alone, on six lucks nobody tuned on:

  | | after a good day | after a wasted day |
  | --- | --- | --- |
  | night 1 | 6 of 6 | 5 of 6 (it only costs health; meant to be mild) |
  | night 2 | 6 of 6 | 2 of 6 |
  | night 3 | 5 of 6 | 1 of 6 |

  As a pair, on the lucks used for tuning: nights 2 and 3 are held 6 of 6 against 0 of 6.
- **Whole runs**, bot alone, new lucks: 4 of 8 won. With the first day wasted 3 of 6, so one bad day is no death spiral, but it also shows
  that day 1 hardly matters for the run. Your call whether it should.
- **The crowd alone is smaller again:** 165, 222, 217 bodies, because the solo bot never held night 3 with 300. The big crowd is there with friends.
- **I don't like one rule:** each further player makes every body twice as tough, since two bots shrugged off a wasted day. Something
  that needs two people in two places would be better. Three and four players are not balanced at all.
- Whole runs as a pair are probably won less than half the time (1 of 2, and 1 of 4 when it was slightly harder).
- **Order 4:** still only the firecracker. Gunfire doesn't draw them.
- **Never tried for real:** a person playing it, hearing the sounds, 60 fps on a real graphics card, a real internet line, the Render relay
  (blocked here).
- Also weak: a red coat hides the red can in its arms; a guest gets no hit-stop for a multi-kill.

## The game now

One rainy block as a toy diorama, text like a stencilled emergency notice. **By day** (50 s, warm light) the tank holds 18 of tonight's
92 seconds. Petrol cans lie about, two near (+14), three far (+26), elsewhere each day: you carry one at a time, slower, and it pours at
the generator. Also planks, shells, health; barricades go up within 9 m, and chevrons show the ways the horde will take. There is more
than one player can fetch. **At night** four surges come from 2, 2, then 3 entrances. In the light they walk; when the petrol ends or the
generator breaks they run, nearly as fast as you. Holding E hammers a barricade up again, and cans still lying about can be fetched in
the dark. The bar on top shows how far the light reaches. **After night 3** the lamps go off from the north, about 120 run after you, and the bus
comes in the south after 13 s. When you lose, the game says why.

With friends: up to four, the host is on the street at once and friends drop in by code or link. Who falls bleeds out in 28 s (then 19,
then 14) unless a friend holds E for 2.6 s; the dead come back at dawn. With friends there are more cans, each worth less.

- `sim/` is all the rules, with no nodes. `view/` only reads the world and its `events` (`petrol.gd`: the bar and the signs over cans,
  `words.gd`: every text that explains). `net/`: `host.gd` and `mirror.gd` (a guest's copy of the World, so `view/` draws it like any
  other) know no sockets, `wire.gd` packs, `relay.gd` is the line. `main.gd` ties them together and is too long (780 lines).
- For pictures and tests: `?dev=day1` to `day3`, `night1` to `night3` or `bus`, plus `&at=36` (seconds into it), `&fuel=5` (tank at night), `&bot`,
  `&calm` (can't die), `&crowd=300`, `&numbers` (or F3), `&host`, `room=CODE`, `&down=1`. Good ones: dusk `dev=day2&bot&at=36`, the light
  failing `dev=night2&bot&fuel=5&crowd=90`, the chase `dev=bus&bot`.
- Two players in browsers: `node games/anez/godot/test/friends.mjs "wait 12; both f" --host "dev=night2&bot&calm&fuel=12" --guest "bot" --size 640x360`
  (`--tabs 2` can't pass on the room code). By day it always says the crowds differ, because there is none. Best result: `user://anez.json`, `version` 1.

## Traps

- **After any change to `bot.gd` or the numbers in `world.gd`, print the proof again** on new lucks (last number):
  `<godot> --headless --path . --script res://test/days_table.gd -- 0 1 6 900`, also `whole 1 8 900` and `bus 1 8 900`. A bot that plays
  the night better also rescues wasted days.
- `World.fate` decides what lies where and who comes, seeded per day and night. Never use it for something a player causes (that is
  `random`), or it is no longer the same night.
- In the headless browser a click in the first 8 s is lost, because the title still says "getting ready": start with `wait 9`.
- `WorkerThreadPool` uses one core here, so `test/run.gd` starts its own threads. A full check takes 2 to 3 minutes.
- A hosted first day stands still until a friend joins or the host picks something up, or the host could fetch every can for free.
- Raise `Wire.VERSION` whenever the wire format or the rules change. `test/friends.gd` must not assume which guest gets which id.
- A guest's body on the host moves only when an order arrives (up to three a step). That is why the guest's own reckoning
  comes out the same: don't make it "repeat the last order".
- The relay closes on binary frames, so snapshots are base64 text. A `WebSocketPeer` on the web opens between two polls.
- Compare what `JavaScriptBridge.eval` returns as strings; `== true` failed.
- A hidden tab stops the engine; `page.gd` keeps it going with a worker asked for one tick at a time (an interval killed the page).
- `Marshalls` and `JSON.parse_string` print errors on bad input, and `kit.py` counts them: use `Wire.to_bytes`, `Wire.to_json`.
- MultiMesh in Compatibility: with custom data but no colours, the instance colour is garbage. Turn both on.
- Our own light needs values well above 1 by day, because colours are made linear. Houses are cut off where their walls stand on the ground (`street.gdshader`, by the lamp map's alpha). A new solid thing needs the same.

## Learned from the web

- Fuel you fetched yourself keeps you safe, so you fear your own choices more than the monster (Amnesia: The Bunker): https://gamesradar.com/amnesia-the-bunker-generator
- Gathering is a race against a deadline you can hear: https://www.gamedeveloper.com/road-to-igf-2023/how-dome-keeper-focuses-on-systems-that-feed-into-one-another
- Few bits per body, drawn between two snapshots: https://gafferongames.com/post/snapshot_compression/
- Nobody should want to split up for good (Left 4 Dead): https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf
- Players of Yet Another Zombie Defense complain of repetition within half an hour: https://vaporlens.app/app/270550/yet_another_zombie_defense
