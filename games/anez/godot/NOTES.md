# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 4 (2026-12-23) worked on order 4, noise: **done**, by its "Done when". The new sentence: the generator's hum hides you. While it runs they want
the hum, a player they see within 6.5 m, or a loud noise. When it stops they hear your steps anywhere, and run.

- **Leading them away** (`test/noise.gd`): one alarm at the far end and the generator stays untouched for 40 s instead of 16 s. Of 60 bodies
  all went to the car and all came back afterwards, in one bunch. Luring them round a car and shooting the barrel beside it killed 44 of 80.
- **Loud:** shotgun (17 m), firecracker and exploding barrel (20 m), car alarm (28 m, 14 s, less when they beat the car). **Quiet:** the new
  nail gun (F, 1/2 or wheel), one body at a time, a walker that hasn't noticed you drops at once. A white or orange ring shows the reach.
- **Order 3 still holds, alone** (the bot, new lucks): night 1 held 5 of 5 after a good day and 4 of 5 after a wasted one, night 2
  17 of 18 against 5 of 18, night 3 8 of 12 against 3 of 12. It took new numbers: 8 seconds in the tank instead of 18, since fetching cans at night
  is now safe while the light is on and rescued wasted days, and tougher barricades (1500) against a bigger night 2 (246).
  Measured just before the hammer went from 140 to 190 to match those barricades, night 1 also before the barricades changed: print it again.
- **The last run to the bus is now the weak spot:** the bot alone won 1 of 4 whole runs (on other lucks 7 of 8 before noise). It held every night, and three times
  it died in the last second before the bus stood there. 30 more health at the start of it changed nothing. Look at this first.
- **Night 1 may be too hard** for someone new: the bot ended two good first days of five with 24 and 50 health.
- **Pairs were not measured on these numbers.** Just before them, a wasted day before night 3 was lost 3 of 3 on some lucks and held 2 of 3 on others.
  `TOUGHER` went up although I dislike it. Noise gives two people two jobs (one calls, one fetches): fewer alarm cars would be better.
- **Never tried for real:** a person playing it, hearing the sounds, 60 fps on a real graphics card, a real internet line, the Render relay
  (blocked here).
- Also weak: up to three hints at once early in the first night; a red coat hides the red can in its arms; a guest gets no hit-stop for a multi-kill.

## The game now

One rainy block as a toy diorama, text like a stencilled emergency notice. **By day** (50 s, warm light) the tank holds 8 of tonight's
92 seconds. Petrol cans lie about, two near (+12), three far (+26), elsewhere each day: you carry one at a time, slower, and it pours at
the generator. Also planks, shells, health; barricades go up within 9 m, and chevrons show the ways the horde will take. There is more
than one player can fetch. Four parked cars, others each day, still have a battery (a red mark blinks over them). **At night**
four surges come from 2, 2, then 3 entrances. In the light they walk; when the petrol ends or the generator breaks they run, nearly as fast as you. Holding E hammers a barricade up again, and cans still lying about can be fetched in
the dark. The bar on top shows how far the light reaches. **After night 3** the lamps go off from the north, about 120 run after you, and the bus
comes in the south after 13 s. When you lose, the game says why.

With friends: up to four, the host is on the street at once and friends drop in by code or link. Who falls bleeds out in 28 s (then 19,
then 14) unless a friend holds E for 2.6 s; the dead come back at dawn. With friends there are more cans, each worth less.

- `sim/` is all the rules, with no nodes (`noises.gd`: what is loud; bodies who heard something follow the flow field `World.echo`). `view/` only reads the world and its `events` (`petrol.gd`: the bar and the signs over cans, `loud.gd`: rings and howling cars,
  `words.gd`: every text that explains). `net/`: `host.gd` and `mirror.gd` (a guest's copy of the World, so `view/` draws it like any
  other) know no sockets, `wire.gd` packs, `relay.gd` is the line. `main.gd` ties them together and is too long (830 lines).
- For pictures and tests: `?dev=day1` to `day3`, `night1` to `night3` or `bus`, plus `&at=36` (seconds into it), `&fuel=5` (tank at night), `&bot`,
  `&calm` (can't die), `&alarm=3` (a car howls 3 s later), `&car=0` (only this car has a battery), `&gun=1` (nail gun), `&crowd=300`, `&numbers` (or F3), `&host`, `room=CODE`, `&down=1`. Good ones: noise `dev=night2&bot&calm&at=25&crowd=150&alarm=3&car=0` (wait 25), dusk `dev=day2&bot&at=36`, the light
  failing `dev=night2&bot&fuel=5&crowd=90`, the chase `dev=bus&bot`.
- Two players in browsers: `node games/anez/godot/test/friends.mjs "wait 12; both f" --host "dev=night2&bot&calm&fuel=12" --guest "bot" --size 640x360`
  (`--tabs 2` can't pass on the room code). By day it always says the crowds differ, because there is none. Best result: `user://anez.json`, `version` 1.

## Traps

- **After any change to `bot.gd` or the numbers in `world.gd`, print the proof again** on new lucks (last number):
  `<godot> --headless --path . --script res://test/days_table.gd -- 0 1 6 900`, also `whole 1 8 900` and `bus 1 8 900`. A bot that plays
  the night better also rescues wasted days.
- `Noise` is a class of Godot's own, so ours is `Noises`. In tests with many bodies set `generator = 1e6`, or they break it and the silence spoils the test.
- `World.fate` decides what lies where and who comes, seeded per day and night. Never use it for something a player causes (that is
  `random`), or it is no longer the same night. New draws go last in `_begin_day`, or cans and crates move.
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

- The crowd turning away even from those it was biting is what makes a lure loved (Left 4 Dead's pipe bomb): https://left4dead.fandom.com/wiki/Pipe_Bomb
- Zombies in pursuit that ignore new sounds annoy players, and crowds beat a siren silent (Project Zomboid): https://steamcommunity.com/app/108600/discussions/0/800091928768184879/
- Noise must be seen to be a choice: https://blog.playstation.com/?p=408065
- Lead a horde through barrels and narrow places (Days Gone): https://blog.playstation.com/?p=210452
- Fuel you fetched yourself keeps you safe, so you fear your own choices more than the monster (Amnesia: The Bunker): https://gamesradar.com/amnesia-the-bunker-generator
- Gathering is a race against a deadline you can hear: https://www.gamedeveloper.com/road-to-igf-2023/how-dome-keeper-focuses-on-systems-that-feed-into-one-another
- Nobody should want to split up for good (Left 4 Dead): https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf
