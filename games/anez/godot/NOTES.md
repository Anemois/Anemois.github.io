# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 10 (2026-12-24, 23:08) worked on order 1, what the game advises is what wins, and the street shows it. `sim/plan.gd` answers what tonight's plan is and what of it is missing; outlines, card, voice, bots and a guest's copy all read it.

- **By day** pale barricades stand where boards are wanted, never more than the boards at hand can finish; a click within 2.6 m fills one, turned the right way, and a click too many beside it costs nothing. Each morning the camera shows the whole block for 3 s. The last gap of a wall makes it one: flash, blow, steel along it; it shares every blow, takes half of each (`BRACED`), and falls as a whole. Without light they tear at boards 2.5 times as hard (`WILD`), so petrol still counts.
- **THE CROWD**: main street at the crossing, then the avenue once a crate is found. **ONE ROAD**: two walls, one behind the other. **RUNNERS**: two of three roads shut (which, the luck says), you hold the third. **STORM**: boards all around the generator, you inside; it stays dry, so it starts again at once. **THE HERD**: one car in a red frame, and the frame beats when it is time.
- **Gone**: the two lines on the card (now small drawn barricades that fill), twelve pieces around the crossing, three rows, and all bot plans but three.

Lazy line, night 2 alone, ten lucks each, tuned on 41000 up and once on 52000 up, these from 63000 up (not looked at before). PLAN clicks up to a metre off, one click a second, stands still after a pick-up, knows only `Plan`.

| held of 10 | PLAN | LAZY | USUAL |
| --- | --- | --- | --- |
| ONE ROAD | 10 | 2 | 4 |
| RUNNERS | 9 | 1 | 2 |
| STORM | 9 | 0 | 5 |
| THE HERD | 10 | 2 | 1 |

- To get there more come on night 2: ONE ROAD 3200 (was 1350), RUNNERS 640 (520), STORM 500 (400). With the old numbers (41000 up) LAZY held 9 of 10 on ONE ROAD and 7 of 10 against RUNNERS. USUAL is now loose boards where the chevrons come into the light. Before, it built whole lines at the entrances, which is what the outlines ask for today.
- Night 1 (`new 10`): READS held 9 and 9 of 10 (64000, 65000 up), IGNORES 2 and 6; on the same lucks the old rules gave IGNORES 2 and 3. So who builds at random at the crossing now fills outlines by chance: 6 is over your line of 4.
- **Both broken things are mended**: a job is claimed only once it was seen (`Fighter.shown`), and whoever has done nothing yet gets the one nobody does; day and stop stand apart.
- **Stop 2** (three lucks from 64000, three nights each): PLAN held 7 of 9 BOARDED UP and NEARLY DARK, 3 of 9 with LIVE CARS (run 9 on the same lucks: 5). FULL OF PETROL has no boards, so there fewer come (`Roads.BARE`), and the plan is petrol, or cars. **Whole runs** alone: 6 of 12 (100 and 200 up). **Pairs** that split held 13 of 16 (nights 2 and 3, two lucks a kind). Night 3 alone: only on tuned lucks, 5 of 6 or better; whoever played side by side was not measured again.
- **Doubts.** PLAN's hands are a person's by day only; at night it aims as well as LAZY does. Two walls on ONE ROAD hold so well that the night may be too quiet for somebody who built both. Orders 2 to 4 are untouched.
- OUTSIDE TESTER (never saw the code, about 30 minutes at 2 to 4 fps): "The street shows me where to build, but the words lie: 'All done' with a third of the light, and 'Quiet now' while 3,098 are still coming." By hand in one day: STORM 8 boards and 2 cans, 19 s to spare, held; RUNNERS 7 and 2, died, nothing had shown that the third road stays open; ONE ROAD 6 and 2, died; THE HERD not understood.
- **Never tried for real:** a person playing it, hearing it, 60 fps on a real graphics card, a real line, the Render relay (blocked here).

## The game now

**A run** is a row of stops (`World.way`: 1, then one more bit for each road taken; everything follows from it and `luck_`). At each stop three days and nights, then the bus. **From the second stop on** the place has a start (`sim/roads.gd`), each with its own light (`view/sky.gd`): BOARDED UP (8 barricades stand, 4 cans, all far), FULL OF PETROL (8 cans, no planks or shells), LIVE CARS (6 can howl, with friends too, 2 small cans, never a STORM), NEARLY DARK (60 s in the tank each morning, days of 25 s). All three nights have a kind, more come, more of them run. Health and shells come along (at least 60 and 40), planks don't. **Kept** at every dawn, before the bus and at the fork (`sim/keep.gd`, file: `net/book.gd`, version 3): the title says GO ON, the end BACK TO DAY n. Going on after the night had begun counts as going back. **The record** is the stop, the nights, fewer times back, kills. L at the end copies a link (`?luck=..&beat=stop.nights.back`), and every new run in a page opened with it has that luck.

One rainy block as a toy diorama, text like a stencilled emergency notice. **By day** (60 s, warm light) the tank holds 8 of tonight's 92 seconds. Petrol cans lie about, two near (+12), three far (+26), elsewhere each day: you carry one at a time, slower, and it pours at the generator. Also planks, shells, health; barricades go up within 9 m, into an outline if one is near, and chevrons show the ways the horde will take. There is more than one player can fetch. Four parked cars, others each day, still have a battery (a red mark blinks over them); holding E 2.5 s at a dead one wires it. **At night** 310 bodies come from 2 entrances, in three packs and one last wave of half of them. In the light they walk; when the petrol ends or the generator breaks they run, nearly as fast as you. Holding E hammers a barricade up again, and cans still lying about can be fetched in the dark. The bar on top shows how far the light reaches. **Nights 2 and 3** (`sim/kinds.gd`): ONE ROAD (3200 on both: one entrance, a river without a pause), RUNNERS (640, 680: packs that sprint under the lamps too), STORM (500, 420: five lightnings stop the generator, seen 3 s before; hold E, and the returning light throws them over; thunder drowns noise), THE HERD (1300, 1250: boards don't stop them, but who comes near a howling car far from the generator leaves town, LED AWAY). By day the street shows it: outlines, sky, waiting crowd, dashing runners, chevrons. **After night 3** the lamps go off from the north, about 300 run after you, and the bus comes in the south after 14 s, straight through them. When you lose, the game shows what would have saved you.

**The voice**: `view/advice.gd` (what matters most now, a pure function), `voice.gd` (when it is said: 13 s, then 12 s of silence, until learned), `radio.gd` (draws it). `ask.gd` stands between the hands and the World, so bots and tests never meet the question. `lesson.gd` is what would have saved you, `news.gd` every big text, `sim/steps.gd` how far something is on foot.

With friends: up to four, the host is on the street at once and friends drop in by code or link. Who falls bleeds out in 28 s (then 19, then 14) unless a friend holds E for 2.6 s; the dead come back at dawn. With friends there are more cans, the tank ends at 62 s (40 s on nights 2 and 3, 62 s in a STORM), every car but the strays' and four of a HERD starts dead, and more come (`MORE`), none of them tougher. Whoever takes a can is PETROL, whoever wires a car or sets one off is NOISE (`Fighter.job`): it only decides which marks and notes are strong. While a car howls both read how long (`World.quiet`, `caller`).

- `sim/` is all the rules, with no nodes (`plan.gd`: what tonight asks for, `kinds.gd`: the nights, `strays.gd`: day 1, `leaving.gd`: who is led away, `noises.gd`: what is loud; `partner.gd`: the bots CALL, CARRY and SIDE; bodies who heard something follow the flow field `World.echo`). `view/` only reads the world and its `events` (`outlines.gd`: the plan in the street, `petrol.gd`: the bar, the signs over cans and at the edge, `loud.gd`: rings and howling cars, `words.gd`: texts about a night, `places.gd`: free room on the screen, `eye.gd`: what the camera sees, `tonight.gd`: the card, `jobs.gd`: who does what, and the one line at night, `omens.gd`: the signs by day, `stage.gd`: the `?dev` scenes, `fork.gd`: the two signs, `front.gd`: title and end, `hints.gd`: the small notes in the street, one at a time, `sky.gd`: light and weather). `net/`: `host.gd` and `mirror.gd` (a guest's copy of the World, so `view/` draws it like any other) know no sockets, `wire.gd` packs, `relay.gd` is the line. `main.gd` ties them together (about 800 lines, still long).
- For pictures and tests: `?dev=day1` to `day3`, `night1` to `night3`, `bus` or `shell` (one shell into a packed street, `&hold=0.5` stops half a second later), plus `&at=36` (seconds into it), `&fuel=5` (tank at night), `&bot` (`&bot=call`, `carry`, `side`: a job), `&calm` (can't die), `&alarm=3` (a car howls 3 s later), `&car=0` (only this car has a battery), `&gun=1` (nail gun), `&crowd=300`, `&numbers` (or F3), `&host`, `room=CODE`, `&down=1`, `&kind=road` (`runners`, `storm`, `herd`, `plain`), `&stop=2&start=boarded` (`depot`, `cars`, `dusk`), `&luck=5`, `&new` (forgets the lessons: without it your own save may silence the voice). The screens: `dev=roads` (`&road=1` takes the right one after 5 s), `dev=lost&stop=3&back=1` (`&at=60&out=45`: dead in the dark), `dev=title&kept=2.3`, `luck=77&beat=2.2.1`. Good ones: the question `dev=day1&new` and Enter, lights out `dev=night1&fuel=6&new`, noise `dev=night2&bot&calm&at=25&crowd=150&alarm=3&car=0` (wait 25), dusk `dev=day2&bot&at=36`, the light failing `dev=night2&bot&fuel=5&crowd=90`, the chase `dev=bus&bot`.
- Two players in browsers: `node games/anez/godot/test/friends.mjs "wait 12; both f" --host "dev=night2&bot&calm&fuel=12" --guest "bot" --size 640x360` (`--tabs 2` can't pass on the room code). By day it always says the crowds differ, because there is none. 

## Traps

- **After any change to `bot.gd` or the numbers in `world.gd`, print the proof again** on new lucks (last number): `<godot> --headless --path . --script res://test/kinds_table.gd -- 2,3 1,2,3,4 0,1,2,9 10 9300` (PLAN, LAZY, USUAL, 9 is PLAN after a wasted day), `days_table.gd` (`0 1 6 900`, `whole 1 8 900`, `bus 1 8 900`) and `seen_table.gd` (`night 3 5 900`, `shell 5 900`, `new 10 25000 all`: also after any change to what the voice says). A bot that plays the night better also rescues wasted days.
- For pairs: `pairs_table.gd -- 2,3 1,2,3,4 0,1,2,3 6 9900` (nights, kinds, plans, lucks, first), 2 to 4 s a night. Run long tables from a copy of the project, so that edits don't disturb them. At 440 alive a higher `MORE` presses hardly more: petrol, the dark and who can pour decide a pair's night.
- Whole stops: `roads_table.gd -- 1,2,3,4 0,1 4 11300` (starts, plans, lucks, first), 5 to 8 s a night when 440 are alive all the time.
- Pictures without a build: run the project under `xvfb-run` with a script that loads `main.tscn` and saves `root.get_texture().get_image()`; the address goes after `--` with spaces instead of `&`. 13 s each.
- GO ON after a reload, a road and the link in a real page (pictures): `node games/anez/godot/test/again.mjs <folder>`. `?dev` scenes write no save unless `&save` stands there too.
- All dice of a stop come from `World.fortune()`, which is `luck_` at the first stop: use it, never `luck_`, or every stop is the same.
- With `?bot` the voice never learns, so its lines stay. A glow that faces the camera is cut in half by the street unless it is pulled towards the camera (`loud.gd`).
- Whoever shoots drops the can, also in the half second it takes to read "pour it in": so the line before it already says not to shoot.
- Every test that starts on night 1 has 8 strays in the horde. `World.wish`, set before `_begin_day()`, forces a kind; `Plan.missing` with `World.place` fills its plan.
- A can that is worth more from where one stands beats one fixed can: with a fixed one a newcomer brought 26 s less light home. So the glow in the street is each player's own (`Plan.can`), the outlines are everybody's.
- Walls of a plan go where a street is narrowest. A line nearer to the crossing has alleys around it and needs more boards.
- Night 1 is easily spoiled: with walls at the far end READS held 7 of 10, because all who had piled up came at once when they fell.
- `Bot` ignores its own width and sticks on car corners (`Partner._caught` frees itself, `Bot` doesn't). A bot may only hold E when it means it, or it wires the car beside it.
- A body that lies (`Horde.down`) is in nobody's way: not in `crowd`, not in the cell lists. `kit.py build` takes three to four minutes: run it in the background.
- `Noise` is a class of Godot's own, so ours is `Noises`. In tests with many bodies set `generator = 1e6`, or they break it and the silence spoils the test.
- `World.fate` decides what lies where and who comes, seeded per day and night. Never use it for something a player causes (that is `random`), or it is no longer the same night. New draws go last in `_begin_day`, or cans and crates move.
- The bot loses night 3 when the light goes out, hardly ever while it is on: look at the petrol before the gun. It fetches cans from the first second of the night.
- In the headless browser a click in the first 8 s is lost, because the title still says "getting ready": start with `wait 9`. The canvas is never narrower than 1280 (800x450 gives 1280x720, 960x720 gives 1280x960).
- A hosted first day stands still until a friend joins or the host picks something up, or the host could fetch every can for free.
- A guest's body on the host moves only when an order arrives (up to three a step). That is why the guest's own reckoning comes out the same: don't make it "repeat the last order".
- Raise `Wire.VERSION` whenever the wire format or the rules change. The relay closes on binary frames, so snapshots are base64 text. A `WebSocketPeer` on the web opens between two polls.
- A hidden tab stops the engine; `page.gd` keeps it going with a worker asked for one tick at a time (an interval killed the page).
- `Marshalls` and `JSON.parse_string` print errors on bad input, and `kit.py` counts them: use `Wire.to_bytes`, `Wire.to_json`.
- MultiMesh in Compatibility: with custom data but no colours, the instance colour is garbage. Turn both on.
- Our own light needs values well above 1 by day, because colours are made linear. Houses are cut off where their walls stand on the ground (`street.gdshader`, by the lamp map's alpha). A new solid thing needs the same.

## Learned from the web

- A lesson opens on an event, closes when the player does it, and stops for good after a few times (Left 4 Dead 2's instructor): https://developer.valvesoftware.com/wiki/List_of_L4D2_Instructor_Messages
- Reward and danger on the door before one commits, right after a fight is won (Hades): https://saschb2b.github.io/game-mechanics/games/hades/chamber-and-paths
- The crowd turning away even from those it was biting is what makes a lure loved (Left 4 Dead's pipe bomb): https://left4dead.fandom.com/wiki/Pipe_Bomb
- Fixed places to build leave when and in what order as the choice, and can be put where it is dangerous (Thronefall): https://gamedeveloper.com/design/mastering-minimalism-and-layering-complexity-with-strategy-game-thronefall
- Put every threat on the board, and throw out what testers can't read there (Into the Breach): https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-
