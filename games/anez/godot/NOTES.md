# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 6 (2026-12-24, 01:06) worked on order 1, nights with a face: **done by its "Done when", but on 12 lucks a kind, not ten a night**. Night 1 is always the plain crowd; nights 2 and 3 are two different kinds
out of four, dealt by the luck. "Good day" is the bot with the plan that suits the kind. Lazy line: petrol first, then shooting beside the generator.

| held, final numbers, lucks nobody tuned with (night 2, night 3) | right plan | lazy line | wasted day |
| --- | --- | --- | --- |
| ONE ROAD (6 lucks a night, 9200 up) | 6, 6 | 4, 1 | 3, 3 |
| RUNNERS | 5, 6 | 3, 2 | 2, 3 |
| STORM | 4, 5 | 0, 2 | 0, 0 |
| THE HERD (640 led away on average, without a lure none) | 5, 5 | 0, 0 | 5, 1 |

- Lazy line on night 1 (final build, 9300 up): 10 of 10. The table is from just before the last change to `bot.gd` (it no longer shoots with a can in its arms in the dark, which rescued wasted days: a player who does that may still get away with one): print it again.
- Before: the same lazy line held night 2 on 3 of 4 lucks, as often as every other plan (small sample, 4 to 5 lucks).
- **The best plan for one kind loses another:** boards in depth hold the road (6 of 6) and lose the herd on night 3 (0 of 5); staying at the generator holds the storm and is the lazy line that loses the rest.
- **Broken, now mended:** a can put down to shoot says CAN DOWN, and is back in your arms 0.8 s after the last shot or at once with E. No test for a guest yet.
- **The alarm is learned by day:** on day 1 eight strays stand around a far +26 can beside a fifth car. Right click the car, they shuffle to it, the can is free. They hurt, but can't kill by day.
- **Doubts.** Herd on night 2 after a wasted day still held 5 of 6: the cars work without petrol (night 3: 1 of 6). Nights 2 and 3 are easier than before for the bot with the right plan, which may be the bot, not the
  player. Pairs only pass their checks; `TOUGHER` is still there, for order 2.
- **Changed proof:** `days.gd` now plays nights 2 and 3 as the luck deals them, because the plain ones no longer happen. `seen.gd` still counts bodies on a plain night 3, which only shows what the street can hold.
- **Never tried for real:** a person playing it, hearing the sounds, 60 fps on a real graphics card, a real line, the Render relay (blocked here).

## The game now

One rainy block as a toy diorama, text like a stencilled emergency notice. **By day** (60 s, warm light) the tank holds 8 of tonight's
92 seconds. Petrol cans lie about, two near (+12), three far (+26), elsewhere each day: you carry one at a time, slower, and it pours at
the generator. Also planks, shells, health; barricades go up within 9 m, and chevrons show the ways the horde will take. There is more
than one player can fetch. Four parked cars, others each day, still have a battery (a red mark blinks over them). **At night**
310 bodies come from 2 entrances, in three packs and one last wave of half of them. In the light they walk; when the petrol ends or the generator breaks they run, nearly as fast as you. Holding E hammers a barricade up again, and cans still lying about can be fetched in
the dark. The bar on top shows how far the light reaches. **Nights 2 and 3** (`sim/kinds.gd`): ONE ROAD (1350, 1300: one entrance, a river without a pause), RUNNERS (520, 560: packs that sprint under the lamps
too), STORM (400, 270: five lightnings stop the generator, seen 3 s before; hold E, and the returning light throws them over; thunder drowns noise), THE HERD (1300, 1400: boards don't stop
them, but who comes near a howling car far from the generator leaves town, LED AWAY). By day a card says TONIGHT and what holds it, and the street shows it: sky, waiting crowd, dashing runners, chevrons. **After night 3** the lamps go off from the north, about 300 run after you, and the bus
comes in the south after 14 s, straight through them. When you lose, the game says why.

With friends: up to four, the host is on the street at once and friends drop in by code or link. Who falls bleeds out in 28 s (then 19,
then 14) unless a friend holds E for 2.6 s; the dead come back at dawn. With friends there are more cans, each worth less.

- `sim/` is all the rules, with no nodes (`kinds.gd`: the nights, `strays.gd`: day 1, `leaving.gd`: who is led away, `noises.gd`: what is loud; bodies who heard something follow the flow field `World.echo`). `view/` only reads the world and its `events` (`petrol.gd`: the bar and the signs over cans, `loud.gd`: rings and howling cars,
  `words.gd`: every text that explains, `places.gd`: free room on the screen, `eye.gd`: what the camera sees, `tonight.gd`: the card, `omens.gd`: the signs by day, `stage.gd`: the `?dev` scenes). `net/`: `host.gd` and `mirror.gd` (a guest's copy of the World, so `view/` draws it like any
  other) know no sockets, `wire.gd` packs, `relay.gd` is the line. `main.gd` ties them together and is too long (840 lines).
- For pictures and tests: `?dev=day1` to `day3`, `night1` to `night3`, `bus` or `shell` (one shell into a packed street, `&hold=0.5` stops half a second later), plus `&at=36` (seconds into it), `&fuel=5` (tank at night), `&bot`,
  `&calm` (can't die), `&alarm=3` (a car howls 3 s later), `&car=0` (only this car has a battery), `&gun=1` (nail gun), `&crowd=300`, `&numbers` (or F3), `&host`, `room=CODE`, `&down=1`, `&kind=road` (`runners`, `storm`, `herd`, `plain`). Good ones: noise `dev=night2&bot&calm&at=25&crowd=150&alarm=3&car=0` (wait 25), dusk `dev=day2&bot&at=36`, the light
  failing `dev=night2&bot&fuel=5&crowd=90`, the chase `dev=bus&bot`.
- Two players in browsers: `node games/anez/godot/test/friends.mjs "wait 12; both f" --host "dev=night2&bot&calm&fuel=12" --guest "bot" --size 640x360`
  (`--tabs 2` can't pass on the room code). By day it always says the crowds differ, because there is none. Best result: `user://anez.json`, `version` 1.

## Traps

- **After any change to `bot.gd` or the numbers in `world.gd`, print the proof again** on new lucks (last number):
  `<godot> --headless --path . --script res://test/kinds_table.gd -- 2,3 1,2,3,4 0,1,2,3,4,9 10 9300` (9 is a wasted day), `days_table.gd` (`0 1 6 900`, `whole 1 8 900`, `bus 1 8 900`) and `seen_table.gd` (`night 3 5 900`, `shell 5 900`, `new 12 900`). A bot that plays the night better also rescues wasted days.
- Every test that starts on night 1 has 8 strays in the horde. `World.wish`, set before `_begin_day()`, forces a kind.
- A body that lies (`Horde.down`) is in nobody's way: not in `crowd`, not in the cell lists. `kit.py build` takes three minutes: run it in the background.
- `Noise` is a class of Godot's own, so ours is `Noises`. In tests with many bodies set `generator = 1e6`, or they break it and the silence spoils the test.
- `World.fate` decides what lies where and who comes, seeded per day and night. Never use it for something a player causes (that is
  `random`), or it is no longer the same night. New draws go last in `_begin_day`, or cans and crates move.
- The bot loses night 3 when the light goes out, hardly ever while it is on: look at the petrol before the gun. It fetches cans from the first second of the night.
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

- Players like conditions where the enemy or the place changes, and hate those that weaken their tools: https://www.videogamer.com/news/the-negative-mission-modifiers-need-to-be-replaced-helldivers-2-players-want-this-mechanic-removed
- Teach by having them do it once in safety, eight words at most (Plants vs. Zombies): https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan
- A shot is a budget that each body costs a part of, and those it can't kill it staggers (Darktide): https://gamerblurb.com/articles/darktide-cleave-explained-hit-mass-impact-rending
- The crowd turning away even from those it was biting is what makes a lure loved (Left 4 Dead's pipe bomb): https://left4dead.fandom.com/wiki/Pipe_Bomb
- Nobody should want to split up for good (Left 4 Dead): https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf
