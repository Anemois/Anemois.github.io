# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 5 (2026-12-23, stopped halfway and finished after midnight) worked on order 1, the whole horde and a gun that answers it: **done**, by its
"Done when". "After" is the final build on lucks 9000 up, which nobody tuned with; "before" is the build of run 4 on 7000 up (night 3 held: 5000 up).

| Done when | before | after |
| --- | --- | --- |
| alone, most bodies in the picture at one moment, five nights each | night 1: 32 to 65, night 3: 46 to 95 | night 1: 127 or more, night 3: 317 or more |
| one shell into a packed street from 5, 7, 10 m kills | 5 to 7, 3 to 5, 0 to 2 | 13 to 14, 10 to 12, 10 to 11 (real nights: 11 a shell) |
| on their feet in the lane before, 0.5 s after, 3 s after | 7 m: 25, 25, 53 | 7 m: 28, 0, 38; 10 m: 30, 8, 52 |
| a newcomer (`seen.gd`: slow, wobbling aim, no tricks) holds night 1 after a good day | 9 of 12, 71 health left | 11 of 12, 79 health left |
| night 3 held after a good day, after a wasted one | 9 of 10, 2 of 10 | 8 of 10, 0 of 10 |
| the bot alone wins whole runs | 5 of 10 | 5 of 10, now against three times as many |

- Comes along: pointers, hints and red arrows ask `Places` for a free spot, so nothing lies on the room code, the server's line or another note
  (300 random screens checked). The end can only be left after 2.2 s and half a second without a click, or with Enter.
- **What it took.** Pellets go on through whoever they kill, so a thick crowd is the best target. All others in the way are thrown
  over and lie there for a second. Only so many mouths reach one player at a time. The camera draws back (30 to 50 m) as the street fills. The bus
  drives through the crowd at the stop. A day lasts 60 s instead of 50, or a good day could not fill the tank.
- **Night 1 forgives a wasted day** more than before: the bot held 8 of 10 (before 5), a newcomer 2 of 12 (before 1). For order 2.
- Night 3 has little to spare: with 630 bodies instead of 600 the bot held only 9 and 10 of 14. **Not tuned:** pairs (their checks pass; `TOUGHER` is still there, for order 3).
- **Never tried for real:** a person playing it, hearing the sounds, 60 fps on a real graphics card, a real line, the Render relay (blocked here).

## The game now

One rainy block as a toy diorama, text like a stencilled emergency notice. **By day** (60 s, warm light) the tank holds 8 of tonight's
92 seconds. Petrol cans lie about, two near (+12), three far (+26), elsewhere each day: you carry one at a time, slower, and it pours at
the generator. Also planks, shells, health; barricades go up within 9 m, and chevrons show the ways the horde will take. There is more
than one player can fetch. Four parked cars, others each day, still have a battery (a red mark blinks over them). **At night**
310, 730, then 600 bodies come from 2, 2, then 3 entrances, in three packs and one last wave of half of them, which fills the street. In the light they walk; when the petrol ends or the generator breaks they run, nearly as fast as you. Holding E hammers a barricade up again, and cans still lying about can be fetched in
the dark. The bar on top shows how far the light reaches. **After night 3** the lamps go off from the north, about 300 run after you, and the bus
comes in the south after 14 s, straight through them. When you lose, the game says why.

With friends: up to four, the host is on the street at once and friends drop in by code or link. Who falls bleeds out in 28 s (then 19,
then 14) unless a friend holds E for 2.6 s; the dead come back at dawn. With friends there are more cans, each worth less.

- `sim/` is all the rules, with no nodes (`noises.gd`: what is loud; bodies who heard something follow the flow field `World.echo`). `view/` only reads the world and its `events` (`petrol.gd`: the bar and the signs over cans, `loud.gd`: rings and howling cars,
  `words.gd`: every text that explains, `places.gd`: free room on the screen, `eye.gd`: what the camera sees, `stage.gd`: the `?dev` scenes). `net/`: `host.gd` and `mirror.gd` (a guest's copy of the World, so `view/` draws it like any
  other) know no sockets, `wire.gd` packs, `relay.gd` is the line. `main.gd` ties them together and is too long (840 lines).
- For pictures and tests: `?dev=day1` to `day3`, `night1` to `night3`, `bus` or `shell` (one shell into a packed street, `&hold=0.5` stops half a second later), plus `&at=36` (seconds into it), `&fuel=5` (tank at night), `&bot`,
  `&calm` (can't die), `&alarm=3` (a car howls 3 s later), `&car=0` (only this car has a battery), `&gun=1` (nail gun), `&crowd=300`, `&numbers` (or F3), `&host`, `room=CODE`, `&down=1`. Good ones: noise `dev=night2&bot&calm&at=25&crowd=150&alarm=3&car=0` (wait 25), dusk `dev=day2&bot&at=36`, the light
  failing `dev=night2&bot&fuel=5&crowd=90`, the chase `dev=bus&bot`.
- Two players in browsers: `node games/anez/godot/test/friends.mjs "wait 12; both f" --host "dev=night2&bot&calm&fuel=12" --guest "bot" --size 640x360`
  (`--tabs 2` can't pass on the room code). By day it always says the crowds differ, because there is none. Best result: `user://anez.json`, `version` 1.

## Traps

- **After any change to `bot.gd` or the numbers in `world.gd`, print the proof again** on new lucks (last number):
  `<godot> --headless --path . --script res://test/days_table.gd -- 0 1 6 900`, also `whole 1 8 900` and `bus 1 8 900`, and `seen_table.gd` (`night 3 5 900`, `shell 5 900`, `new 12 900`). A bot that plays the night better also rescues wasted days.
- `Noise` is a class of Godot's own, so ours is `Noises`. In tests with many bodies set `generator = 1e6`, or they break it and the silence spoils the test.
- `World.fate` decides what lies where and who comes, seeded per day and night. Never use it for something a player causes (that is
  `random`), or it is no longer the same night. New draws go last in `_begin_day`, or cans and crates move.
- The bot loses night 3 when the light goes out, hardly ever while it is on: look at the petrol before the gun. It fetches cans from the first second of the night.
- A body that lies (`Horde.down`) is in nobody's way: not in `crowd`, not in the cell lists. Whatever counts bodies there misses it.
- In the headless browser a click in the first 8 s is lost, because the title still says "getting ready": start with `wait 9`.
- A hosted first day stands still until a friend joins or the host picks something up, or the host could fetch every can for free.
- Raise `Wire.VERSION` whenever the wire format or the rules change.
- A guest's body on the host moves only when an order arrives (up to three a step). That is why the guest's own reckoning
  comes out the same: don't make it "repeat the last order".
- The relay closes on binary frames, so snapshots are base64 text. A `WebSocketPeer` on the web opens between two polls.
- A hidden tab stops the engine; `page.gd` keeps it going with a worker asked for one tick at a time (an interval killed the page).
- `Marshalls` and `JSON.parse_string` print errors on bad input, and `kit.py` counts them: use `Wire.to_bytes`, `Wire.to_json`.
- MultiMesh in Compatibility: with custom data but no colours, the instance colour is garbage. Turn both on.
- Our own light needs values well above 1 by day, because colours are made linear. Houses are cut off where their walls stand on the ground (`street.gdshader`, by the lamp map's alpha). A new solid thing needs the same.

## Learned from the web

- A shot is a budget that each body costs a part of, and those it can't kill it staggers (Darktide): https://gamerblurb.com/articles/darktide-cleave-explained-hit-mass-impact-rending
- The common dead are a tar pit: they hold you, and they are there so that you feel strong (Back 4 Blood): https://store.epicgames.com/en-US/news/the-delicious-brains-behind-back-4-blood-and-world-war-z-s-zombies
- The crowd turning away even from those it was biting is what makes a lure loved (Left 4 Dead's pipe bomb): https://left4dead.fandom.com/wiki/Pipe_Bomb
- Noise must be seen to be a choice: https://blog.playstation.com/?p=408065
- Fuel you fetched yourself keeps you safe, so you fear your own choices more than the monster (Amnesia: The Bunker): https://gamesradar.com/amnesia-the-bunker-generator
- Gathering is a race against a deadline you can hear: https://www.gamedeveloper.com/road-to-igf-2023/how-dome-keeper-focuses-on-systems-that-feed-into-one-another
- Nobody should want to split up for good (Left 4 Dead): https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf
